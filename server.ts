/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import session from 'express-session';
import passport from './src/server/auth/passport.js';
import authRoutes from './src/server/auth/routes.js';
import walletRoutes from './src/server/domains/wallet/routes.js';
import bookingsRoutes from './src/server/domains/bookings/routes.js';
import messagingRoutes from './src/server/domains/messaging/routes.js';
import { createServer as createViteServer } from 'vite';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { prisma } from './src/lib/db.js';

// Load environment variables from .env file
if (fs.existsSync('.env')) {
  dotenv.config({ path: '.env' });
} else {
  dotenv.config();
}

// Validate required environment variables
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `[Server] Missing required environment variable: ${name}. ` +
      `Add it to your .env file or deployment environment secrets.`
    );
  }
  return value;
}

// Required environment variables
const DATABASE_URL = requireEnv('DATABASE_URL');
const SESSION_SECRET = requireEnv('SESSION_SECRET');

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const httpServer = createServer(app);

  // Trust Render's reverse proxy so secure cookies work over HTTPS
  app.set('trust proxy', 1);

  // Socket.io setup
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.APP_URL || 'http://localhost:3000',
      credentials: true,
    },
  });

  // Socket.io connection handling
  io.on('connection', (socket) => {
    console.log(`[Socket.io] Client connected: ${socket.id}`);

    socket.on('join_user', (userId: string) => {
      socket.join(`user_${userId}`);
      console.log(`[Socket.io] User ${userId} joined their room`);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.io] Client disconnected: ${socket.id}`);
    });
  });

  // Make io accessible to routes
  (app as any).io = io;

  // Session middleware
  app.use(
    session({
      secret: SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      },
    })
  );

  // Passport middleware
  app.use(passport.initialize());
  app.use(passport.session());

  // Paystack webhook — must be registered BEFORE express.json() so raw body is preserved
  app.post('/api/wallet/webhook/paystack',
    express.raw({ type: 'application/json' }),
    async (req, res) => {
      try {
        const { walletService } = await import('./src/server/domains/wallet/service.js');
        const signature = req.headers['x-paystack-signature'] as string;
        const rawBody = req.body.toString('utf8');
        await walletService.handlePaystackWebhook(rawBody, signature);
        res.sendStatus(200);
      } catch (e: any) {
        console.error('[Webhook] Error:', e.message);
        res.sendStatus(400);
      }
    }
  );

  // JSON body parsing
  app.use(express.json());

  // CORS
  app.use((req, res, next) => {
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3002',
      'https://bob-platform-69pk.onrender.com',
      process.env.APP_URL,
    ].filter(Boolean) as string[];

    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    } else if (!origin) {
      // Same-origin requests (mobile app, server-side) — allow
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');

    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Auth routes (session-based login/register/logout/profile)
  app.use('/api/auth', authRoutes);

  // Google OAuth routes — must be at a top-level path so the callback URL
  // registered in Google Cloud Console matches (e.g. http://localhost:3000/auth/google/callback)
  app.use('/auth', authRoutes);

  // Wallet routes
  app.use('/api/wallet', walletRoutes);

  // Bookings routes
  app.use('/api/bookings', bookingsRoutes);

  // Messaging routes
  app.use('/api/messaging', messagingRoutes);

  // Placeholder routes for other domains (to be implemented with Prisma)
  app.get('/api/users/:id', async (req, res) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.params.id },
        select: {
          id: true,
          email: true,
          name: true,
          avatarUrl: true,
          role: true,
          studentId: true,
          major: true,
          year: true,
          walletBalance: true,
        },
      });
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ user });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e: any) {
        vite.ssrFixStacktrace(e);
        console.error(e);
        res.status(500).end(e.message);
      }
    });
  } else {
    // Production: serve static files
    // __dirname in the esbuild CJS bundle points to dist/, so the web
    // assets are in the same directory (dist/index.html, dist/assets/*)
    const distDir = path.resolve(path.dirname(process.argv[1] ?? ''), '.');
    // Fallback: try common relative paths
    const candidates = [
      distDir,
      path.resolve(process.cwd(), 'dist'),
      path.resolve(path.dirname(process.argv[1] ?? ''), '..', 'dist'),
    ];
    const staticDir = candidates.find(d => fs.existsSync(path.join(d, 'index.html'))) 
      ?? path.resolve(process.cwd(), 'dist');

    console.log(`[Server] Serving static files from: ${staticDir}`);
    app.use(express.static(staticDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  // Start server
  httpServer.listen(PORT, () => {
    console.log(`[Server] Server running at http://localhost:${PORT}`);
    console.log(`[Server] Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

startServer().catch((error) => {
  console.error('[Server] Failed to start server:', error);
  process.exit(1);
});

# Bob Platform - PostgreSQL/Prisma Setup Guide

## Prerequisites

1. **Node.js** (v18 or higher)
2. **PostgreSQL** database (local or cloud)

## Database Setup

### Option 1: Local PostgreSQL

1. Install PostgreSQL on your machine
2. Create a database:
   ```bash
   createdb bob_db
   ```
3. Update your `.env` file:
   ```bash
   DATABASE_URL="postgresql://postgres:your_password@localhost:5432/bob_db?schema=public"
   ```

### Option 2: Vercel Postgres (Recommended for deployment)

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Create a new project or select existing
3. Go to Storage → Create Database → Postgres
4. Copy the connection string
5. Add to your `.env` file:
   ```bash
   DATABASE_URL="postgres://[user]:[password]@[host]/[database]?sslmode=require"
   ```

### Option 3: Neon (Alternative cloud Postgres)

1. Sign up at [Neon](https://neon.tech/)
2. Create a new project
3. Copy the connection string
4. Add to your `.env` file

## Setup Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Random string for session encryption (generate with: `openssl rand -base64 32`)
- `PORT` - Server port (default: 3000)

Optional (for Google OAuth):
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_CALLBACK_URL`

### 3. Generate Prisma Client

```bash
npm run prisma:generate
```

### 4. Run Database Migrations

```bash
npm run prisma:migrate
```

This will create all tables in your PostgreSQL database.

### 5. (Optional) Seed Database

Create a seed file at `prisma/seed.ts` if you want initial data:

```typescript
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Create admin user
  const admin = await prisma.user.create({
    data: {
      email: 'admin@bob.app',
      passwordHash: await bcrypt.hash('admin123', 10),
      name: 'Admin User',
      role: 'ADMIN',
      isVerified: true,
    },
  });

  console.log('Admin user created:', admin);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

Run seed:
```bash
npx tsx prisma/seed.ts
```

### 6. Start Development Server

```bash
npm run dev
```

The server will start at `http://localhost:3000`

## Database Management

### View Database with Prisma Studio

```bash
npm run prisma:studio
```

This opens a visual database browser at `http://localhost:5555`

### Reset Database (Warning: Deletes all data)

```bash
npx prisma migrate reset
```

### Create New Migration

After modifying `prisma/schema.prisma`:

```bash
npx prisma migrate dev --name migration_name
```

## Authentication

### Email/Password Registration

```bash
POST /api/auth/register
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe",
  "role": "CLIENT" // or "WORKER"
}
```

### Login

```bash
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "password123"
}
```

### Get Current User

```bash
GET /api/auth/me
```

### Logout

```bash
POST /api/auth/logout
```

## Real-time Features with Socket.io

The server uses Socket.io for real-time messaging and notifications. Connect from the client:

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000');

socket.on('connect', () => {
  console.log('Connected to server');
});

// Join user-specific room
socket.emit('join_user', userId);
```

## Vercel Deployment

### 1. Push to GitHub

```bash
git add .
git commit -m "Initial PostgreSQL/Prisma setup"
git push origin main
```

### 2. Deploy to Vercel

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Import your GitHub repository
3. Configure environment variables in Vercel dashboard:
   - `DATABASE_URL` (from Vercel Postgres)
   - `SESSION_SECRET` (generate a random string)
   - `GOOGLE_CLIENT_ID` (if using Google OAuth)
   - `GOOGLE_CLIENT_SECRET` (if using Google OAuth)
4. Deploy

### 3. Run Migrations on Vercel

After deployment, run migrations in production:

```bash
npx prisma migrate deploy
```

Or use Vercel Postgres's automatic migration feature.

## Troubleshooting

### "Database connection failed"

- Check your `DATABASE_URL` is correct
- Ensure PostgreSQL is running (if local)
- Check firewall/network settings

### "Prisma Client not generated"

- Run `npm run prisma:generate`
- Check your schema.prisma file is valid

### "Session secret not set"

- Add `SESSION_SECRET` to your `.env` file
- Generate a random string: `openssl rand -base64 32`

## Next Steps

1. ✅ Database setup complete
2. ⏳ Implement wallet domain with Prisma
3. ⏳ Implement bookings/tasks domain with Prisma
4. ⏳ Implement messaging with Socket.io
5. ⏳ Implement admin panel
6. ⏳ Add file upload (Vercel Blob or Cloudinary)

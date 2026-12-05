# Next Steps to Complete Firebase to PostgreSQL Migration

## ✅ Completed

1. ✅ Removed all Firebase dependencies from package.json
2. ✅ Installed new dependencies (Prisma, Passport, Socket.io, bcrypt, etc.)
3. ✅ Created Prisma schema with PostgreSQL database structure
4. ✅ Implemented session-based authentication with Passport.js
5. ✅ Created auth API endpoints (register, login, logout, profile)
6. ✅ Replaced Firebase Admin SDK with Prisma client in server.ts
7. ✅ Set up Socket.io for real-time messaging
8. ✅ Created migration plan and setup guide

## 🔧 What You Need to Do Now

### Step 1: Update Your .env File

Your current `.env` file still has Firebase variables. You need to replace them with the new required variables.

**Remove these Firebase variables:**
```bash
FIREBASE_PROJECT_ID=...
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_MEASUREMENT_ID=...
FIREBASE_SERVICE_ACCOUNT_PATH=...
```

**Add these new required variables:**
```bash
# Database (PostgreSQL) - REQUIRED
DATABASE_URL="postgresql://user:password@localhost:5432/bob_db?schema=public"

# Session Secret - REQUIRED (generate with: openssl rand -base64 32)
SESSION_SECRET="your-random-session-secret-here"
```

**Keep these (Paystack - still needed):**
```bash
PAYSTACK_SECRET_KEY=sk_test_38a18dc25cfa6e3d8e7414a584c9ffa005ed2236
PAYSTACK_WEBHOOK_SECRET=whsec_your_webhook_secret_here
VITE_PAYSTACK_PUBLIC_KEY=pk_test_b9590c0b47a244130a4edf71038bd7a632e1187d
```

### Step 2: Set Up PostgreSQL Database

**Option A: Local PostgreSQL**
1. Install PostgreSQL if you don't have it
2. Create a database:
   ```bash
   createdb bob_db
   ```
3. Update DATABASE_URL in .env with your credentials

**Option B: Vercel Postgres (Recommended)**
1. Create a free Vercel account
2. Go to Storage → Create Database → Postgres
3. Copy the connection string
4. Paste it as DATABASE_URL in your .env

**Option C: Neon (Free cloud Postgres)**
1. Sign up at [neon.tech](https://neon.tech)
2. Create a project
3. Copy the connection string
4. Paste it as DATABASE_URL in your .env

### Step 3: Generate Prisma Client

After setting up the database:

```bash
npm run prisma:generate
```

### Step 4: Run Database Migrations

This will create all tables in your PostgreSQL database:

```bash
npm run prisma:migrate
```

You'll be prompted to name the migration. Enter something like:
```
init
```

### Step 5: Start the Development Server

```bash
npm run dev
```

The server should start at `http://localhost:3000`

### Step 6: Test Authentication

You can test the new auth endpoints:

**Register a new user:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User",
    "role": "CLIENT"
  }'
```

**Login:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

## 📋 Remaining Work (After Database is Set Up)

Once you have the database running and the server starts successfully, we need to:

1. **Implement Wallet Domain with Prisma**
   - Replace Firebase wallet operations with Prisma
   - Use the LedgerEntry model for transaction history
   - Update withdrawal endpoints

2. **Implement Bookings/Tasks Domain with Prisma**
   - Replace Firestore booking operations
   - Use the Booking and Task models
   - Integrate with Paystack for payments

3. **Implement Messaging with Socket.io**
   - Create message API endpoints
   - Set up real-time message broadcasting
   - Update client to use Socket.io client

4. **Implement Admin Panel**
   - Create admin routes with role-based access
   - Use the ADMIN role in User model
   - Add approval workflows

5. **Update Client-Side Code**
   - Replace Firebase Auth with session-based auth
   - Replace Firestore calls with API calls
   - Replace Firestore real-time listeners with Socket.io
   - Update environment variables in client

6. **File Upload System**
   - Implement file upload API (local or cloud storage)
   - Update avatar upload functionality
   - Update listing image upload

7. **Vercel Deployment**
   - Configure Vercel project
   - Set up environment variables
   - Deploy and test

## 🎯 Priority Order

1. **First:** Set up database and get server running (Steps 1-5 above)
2. **Second:** Implement wallet domain (most critical for financial operations)
3. **Third:** Implement bookings/tasks domain
4. **Fourth:** Implement messaging with Socket.io
5. **Fifth:** Update client-side code
6. **Sixth:** File uploads
7. **Seventh:** Vercel deployment

## ❓ If You Need Help

- Database setup issues → Check SETUP_GUIDE.md
- Migration errors → Run `npx prisma migrate reset` to start fresh
- Auth issues → Check SESSION_SECRET is set
- Socket.io issues → Check APP_URL matches your server URL

Let me know when you've completed Steps 1-5, and I'll continue with implementing the remaining domains!

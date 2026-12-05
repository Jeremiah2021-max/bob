# Firebase to PostgreSQL Migration Plan

## Overview
Complete rebuild of Bob platform from Firebase to PostgreSQL/Prisma with session-based auth, Socket.io, and Vercel deployment.

## Tech Stack Changes

### From (Firebase)
- Firebase Authentication
- Firestore Database
- Firebase Storage
- Firebase Real-time Database
- Firebase Admin SDK

### To (New Stack)
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Auth**: Passport.js with sessions (Google + email/password)
- **Real-time**: Socket.io
- **Storage**: Vercel Blob Storage
- **Hosting**: Vercel
- **Deployment**: Node.js server on Vercel

## Database Schema (Prisma)

```prisma
model User {
  id            String   @id @default(cuid())
  email         String   @unique
  name          String
  avatarUrl     String?
  role          Role     @default(CLIENT)
  isVerified    Boolean  @default(false)
  isBlocked     Boolean  @default(false)
  studentId     String?
  major         String?
  year          String?
  walletBalance  Decimal  @default(0) @db.Decimal(10, 2)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  sessions      Session[]
  listings      Listing[]
  requests      Request[]
  tasks         Task[]
  conversations Conversation[]
  messages      Message[]
  notifications Notification[]
  ledgerEntries LedgerEntry[]
  withdrawals   Withdrawal[]
}

model Session {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id])
}

model Listing {
  id            String   @id @default(cuid())
  providerId    String
  providerName  String
  providerAvatar String
  title         String
  description   String
  price         Decimal  @db.Decimal(10, 2)
  category      String
  tags          String[]
  status        ListingStatus @default(ACTIVE)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  provider      User     @relation(fields: [providerId], references: [id])
  bookings      Booking[]
}

model Request {
  id            String        @id @default(cuid())
  clientId      String
  clientName    String
  clientAvatar  String?
  title         String
  description   String
  budget        Decimal       @db.Decimal(10, 2)
  category      String
  status        RequestStatus @default(OPEN)
  workerId      String?
  workerName    String?
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  client        User          @relation(fields: [clientId], references: [id])
  worker        User?         @relation(fields: [workerId], references: [id])
  tasks         Task[]
}

model Task {
  id              String     @id @default(cuid())
  requestId       String
  bookingId      String?
  clientId        String
  workerId        String
  clientName      String
  workerName      String
  title           String
  description     String
  amount          Decimal    @db.Decimal(10, 2)
  status          TaskStatus @default(PENDING)
  escrowStatus    EscrowStatus @default(NONE)
  payoutStatus    PayoutStatus @default(PENDING)
  createdAt       DateTime   @default(now())
  updatedAt       DateTime   @updatedAt
  request         Request    @relation(fields: [requestId], references: [id])
  booking         Booking?   @relation(fields: [bookingId], references: [id])
  client          User       @relation(fields: [clientId], references: [id])
  worker          User       @relation(fields: [workerId], references: [id])
}

model Booking {
  id                String         @id @default(cuid())
  listingId         String
  bookingId         String?
  clientId          String
  providerId        String
  clientName        String
  providerName      String
  amount            Decimal       @db.Decimal(10, 2)
  paymentMethod     String
  paymentStatus     PaymentStatus @default(PENDING)
  status            BookingStatus @default(PENDING)
  escrowStatus      EscrowStatus   @default(NONE)
  escrowApprovalStatus EscrowApprovalStatus @default(PENDING)
  idempotencyKey     String         @unique
  timestamp         DateTime       @default(now())
  listing           Listing       @relation(fields: [listingId], references: [id])
  task              Task?         @relation(fields: [bookingId], references: [id])
  client            User          @relation(fields: [clientId], references: [id])
  provider          User          @relation(fields: [providerId], references: [id])
}

model Conversation {
  id            String   @id @default(cuid())
  userOneId     String
  userOneName   String
  userTwoId     String
  userTwoName   String
  lastMessageAt DateTime?
  createdAt     DateTime @default(now())
  userOne       User     @relation(fields: [userOneId], references: [id])
  userTwo       User     @relation(fields: [userTwoId], references: [id])
  messages      Message[]
}

model Message {
  id              String   @id @default(cuid())
  conversationId  String
  senderId        String
  senderName      String
  content         String
  isRead          Boolean  @default(false)
  createdAt       DateTime @default(now())
  conversation    Conversation @relation(fields: [conversationId], references: [id])
}

model Notification {
  id          String   @id @default(cuid())
  userId      String
  title       String
  description String
  type        NotificationType
  isRead      Boolean  @default(false)
  createdAt   DateTime @default(now())
}

model LedgerEntry {
  id                String           @id @default(cuid())
  userId            String
  amountMinor       Int
  balanceBefore     Int
  balanceAfter      Int
  type              LedgerType
  reference         String
  idempotencyKey    String
  metadata          Json?
  createdAt         DateTime         @default(now())
}

model Withdrawal {
  id            String         @id @default(cuid())
  userId        String
  amountInGhs   Decimal       @db.Decimal(10, 2)
  accountNumber String
  bankCode      String
  accountName   String
  status        WithdrawalStatus @default(PENDING)
  idempotencyKey String         @unique
  rejectedReason String?
  approvedAt    DateTime?
  createdAt     DateTime      @default(now())
}

enum Role {
  CLIENT
  WORKER
  ADMIN
}

enum ListingStatus {
  ACTIVE
  INACTIVE
  REMOVED
}

enum RequestStatus {
  OPEN
  IN_PROGRESS
  COMPLETED
  CANCELLED
}

enum TaskStatus {
  PENDING
  IN_PROGRESS
  COMPLETED
  CANCELLED
}

enum EscrowStatus {
  NONE
  HELD
  RELEASED
  REFUNDED
}

enum PayoutStatus {
  PENDING
  APPROVED
  REJECTED
  COMPLETED
}

enum BookingStatus {
  PENDING
  CONFIRMED
  COMPLETED
  CANCELLED
}

enum PaymentStatus {
  PENDING
  INITIATING
  SUCCESS
  FAILED
  INITIATION_REVIEW
}

enum EscrowApprovalStatus {
  PENDING
  APPROVED
  REJECTED
}

enum LedgerType {
  DEPOSIT
  WITHDRAWAL
  TRANSFER_IN
  TRANSFER_OUT
  ESCROW_HOLD
  ESCROW_RELEASE
  ESCROW_REFUND
  PLATFORM_FEE
}

enum NotificationType {
  MESSAGE
  GIG
  TASK
  PAYMENT
  SYSTEM
}

enum WithdrawalStatus {
  PENDING
  APPROVED
  REJECTED
  COMPLETED
}
```

## Implementation Steps

### Phase 1: Setup & Dependencies
1. Remove Firebase packages
2. Install Prisma, Passport, Socket.io, etc.
3. Initialize Prisma
4. Configure PostgreSQL (local or Vercel Postgres)

### Phase 2: Database Schema
1. Create Prisma schema
2. Run migrations
3. Seed test data

### Phase 3: Authentication
1. Set up Passport.js strategies
2. Implement session middleware
3. Create auth API endpoints
4. Update client auth

### Phase 4: Server Refactor
1. Replace Firebase Admin with Prisma
2. Update all domain modules to use Prisma
3. Remove Firebase-specific code

### Phase 5: Real-time
1. Set up Socket.io server
2. Implement event handlers
3. Update client to use Socket.io client
4. Replace Firestore real-time sync

### Phase 6: File Storage
1. Configure Vercel Blob Storage
2. Create upload API endpoints
3. Update client upload logic

### Phase 7: Deployment
1. Configure Vercel settings
2. Set up environment variables
3. Deploy and test

## Risk Assessment

**High Risk:**
- Data loss if not migrated properly
- Breaking changes to existing users
- Auth session invalidation

**Mitigation:**
- Export existing data from Firestore before removal
- Consider creating migration scripts if you have production data
- Test thoroughly in development first

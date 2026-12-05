# Payment System - Production Configuration Guide

## Overview
The Bob Platform uses Paystack for all Mobile Money (MoMo) transactions in Ghana. The system handles:
- Wallet deposits via MoMo push
- Service booking payments
- Custom gig request payments
- Wallet withdrawals (with admin approval)
- Peer-to-peer transfers (with admin approval)

## Required Environment Variables

### Paystack Configuration
```bash
PAYSTACK_SECRET_KEY=sk_live_...  # Required for production
PAYSTACK_PUBLIC_KEY=pk_live_...  # Required for client-side
```

**Important:** The payment system will NOT work without `PAYSTACK_SECRET_KEY` configured. It throws an error if missing.

## Payment Flow Architecture

### 1. Wallet Deposit Flow
```
User initiates deposit → Paystack MoMo Push → User enters PIN on phone 
→ Paystack Webhook → Transaction marked "pending_approval" → Admin approves 
→ Wallet credited
```

**API Endpoint:** `POST /api/wallet/deposit`

**Parameters:**
- `userId` - User ID
- `amount` - Deposit amount in GHS
- `phoneNumber` - Ghanaian mobile number (format: 0541234567 or +233541234567)
- `network` - 'mtn' or 'telecel'
- `userName` - User's name
- `customerEmail` - User's email (optional, defaults to fallback)

**Response:**
```json
{
  "success": true,
  "message": "Wallet deposit requested.",
  "reference": "wdep_userId_timestamp",
  "paystackStatus": "pending"
}
```

### 2. Service Booking Payment Flow
```
User books service → Paystack MoMo Push → User enters PIN on phone 
→ Paystack Webhook → Booking confirmed → Task created for worker
```

**API Endpoint:** `POST /api/bookings/initiate-payment`

### 3. Custom Gig Request Payment Flow
```
User creates gig request → Paystack MoMo Push → User enters PIN on phone 
→ Paystack Webhook → Request marked "Paid" → Gig goes live
```

**API Endpoint:** `POST /api/requests/initiate-payment`

### 4. Wallet Withdrawal Flow
```
User requests withdrawal → Balance deducted immediately 
→ Transaction marked "pending_approval" → Admin approves 
→ Funds sent to user's MoMo number
```

**API Endpoint:** `POST /api/wallet/withdraw`

**Security:** Balance is deducted immediately to prevent double-spending. Admin approval required for actual disbursement.

### 5. Peer-to-Peer Transfer Flow
```
User initiates transfer → Balance deducted immediately 
→ Transaction marked "pending_approval" → Admin approves 
→ Recipient wallet credited
```

**API Endpoint:** `POST /api/wallet/transfer`

**Security:** Balance is deducted immediately. Admin approval required for recipient credit.

## Webhook Configuration

### Paystack Webhook URL
Configure in Paystack Dashboard:
```
https://your-app-name.onrender.com/api/webhook/paystack
```

**Webhook Handles:**
- `charge.success` - Payment completed successfully
- Updates transaction statuses in Firestore
- Creates notifications for users
- Generates system alerts for admin
- Credits wallets (for deposits after admin approval)

**Security Features:**
- HMAC SHA512 signature verification (if PAYSTACK_SECRET_KEY is configured)
- Reference validation
- User existence verification
- Transaction state management

## Admin Approval System

### Required Admin Actions
1. **Wallet Deposits** - Admin must approve after Paystack webhook confirms payment
2. **Withdrawals** - Admin must approve before funds are sent to user's MoMo
3. **Transfers** - Admin must approve before recipient is credited

### Admin API Endpoints
- `POST /api/admin/approve-transaction` - Approve pending transaction
- `POST /api/admin/reject-transaction` - Reject and refund transaction

**Parameters:**
- `transactionId` - The wallet transaction ID to approve/reject
- `reason` - (for rejection) Reason for rejection

## Phone Number Formatting

The system automatically normalizes Ghanaian phone numbers:
- `0541234567` → `0541234567` (already correct)
- `+233541234567` → `0541234567` (converted)
- `541234567` → `0541234567` (converted)

**Supported Networks:**
- `mtn` → Paystack provider: `mtn`
- `telecel` → Paystack provider: `vod` (formerly Vodafone)

## Amount Handling

- **Input:** Amount in GHS (e.g., 50.50 for ₵50.50)
- **Paystack API:** Amount in pesewas (multiplied by 100)
- **Firestore:** Stored in GHS decimal format

## Transaction Status Flow

### Deposit
1. `pending_payment` - Paystack push initiated
2. `pending_approval` - Paystack webhook confirmed payment success
3. `completed` - Admin approved and wallet credited
4. `failed` - Payment failed or rejected by admin

### Withdrawal
1. `pending_approval` - Balance deducted, awaiting admin approval
2. `completed` - Admin approved, funds sent to MoMo
3. `failed` - Admin rejected, balance refunded

### Transfer
1. `pending_approval` - Balance deducted, awaiting admin approval
2. `completed` - Admin approved, recipient credited
3. `failed` - Admin rejected, balance refunded to sender

## Security Measures

1. **Balance Deduction on Withdrawal/Transfer** - Prevents double-spending
2. **Admin Approval Required** - All outgoing funds require admin verification
3. **Webhook Signature Verification** - Prevents fraudulent webhook calls
4. **User Existence Validation** - All operations verify user exists
5. **Transaction Logging** - All transactions are logged in Firestore
6. **System Alerts** - Admin alerted of all pending transactions

## Production Checklist

- [ ] Configure `PAYSTACK_SECRET_KEY` in environment variables
- [ ] Configure `PAYSTACK_PUBLIC_KEY` in environment variables
- [ ] Add webhook URL to Paystack Dashboard
- [ ] Add production URL to Firebase Authorized Domains
- [ ] Test deposit with small amount
- [ ] Verify webhook receives callbacks
- [ ] Test admin approval flow
- [ ] Test withdrawal with small amount
- [ ] Test peer-to-peer transfer
- [ ] Verify all notifications are sent

## Testing in Production

### Small Amount Test
1. Deposit ₵1.00 via wallet
2. Wait for Paystack webhook
3. Admin approves deposit
4. Verify wallet balance updated
5. Withdraw ₵0.50
6. Admin approves withdrawal
7. Verify funds received on phone

### Monitoring
- Check Firestore `wallet_transactions` collection
- Check Firestore `system_alerts` collection
- Check Paystack Dashboard for transaction history
- Monitor server logs for webhook events

## Error Handling

Common errors and solutions:

**"PAYSTACK_SECRET_KEY is not configured"**
- Solution: Add PAYSTACK_SECRET_KEY to environment variables

**"Insufficient wallet balance"**
- Solution: User needs to deposit funds first

**"User profile not found"**
- Solution: Ensure user exists in Firestore user_profiles collection

**"Invalid webhook signature"**
- Solution: Verify PAYSTACK_SECRET_KEY matches Paystack Dashboard

**"Transaction is already in X status"**
- Solution: Transaction already processed, check current status

## Support

For Paystack-related issues:
- Paystack Dashboard: https://dashboard.paystack.co
- Paystack Documentation: https://paystack.com/docs

For platform issues:
- Check server logs
- Verify Firestore data
- Review system alerts in admin dashboard

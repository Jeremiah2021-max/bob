# Bob Platform - Production Deployment Guide

## Render Deployment

### Prerequisites
- Render account (https://render.com)
- GitHub repository with your code
- Firebase project configured
- Paystack account with API keys

### Environment Variables (Required)

Set these in your Render dashboard under Environment Variables:

```
NODE_ENV=production
PORT=10000
GEMINI_API_KEY=your_gemini_api_key
APP_URL=https://your-app-name.onrender.com
VITE_PAYSTACK_PUBLIC_KEY=pk_live_...
PAYSTACK_SECRET_KEY=sk_live_...
```

### Paystack verification

The project currently has live-looking keys set in the local environment file, and they are not empty placeholders:

- `VITE_PAYSTACK_PUBLIC_KEY` begins with `pk_live_`
- `PAYSTACK_SECRET_KEY` begins with `sk_live_`

This indicates the app is configured for live Paystack rather than sandbox/test keys. Confirm these values matches your production Paystack account before launch.

### Exact payout approval flow for administrators

1. A user deposits or requests a transfer/cash-out.
2. The request is stored in `wallet_transactions` with `status: 'pending_approval'`.
3. The platform admin opens the approval panel and chooses Approve or Reject.
4. Approve: wallet is updated, notifications are sent, and the transaction is marked complete.
5. Reject: funds are refunded back to the client wallet and the alert is closed.
6. Escrow-based gig work is released after completion using the admin payout action, with 95% to the worker and 5% retained by the platform.

### Firebase Configuration

Your Firebase configuration is already in:
- `src/lib/firebase.ts` (client-side)
- `server.ts` (server-side)

Ensure these match your Firebase project `bob-db-832`.

### Deployment Steps

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Production ready"
   git push origin main
   ```

2. **Create Render Web Service**
   - Go to Render Dashboard
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Render will detect `render.yaml` automatically
   - Or configure manually:
     - **Build Command**: `npm run build`
     - **Start Command**: `npm start`
     - **Runtime**: Node

3. **Add Environment Variables**
   - Add all required environment variables listed above
   - Never commit `.env` file to GitHub

4. **Deploy**
   - Click "Deploy Web Service"
   - Render will build and deploy your app

### Post-Deployment Configuration

1. **Firebase Console**
   - Add your Render URL to Authorized Domains:
     - Go to Firebase Console → Authentication → Settings → Authorized Domains
     - Add: `https://your-app-name.onrender.com`

2. **Paystack**
   - Add your Render URL to Paystack webhook settings:
     - Go to Paystack Dashboard → Settings → Webhooks
     - Add: `https://your-app-name.onrender.com/api/webhook/paystack`

### Admin Access

Use the Firebase admin credentials created earlier:
- **Email**: mr2bob2@gmail.com
- **Password**: mrbob123

### Troubleshooting

- **Build fails**: Check Render build logs for dependency issues
- **Auth fails**: Verify Firebase authorized domains include your Render URL
- **Payments fail**: Ensure Paystack keys are correct and webhook URL is configured
- **Database issues**: Verify Firestore is in production mode with proper rules

### Monitoring

- Render provides built-in logs and metrics
- Check Firebase Console for authentication events
- Monitor Paystack dashboard for payment transactions

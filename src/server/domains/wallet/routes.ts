import express from 'express';
import { walletService } from './service.js';

const router = express.Router();

const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
  next();
};

const requireAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const user = req.user as any;
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin only' });
  next();
};

// ─── Balance & history ────────────────────────────────────────────────────────

router.get('/balance', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    res.json(await walletService.getBalance(userId));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get('/ledger', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const entries = await walletService.getLedger(userId, Number(req.query.limit) || 50);
    res.json({ entries });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get('/withdrawals', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    res.json({ withdrawals: await walletService.getWithdrawals(userId) });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ─── Deposit (Paystack MoMo STK push) ────────────────────────────────────────

router.post('/deposit', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const email  = (req.user as any).email;
    const { amountInGhs, phoneNumber, provider } = req.body;

    if (!amountInGhs || !phoneNumber || !provider) {
      return res.status(400).json({ error: 'amountInGhs, phoneNumber and provider are required' });
    }

    const result = await walletService.createDeposit({
      userId,
      amountInGhs: Number(amountInGhs),
      email,
      phoneNumber,
      provider,
    });
    res.json(result);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// Submit OTP if Paystack requests one
router.post('/deposit/otp', requireAuth, async (req, res) => {
  try {
    const { reference, otp } = req.body;
    if (!reference || !otp) return res.status(400).json({ error: 'reference and otp are required' });
    res.json(await walletService.submitOtp({ reference, otp }));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// Submit PIN if Paystack requests one
router.post('/deposit/pin', requireAuth, async (req, res) => {
  try {
    const { reference, pin } = req.body;
    if (!reference || !pin) return res.status(400).json({ error: 'reference and pin are required' });
    res.json(await walletService.submitPin({ reference, pin }));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// Poll deposit status
router.get('/deposit/status/:reference', requireAuth, async (req, res) => {
  try {
    res.json(await walletService.checkDepositStatus(req.params.reference));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ─── Paystack webhook (no auth — Paystack calls this directly) ────────────────

router.post('/webhook/paystack', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const signature = req.headers['x-paystack-signature'] as string;
    const rawBody   = req.body.toString('utf8');
    await walletService.handlePaystackWebhook(rawBody, signature);
    res.sendStatus(200);
  } catch (e: any) {
    console.error('[Webhook] Paystack error:', e.message);
    res.sendStatus(400);
  }
});

// ─── Withdrawal ───────────────────────────────────────────────────────────────

router.post('/withdraw', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const { amountInGhs, accountNumber, bankCode, accountName } = req.body;

    if (!amountInGhs || !accountNumber || !bankCode || !accountName) {
      return res.status(400).json({ error: 'amountInGhs, accountNumber, bankCode and accountName are required' });
    }

    res.json(await walletService.createWithdrawal({
      userId,
      amountInGhs: Number(amountInGhs),
      accountNumber,
      bankCode,
      accountName,
    }));
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ─── P2P Transfer ─────────────────────────────────────────────────────────────

router.post('/transfer', requireAuth, async (req, res) => {
  try {
    const senderId = (req.user as any).id;
    const { receiverId, amountInGhs } = req.body;
    if (!receiverId || !amountInGhs) {
      return res.status(400).json({ error: 'receiverId and amountInGhs are required' });
    }
    res.json(await walletService.initiateTransfer({
      senderId,
      receiverId,
      amountInGhs: Number(amountInGhs),
    }));
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ─── Recipient search ─────────────────────────────────────────────────────────

router.get('/search-recipient', requireAuth, async (req, res) => {
  try {
    const excludeId = (req.user as any).id;
    const q = String(req.query.q || '').trim();
    if (!q || q.length < 2) return res.status(400).json({ error: 'Query too short' });
    res.json(await walletService.searchRecipient(q, excludeId));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ─── Admin wallet adjustment ──────────────────────────────────────────────────

router.post('/admin/adjust', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { userId, amount, action, reason } = req.body;
    if (!userId || !amount || !action || !reason) {
      return res.status(400).json({ error: 'userId, amount, action and reason are required' });
    }
    res.json(await walletService.adminAdjust({
      userId,
      amount: Number(amount),
      action,
      reason,
    }));
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

export default router;

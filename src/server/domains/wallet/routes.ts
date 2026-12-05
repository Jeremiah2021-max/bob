import express from 'express';
import { walletService } from './service.js';

const router = express.Router();

// Middleware to check if user is authenticated
const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
};

// Get wallet balance
router.get('/balance', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const balance = await walletService.getBalance(userId);
    res.json(balance);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get transaction history
router.get('/ledger', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const limit = Number(req.query.limit) || 50;
    const ledger = await walletService.getLedger(userId, limit);
    res.json({ ledger });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get withdrawals
router.get('/withdrawals', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const withdrawals = await walletService.getWithdrawals(userId);
    res.json({ withdrawals });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create deposit
router.post('/deposit', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const { amountInGhs, email, phoneNumber, provider } = req.body;

    if (!amountInGhs || !email || !phoneNumber || !provider) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await walletService.createDeposit({
      userId,
      amountInGhs: Number(amountInGhs),
      email,
      phoneNumber,
      provider,
    });

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// P2P Transfer
router.post('/transfer', requireAuth, async (req, res) => {
  try {
    const senderId = (req.user as any).id;
    const { receiverId, amountInGhs } = req.body;

    if (!receiverId || !amountInGhs) {
      return res.status(400).json({ error: 'receiverId and amountInGhs are required' });
    }

    const result = await walletService.initiateTransfer({
      senderId,
      receiverId,
      amountInGhs: Number(amountInGhs),
    });

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create withdrawal
router.post('/withdraw', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const { amountInGhs, accountNumber, bankCode, accountName } = req.body;

    if (!amountInGhs || !accountNumber || !bankCode || !accountName) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await walletService.createWithdrawal({
      userId,
      amountInGhs: Number(amountInGhs),
      accountNumber,
      bankCode,
      accountName,
    });

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

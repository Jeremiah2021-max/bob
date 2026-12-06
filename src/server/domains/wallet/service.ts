import { prisma } from '../../../lib/db.js';
import {
  paystackClient,
  toMinorUnits,
  fromMinorUnits,
  normalizeGhanaPhone,
  createTransferRecipient,
  initiateTransfer,
  verifyPaystackSignature,
  getPaystackWebhookSecret,
} from '../../../lib/fintech/paystack.js';
import { randomUUID } from 'crypto';

// Platform commission on cashouts (5%)
const CASHOUT_COMMISSION_RATE = 0.05;

export class WalletService {
  private toPesewas(ghs: number) { return Math.round(ghs * 100); }
  private toGhs(pesewas: number) { return Number((pesewas / 100).toFixed(2)); }

  private async getUserOrThrow(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('User not found');
    return user;
  }

  // ─── DEPOSIT (Paystack MoMo STK push) ────────────────────────────────────
  async createDeposit({
    userId,
    amountInGhs,
    email,
    phoneNumber,
    provider,
  }: {
    userId: string;
    amountInGhs: number;
    email: string;
    phoneNumber: string;
    provider: string;
  }) {
    if (!userId || !email || !phoneNumber || !provider) {
      throw new Error('Missing required deposit fields');
    }
    const amount = Number(amountInGhs);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Amount must be greater than zero');
    }

    const reference = `dep_${userId}_${randomUUID()}`;
    const normalizedPhone = normalizeGhanaPhone(phoneNumber);

    // Initiate Paystack MoMo charge — sends STK push to user's phone
    const response = await paystackClient.post('/charge', {
      email,
      amount: toMinorUnits(amount),
      currency: 'GHS',
      reference,
      mobile_money: {
        phone: normalizedPhone,
        provider: provider.toLowerCase(), // mtn, vodafone, tigo
      },
      metadata: {
        userId,
        type: 'WALLET_DEPOSIT',
      },
    });

    const data = response.data?.data;
    const status = data?.status; // 'send_otp', 'pay_offline', 'pending', 'success'

    // Store a pending ledger entry so the webhook can find it
    await prisma.ledgerEntry.create({
      data: {
        userId,
        amountMinor: this.toPesewas(amount),
        balanceBefore: this.toPesewas(Number((await this.getUserOrThrow(userId)).walletBalance)),
        balanceAfter: 0, // updated by webhook
        type: 'DEPOSIT',
        reference,
        idempotencyKey: reference,
        metadata: { status: 'PENDING', provider, phoneNumber: normalizedPhone },
      },
    });

    return {
      success: true,
      reference,
      status,
      displayMessage: status === 'send_otp'
        ? 'Enter the OTP sent to your phone'
        : 'Check your phone and enter your MoMo PIN to complete the deposit',
      amountInGhs: amount,
    };
  }

  // ─── SUBMIT OTP (if Paystack asks for one) ───────────────────────────────
  async submitOtp({ reference, otp }: { reference: string; otp: string }) {
    const response = await paystackClient.post('/charge/submit_otp', { otp, reference });
    return { success: true, status: response.data?.data?.status };
  }

  // ─── SUBMIT PIN ──────────────────────────────────────────────────────────
  async submitPin({ reference, pin }: { reference: string; pin: string }) {
    const response = await paystackClient.post('/charge/submit_pin', { pin, reference });
    return { success: true, status: response.data?.data?.status };
  }

  // ─── CHECK CHARGE STATUS ─────────────────────────────────────────────────
  async checkDepositStatus(reference: string) {
    const response = await paystackClient.get(`/charge/${reference}`);
    const data = response.data?.data;
    return { status: data?.status, reference };
  }

  // ─── WEBHOOK: credit tokens after successful Paystack charge ─────────────
  async handlePaystackWebhook(rawBody: string, signature: string) {
    const secret = getPaystackWebhookSecret();
    if (secret && !verifyPaystackSignature(rawBody, signature, secret)) {
      throw new Error('Invalid webhook signature');
    }

    const event = JSON.parse(rawBody);
    const { event: eventName, data } = event;

    if (eventName === 'charge.success') {
      const reference = data.reference as string;
      const amountInGhs = fromMinorUnits(data.amount);
      const userId = data.metadata?.userId as string;

      if (!userId || !reference) return { received: true };

      // Idempotency — don't credit twice
      const existing = await prisma.ledgerEntry.findFirst({
        where: { reference, metadata: { path: ['status'], equals: 'COMPLETED' } },
      });
      if (existing) return { received: true };

      const user = await this.getUserOrThrow(userId);
      const balanceBefore = Number(user.walletBalance);
      const balanceAfter = Number((balanceBefore + amountInGhs).toFixed(2));

      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { walletBalance: balanceAfter },
        }),
        prisma.ledgerEntry.updateMany({
          where: { reference },
          data: {
            balanceAfter: this.toPesewas(balanceAfter),
            metadata: { status: 'COMPLETED', completedAt: new Date().toISOString() },
          },
        }),
      ]);

      console.log(`[Wallet] Credited ₵${amountInGhs} tokens to user ${userId}`);
    }

    if (eventName === 'transfer.success' || eventName === 'transfer.failed') {
      await this.handleTransferWebhook(eventName, data);
    }

    return { received: true };
  }

  private async handleTransferWebhook(eventName: string, data: any) {
    const transferCode = data.transfer_code as string;
    if (!transferCode) return;

    const withdrawal = await prisma.withdrawal.findFirst({
      where: { idempotencyKey: { contains: transferCode } },
    });
    if (!withdrawal) return;

    if (eventName === 'transfer.success') {
      await prisma.withdrawal.update({
        where: { id: withdrawal.id },
        data: { status: 'COMPLETED', approvedAt: new Date() },
      });
    } else {
      // Refund the user on failed transfer
      const user = await this.getUserOrThrow(withdrawal.userId);
      const refundAmount = Number(withdrawal.amountInGhs);
      await prisma.$transaction([
        prisma.user.update({
          where: { id: withdrawal.userId },
          data: { walletBalance: Number(user.walletBalance) + refundAmount },
        }),
        prisma.withdrawal.update({
          where: { id: withdrawal.id },
          data: { status: 'REJECTED', rejectedReason: 'Transfer failed — refunded' },
        }),
      ]);
    }
  }

  // ─── WITHDRAWAL (Paystack transfer to MoMo) ──────────────────────────────
  async createWithdrawal({
    userId,
    amountInGhs,
    accountNumber,
    bankCode,
    accountName,
  }: {
    userId: string;
    amountInGhs: number;
    accountNumber: string;
    bankCode: string;
    accountName: string;
  }) {
    const amount = Number(amountInGhs);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('Invalid amount');

    const user = await this.getUserOrThrow(userId);
    const balance = Number(user.walletBalance);

    // Commission deducted from withdrawal amount
    const commission = Number((amount * CASHOUT_COMMISSION_RATE).toFixed(2));
    const payout = Number((amount - commission).toFixed(2));

    if (balance < amount) throw new Error(`Insufficient balance. You have ₵${balance.toFixed(2)}`);
    if (payout <= 0) throw new Error('Amount too small after commission');

    const idempotencyKey = `withdrawal_${userId}_${randomUUID()}`;
    const newBalance = Number((balance - amount).toFixed(2));

    // Create transfer recipient on Paystack
    const recipient = await createTransferRecipient({
      name: accountName,
      accountNumber,
      bankCode,
    });

    // Initiate the transfer
    const transfer = await initiateTransfer({
      amountInGhs: payout,
      recipientCode: recipient.recipient_code,
      reason: `Bob platform cashout for ${accountName}`,
    });

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { walletBalance: newBalance },
      }),
      prisma.withdrawal.create({
        data: {
          userId,
          amountInGhs: amount,
          accountNumber,
          bankCode,
          accountName,
          idempotencyKey: `${idempotencyKey}_${transfer.transfer_code || ''}`,
          status: 'PENDING',
        },
      }),
      prisma.ledgerEntry.create({
        data: {
          userId,
          amountMinor: -this.toPesewas(amount),
          balanceBefore: this.toPesewas(balance),
          balanceAfter: this.toPesewas(newBalance),
          type: 'WITHDRAWAL',
          reference: idempotencyKey,
          idempotencyKey,
          metadata: { commission, payout, transferCode: transfer.transfer_code },
        },
      }),
    ]);

    return {
      success: true,
      payout,
      commission,
      newBalance,
      message: `₵${payout.toFixed(2)} will be sent to ${accountNumber} (₵${commission.toFixed(2)} platform fee deducted)`,
    };
  }

  // ─── P2P TRANSFER ────────────────────────────────────────────────────────
  async initiateTransfer({
    senderId,
    receiverId,
    amountInGhs,
  }: {
    senderId: string;
    receiverId: string;
    amountInGhs: number;
  }) {
    const amount = Number(amountInGhs);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('Invalid amount');
    if (senderId === receiverId) throw new Error('Cannot transfer to yourself');

    const [sender, receiver] = await Promise.all([
      this.getUserOrThrow(senderId),
      this.getUserOrThrow(receiverId),
    ]);

    const senderBalance = Number(sender.walletBalance);
    if (senderBalance < amount) throw new Error(`Insufficient balance. You have ₵${senderBalance.toFixed(2)}`);

    const AUTO_APPROVE_LIMIT = 10;
    const autoApproved = amount <= AUTO_APPROVE_LIMIT;
    const idempotencyKey = `p2p_${senderId}_${receiverId}_${randomUUID()}`;

    const newSenderBalance = Number((senderBalance - amount).toFixed(2));
    const newReceiverBalance = autoApproved
      ? Number((Number(receiver.walletBalance) + amount).toFixed(2))
      : Number(receiver.walletBalance);

    await prisma.$transaction([
      prisma.user.update({ where: { id: senderId }, data: { walletBalance: newSenderBalance } }),
      ...(autoApproved ? [
        prisma.user.update({ where: { id: receiverId }, data: { walletBalance: newReceiverBalance } }),
      ] : []),
      prisma.ledgerEntry.create({
        data: {
          userId: senderId,
          amountMinor: -this.toPesewas(amount),
          balanceBefore: this.toPesewas(senderBalance),
          balanceAfter: this.toPesewas(newSenderBalance),
          type: 'TRANSFER_OUT',
          reference: `to_${receiverId}`,
          idempotencyKey: `${idempotencyKey}_out`,
          metadata: { receiverId, receiverName: receiver.name, autoApproved },
        },
      }),
      ...(autoApproved ? [
        prisma.ledgerEntry.create({
          data: {
            userId: receiverId,
            amountMinor: this.toPesewas(amount),
            balanceBefore: this.toPesewas(Number(receiver.walletBalance)),
            balanceAfter: this.toPesewas(newReceiverBalance),
            type: 'TRANSFER_IN',
            reference: `from_${senderId}`,
            idempotencyKey: `${idempotencyKey}_in`,
            metadata: { senderId, senderName: sender.name, autoApproved },
          },
        }),
      ] : []),
    ]);

    return {
      success: true,
      autoApproved,
      newBalance: newSenderBalance,
      message: autoApproved
        ? `₵${amount.toFixed(2)} sent to ${receiver.name} instantly`
        : `Transfer of ₵${amount.toFixed(2)} to ${receiver.name} is pending admin approval`,
    };
  }

  // ─── SEARCH RECIPIENT ────────────────────────────────────────────────────
  async searchRecipient(query: string, excludeId: string) {
    const users = await prisma.user.findMany({
      where: {
        AND: [
          { id: { not: excludeId } },
          {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { email: { contains: query, mode: 'insensitive' } },
              { studentId: { contains: query, mode: 'insensitive' } },
            ],
          },
        ],
      },
      select: { id: true, name: true, email: true },
      take: 5,
    });

    if (users.length === 0) return { found: false };
    return { found: true, recipient: users[0] };
  }

  // ─── BALANCE ─────────────────────────────────────────────────────────────
  async getBalance(userId: string) {
    const user = await this.getUserOrThrow(userId);
    return { balance: Number(user.walletBalance) };
  }

  // ─── LEDGER ──────────────────────────────────────────────────────────────
  async getLedger(userId: string, limit = 50) {
    const entries = await prisma.ledgerEntry.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return entries.map(e => ({
      id: e.id,
      type: e.type,
      amountInGhs: this.toGhs(Math.abs(e.amountMinor)),
      balanceAfterInGhs: this.toGhs(e.balanceAfter),
      reference: e.reference,
      metadata: e.metadata,
      timestamp: e.createdAt.toISOString(),
      status: (e.metadata as any)?.status ?? 'COMPLETED',
    }));
  }

  // ─── WITHDRAWALS ─────────────────────────────────────────────────────────
  async getWithdrawals(userId: string) {
    return prisma.withdrawal.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─── ADMIN: manual wallet adjust ─────────────────────────────────────────
  async adminAdjust({
    userId,
    amount,
    action,
    reason,
  }: {
    userId: string;
    amount: number;
    action: 'credit' | 'debit';
    reason: string;
  }) {
    const user = await this.getUserOrThrow(userId);
    const balance = Number(user.walletBalance);
    const delta = action === 'credit' ? amount : -amount;
    const newBalance = Number((balance + delta).toFixed(2));

    if (newBalance < 0) throw new Error('Insufficient balance for debit');

    const idempotencyKey = `admin_${action}_${userId}_${randomUUID()}`;

    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { walletBalance: newBalance } }),
      prisma.ledgerEntry.create({
        data: {
          userId,
          amountMinor: this.toPesewas(delta),
          balanceBefore: this.toPesewas(balance),
          balanceAfter: this.toPesewas(newBalance),
          type: action === 'credit' ? 'DEPOSIT' : 'WITHDRAWAL',
          reference: `admin_${action}`,
          idempotencyKey,
          metadata: { reason, adminAction: true },
        },
      }),
    ]);

    return { success: true, newBalance, message: `Wallet ${action}ed ₵${amount.toFixed(2)}. Reason: ${reason}` };
  }
}

export const walletService = new WalletService();

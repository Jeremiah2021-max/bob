import { prisma } from '../../../lib/db.js';
import axios from 'axios';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || '';
const PAYSTACK_WEBHOOK_SECRET = process.env.PAYSTACK_WEBHOOK_SECRET || '';

export interface DepositInput {
  userId: string;
  amountInGhs: number;
  email: string;
  phoneNumber: string;
  provider: string;
}

export interface TransferInput {
  senderId: string;
  receiverId: string;
  amountInGhs: number;
}

export interface WithdrawalInput {
  userId: string;
  amountInGhs: number;
  accountNumber: string;
  bankCode: string;
  accountName: string;
}

export class WalletService {
  // Convert GHS to pesewas (integer cents)
  private toPesewas(amountInGhs: number): number {
    return Math.round(amountInGhs * 100);
  }

  // Convert pesewas to GHS
  private toGhs(pesewas: number): number {
    return pesewas / 100;
  }

  // Helper to get current user balance
  private async getUserBalance(userId: string): Promise<number> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { walletBalance: true },
    });

    if (!user) {
      throw new Error('User not found');
    }

    return Number(user.walletBalance);
  }

  // Create ledger entry
  private async createLedgerEntry(params: {
    userId: string;
    amountMinor: number;
    balanceBefore: number;
    balanceAfter: number;
    type: 'DEPOSIT' | 'WITHDRAWAL' | 'TRANSFER_IN' | 'TRANSFER_OUT' | 'ESCROW_HOLD' | 'ESCROW_RELEASE' | 'ESCROW_REFUND' | 'PLATFORM_FEE';
    reference: string;
    idempotencyKey: string;
    metadata?: any;
  }) {
    return prisma.ledgerEntry.create({
      data: params,
    });
  }

  // Create deposit via Paystack
  async createDeposit(input: DepositInput) {
    const { userId, amountInGhs, email, phoneNumber, provider } = input;
    const amountMinor = this.toPesewas(amountInGhs);
    const idempotencyKey = `deposit_${userId}_${Date.now()}`;

    // Check if idempotency key already exists
    const existing = await prisma.ledgerEntry.findFirst({
      where: { idempotencyKey },
    });

    if (existing) {
      throw new Error('Duplicate deposit request');
    }

    // Get current balance
    const currentBalance = await this.getUserBalance(userId);

    // Initiate Paystack transaction
    try {
      const response = await axios.post(
        'https://api.paystack.co/transaction/initialize',
        {
          amount: amountMinor * 100, // Paystack expects amount in kobo (GHS * 100 * 100)
          email,
          metadata: {
            userId,
            phoneNumber,
            provider,
            idempotencyKey,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const { data } = response.data;

      return {
        success: true,
        authorizationUrl: data.authorization_url,
        reference: data.reference,
        accessCode: data.access_code,
        idempotencyKey,
      };
    } catch (error: any) {
      console.error('Paystack deposit error:', error.response?.data || error.message);
      throw new Error('Failed to initiate deposit');
    }
  }

  // Handle Paystack webhook for successful deposit
  async handleDepositSuccess(reference: string, amount: number, userId: string) {
    const amountMinor = this.toPesewas(amount);
    const idempotencyKey = `deposit_${reference}`;

    // Check if already processed
    const existing = await prisma.ledgerEntry.findFirst({
      where: { idempotencyKey },
    });

    if (existing) {
      return { success: true, message: 'Already processed' };
    }

    // Get current balance
    const currentBalance = await this.getUserBalance(userId);
    const newBalance = currentBalance + amount;

    // Update user balance
    await prisma.user.update({
      where: { id: userId },
      data: { walletBalance: newBalance },
    });

    // Create ledger entry
    await this.createLedgerEntry({
      userId,
      amountMinor,
      balanceBefore: this.toPesewas(currentBalance),
      balanceAfter: this.toPesewas(newBalance),
      type: 'DEPOSIT',
      reference,
      idempotencyKey,
      metadata: { provider: 'Paystack' },
    });

    return { success: true, newBalance };
  }

  // P2P Transfer
  async initiateTransfer(input: TransferInput) {
    const { senderId, receiverId, amountInGhs } = input;
    const amountMinor = this.toPesewas(amountInGhs);
    const idempotencyKey = `transfer_${senderId}_${receiverId}_${Date.now()}`;

    // Check if users exist
    const [sender, receiver] = await Promise.all([
      prisma.user.findUnique({ where: { id: senderId } }),
      prisma.user.findUnique({ where: { id: receiverId } }),
    ]);

    if (!sender || !receiver) {
      throw new Error('User not found');
    }

    if (senderId === receiverId) {
      throw new Error('Cannot transfer to yourself');
    }

    // Check sender balance
    const senderBalance = Number(sender.walletBalance);
    if (senderBalance < amountInGhs) {
      throw new Error('Insufficient balance');
    }

    // Auto-approve small transfers (under ₵10)
    const AUTO_APPROVE_THRESHOLD = 10;
    const isAutoApproved = amountInGhs < AUTO_APPROVE_THRESHOLD;

    if (isAutoApproved) {
      // Execute transfer immediately
      const newSenderBalance = senderBalance - amountInGhs;
      const newReceiverBalance = Number(receiver.walletBalance) + amountInGhs;

      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: senderId },
          data: { walletBalance: newSenderBalance },
        });
        await tx.user.update({
          where: { id: receiverId },
          data: { walletBalance: newReceiverBalance },
        });
        await this.createLedgerEntry({
          userId: senderId,
          amountMinor: -amountMinor,
          balanceBefore: this.toPesewas(senderBalance),
          balanceAfter: this.toPesewas(newSenderBalance),
          type: 'TRANSFER_OUT',
          reference: `transfer_to_${receiverId}`,
          idempotencyKey: `${idempotencyKey}_send`,
          metadata: { receiverId, receiverName: receiver.name },
        });
        await this.createLedgerEntry({
          userId: receiverId,
          amountMinor,
          balanceBefore: this.toPesewas(Number(receiver.walletBalance)),
          balanceAfter: this.toPesewas(newReceiverBalance),
          type: 'TRANSFER_IN',
          reference: `transfer_from_${senderId}`,
          idempotencyKey: `${idempotencyKey}_recv`,
          metadata: { senderId, senderName: sender.name },
        });
      });

      return {
        success: true,
        autoApproved: true,
        newBalance: newSenderBalance,
        message: 'Transfer completed instantly',
      };
    } else {
      // Large transfers require approval - just deduct from sender
      const newSenderBalance = senderBalance - amountInGhs;

      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: senderId },
          data: { walletBalance: newSenderBalance },
        });
        await this.createLedgerEntry({
          userId: senderId,
          amountMinor: -amountMinor,
          balanceBefore: this.toPesewas(senderBalance),
          balanceAfter: this.toPesewas(newSenderBalance),
          type: 'TRANSFER_OUT',
          reference: `transfer_to_${receiverId}`,
          idempotencyKey: `${idempotencyKey}_send`,
          metadata: { receiverId, receiverName: receiver.name, status: 'pending_approval' },
        });
      });

      return {
        success: true,
        autoApproved: false,
        newBalance: newSenderBalance,
        message: 'Transfer pending admin approval',
      };
    }
  }

  // Withdrawal request
  async createWithdrawal(input: WithdrawalInput) {
    const { userId, amountInGhs, accountNumber, bankCode, accountName } = input;
    const amountMinor = this.toPesewas(amountInGhs);
    const idempotencyKey = `withdrawal_${userId}_${Date.now()}`;

    // Check if idempotency key already exists
    const existing = await prisma.withdrawal.findUnique({
      where: { idempotencyKey },
    });

    if (existing) {
      throw new Error('Duplicate withdrawal request');
    }

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Check balance
    const currentBalance = Number(user.walletBalance);
    if (currentBalance < amountInGhs) {
      throw new Error('Insufficient balance');
    }

    // Deduct from balance
    const newBalance = currentBalance - amountInGhs;

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { walletBalance: newBalance },
      });
      await tx.withdrawal.create({
        data: {
          userId,
          amountInGhs,
          accountNumber,
          bankCode,
          accountName,
          idempotencyKey,
        },
      });
      await this.createLedgerEntry({
        userId,
        amountMinor: -amountMinor,
        balanceBefore: this.toPesewas(currentBalance),
        balanceAfter: this.toPesewas(newBalance),
        type: 'WITHDRAWAL',
        reference: `withdrawal_${accountNumber}`,
        idempotencyKey,
        metadata: { accountNumber, bankCode, accountName },
      });
    });

    return {
      success: true,
      newBalance,
      message: 'Withdrawal request submitted for approval',
    };
  }

  // Get wallet balance
  async getBalance(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { walletBalance: true },
    });

    if (!user) {
      throw new Error('User not found');
    }

    return {
      balance: Number(user.walletBalance),
    };
  }

  // Get transaction history
  async getLedger(userId: string, limit = 50) {
    const entries = await prisma.ledgerEntry.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return entries.map((entry) => ({
      ...entry,
      amountInGhs: this.toGhs(entry.amountMinor),
      balanceBeforeInGhs: this.toGhs(entry.balanceBefore),
      balanceAfterInGhs: this.toGhs(entry.balanceAfter),
    }));
  }

  // Get withdrawals
  async getWithdrawals(userId: string) {
    return prisma.withdrawal.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }
}

export const walletService = new WalletService();

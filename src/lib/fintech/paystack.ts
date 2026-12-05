import axios from 'axios';
import crypto from 'crypto';

export const toMinorUnits = (amountInGhs: number): number => {
  if (!Number.isFinite(amountInGhs) || amountInGhs < 0) {
    throw new Error('Amount must be a finite positive number');
  }

  return Math.round((amountInGhs + Number.EPSILON) * 100);
};

export const fromMinorUnits = (minorUnits: number): number => {
  if (!Number.isFinite(minorUnits) || minorUnits < 0) {
    throw new Error('Minor unit amount must be a finite positive number');
  }

  return Number((minorUnits / 100).toFixed(2));
};

export const normalizeGhanaPhone = (phoneNumber: string): string => {
  const digits = (phoneNumber || '').replace(/\D/g, '');

  if (!digits) {
    throw new Error('Phone number is required');
  }

  if (digits.startsWith('233')) {
    return '0' + digits.slice(3);
  }

  if (!digits.startsWith('0') && digits.length === 9) {
    return '0' + digits;
  }

  if (digits.length === 10 && digits.startsWith('0')) {
    return digits;
  }

  throw new Error('Unsupported Ghana mobile number format');
};

export const verifyPaystackSignature = (
  rawBody: Buffer | string,
  signature: string | undefined,
  secret: string
): boolean => {
  if (!signature || !secret) return false;

  const expectedHash = crypto
    .createHmac('sha512', secret)
    .update(typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8'))
    .digest('hex');

  const providedSignature = String(signature).trim();

  if (expectedHash.length !== providedSignature.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(expectedHash, 'hex'),
    Buffer.from(providedSignature, 'hex')
  );
};

const PAYSTACK_BASE_URL = 'https://api.paystack.co';

const getPaystackSecret = (): string => {
  const secret = process.env.PAYSTACK_SECRET_KEY || '';
  if (!secret) {
    throw new Error('PAYSTACK_SECRET_KEY is missing from environment variables');
  }

  return secret;
};

export const paystackClient = axios.create({
  baseURL: PAYSTACK_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

paystackClient.interceptors.request.use((config) => {
  config.headers.Authorization = `Bearer ${getPaystackSecret()}`;
  return config;
});

export interface InitializeDepositArgs {
  userId: string;
  amountInGhs: number;
  email: string;
  phoneNumber: string;
  provider: string;
  reference: string;
}

export const initializeDepositTransaction = async ({
  userId,
  amountInGhs,
  email,
  phoneNumber,
  provider,
  reference,
}: InitializeDepositArgs) => {
  const normalizedPhone = normalizeGhanaPhone(phoneNumber);
  const payload = {
    email,
    amount: toMinorUnits(amountInGhs),
    currency: 'GHS',
    reference,
    channels: ['mobile_money'],
    metadata: {
      type: 'WALLET_DEPOSIT',
      userId,
      provider,
      phoneNumber: normalizedPhone,
    },
    mobile_money: {
      phone: normalizedPhone,
      provider,
    },
  };

  const response = await paystackClient.post('/transaction/initialize', payload);

  return {
    authorizationUrl: response.data?.data?.authorization_url || '',
    accessCode: response.data?.data?.access_code || '',
    reference: response.data?.data?.reference || reference,
  };
};

export const createTransferRecipient = async ({
  name,
  accountNumber,
  bankCode,
}: {
  name: string;
  accountNumber: string;
  bankCode: string;
}) => {
  const response = await paystackClient.post('/transferrecipient', {
    type: 'mobile_money',
    name,
    account_number: accountNumber,
    bank_code: bankCode,
    currency: 'GHS',
  });

  return response.data?.data;
};

export const initiateTransfer = async ({
  amountInGhs,
  recipientCode,
  reason,
}: {
  amountInGhs: number;
  recipientCode: string;
  reason: string;
}) => {
  const response = await paystackClient.post('/transfer', {
    source: 'balance',
    amount: toMinorUnits(amountInGhs),
    recipient: recipientCode,
    reason,
  });

  return response.data?.data;
};

export const getPaystackWebhookSecret = (): string =>
  process.env.PAYSTACK_WEBHOOK_SECRET || '';

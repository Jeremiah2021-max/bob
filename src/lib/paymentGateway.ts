/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PushPaymentResult {
  success: boolean;
  transactionId?: string;
  reference?: string;
  message?: string;
  provider: string;
  paystackStatus?: string;
}

export interface IPaymentGateway {
  initiatePushPayment(params: {
    bookingId: string;
    amount: number;
    phoneNumber: string;
    network: string;
    customerName: string;
    customerEmail: string;
    callbackUrl: string;
  }): Promise<PushPaymentResult>;
  submitOTP?(reference: string, otp: string): Promise<{ success: boolean; message: string; paystackStatus?: string }>;
  submitPIN?(reference: string, pin: string): Promise<{ success: boolean; message: string; paystackStatus?: string }>;
}

export class PaystackPaymentGateway implements IPaymentGateway {
  private secretKey: string;

  constructor() {
    // Use process.env for server-side Node.js — import.meta.env is Vite-only (frontend build)
    // Support both PAYSTACK_SECRET_KEY and VITE_PAYSTACK_SECRET_KEY for flexibility
    this.secretKey =
      (typeof process !== 'undefined' && process.env?.PAYSTACK_SECRET_KEY) ||
      (typeof process !== 'undefined' && process.env?.VITE_PAYSTACK_SECRET_KEY) ||
      '';
  }

  async initiatePushPayment(params: {
    bookingId: string;
    amount: number;
    phoneNumber: string;
    network: string;
    customerName: string;
    customerEmail: string;
    callbackUrl: string;
  }): Promise<PushPaymentResult> {
    if (!this.secretKey) {
      throw new Error(
        'PAYSTACK_SECRET_KEY is not configured. Add it to your .env file as PAYSTACK_SECRET_KEY=sk_live_...'
      );
    }

    // Normalize phone number to standard 10-digit Ghanaian mobile format (e.g. 0541234567)
    // Paystack accepts 0XXXXXXXXX format for Ghanaian mobile money channels.
    let formattedPhone = params.phoneNumber.trim().replace(/\D/g, '');
    if (formattedPhone.startsWith('233')) {
      formattedPhone = '0' + formattedPhone.slice(3);
    } else if (!formattedPhone.startsWith('0') && formattedPhone.length === 9) {
      formattedPhone = '0' + formattedPhone;
    }

    // Map network slugs to Paystack mobile_money provider codes
    // MTN Ghana -> 'mtn', Telecel (formerly Vodafone) -> 'vod', AirtelTigo -> 'atl'
    const networkMap: Record<string, string> = {
      mtn: 'mtn',
      telecel: 'vod',
      vodafone: 'vod',
      vod: 'vod',
      tigo: 'atl',
      airteltigo: 'atl',
      atl: 'atl',
    };
    const provider = networkMap[params.network.toLowerCase()] || 'mtn';

    try {
      const endpoint = 'https://api.paystack.co/charge';

      // Paystack expects amount in subunits (Pesewas for GHS: ₵1 = 100 pesewas)
      const amountInSubunits = Math.round(params.amount * 100);

      const payload = {
        email: params.customerEmail || 'noreply@bob-campus.app',
        amount: amountInSubunits,
        currency: 'GHS',
        reference: params.bookingId,
        mobile_money: {
          phone: formattedPhone,
          provider: provider,
        },
      };

      console.log(
        `[Paystack Gateway] Initiating charge: provider=${provider}, phone=${formattedPhone}, amount=₵${params.amount} (${amountInSubunits} pesewas), ref=${params.bookingId}`
      );

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.secretKey}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[Paystack Gateway] API Error (HTTP ${response.status}): ${errorText}`);
        return {
          success: false,
          message: `Paystack error ${response.status}: ${errorText || 'Bad Request'}`,
          provider: 'Paystack',
        };
      }

      const resJson = (await response.json()) as any;
      console.log(`[Paystack Gateway] API Response status="${resJson.status}" data.status="${resJson.data?.status}"`);

      if (resJson.status === true) {
        const paystackStatus = resJson.data?.status || 'pending';
        // Paystack returns 'send_otp', 'send_pin', 'pending', 'success' etc.
        return {
          success: true,
          transactionId: resJson.data?.id?.toString() || `paystack_${Date.now()}`,
          reference: resJson.data?.reference || params.bookingId,
          message: resJson.data?.display_text || resJson.message || 'STK push sent. Check your phone.',
          provider: 'Paystack',
          paystackStatus,
        };
      } else {
        return {
          success: false,
          message: resJson.message || 'Paystack rejected the charge request.',
          provider: 'Paystack',
          paystackStatus: 'failed',
        };
      }
    } catch (error: any) {
      console.error('[Paystack Gateway] Network/fetch exception:', error);
      return {
        success: false,
        message: error.message || 'A connection error occurred reaching Paystack.',
        provider: 'Paystack',
      };
    }
  }

  async submitOTP(
    reference: string,
    otp: string
  ): Promise<{ success: boolean; message: string; paystackStatus?: string }> {
    if (!this.secretKey) throw new Error('PAYSTACK_SECRET_KEY is not configured.');

    try {
      const response = await fetch('https://api.paystack.co/charge/submit_otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.secretKey}`,
        },
        body: JSON.stringify({ reference, otp }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { success: false, message: `OTP submit error ${response.status}: ${errorText}` };
      }

      const resJson = (await response.json()) as any;
      return {
        success: resJson.status === true,
        message: resJson.data?.display_text || resJson.message || 'OTP submitted.',
        paystackStatus: resJson.data?.status,
      };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  }

  async submitPIN(
    reference: string,
    pin: string
  ): Promise<{ success: boolean; message: string; paystackStatus?: string }> {
    if (!this.secretKey) throw new Error('PAYSTACK_SECRET_KEY is not configured.');

    try {
      const response = await fetch('https://api.paystack.co/charge/submit_pin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.secretKey}`,
        },
        body: JSON.stringify({ reference, pin }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { success: false, message: `PIN submit error ${response.status}: ${errorText}` };
      }

      const resJson = (await response.json()) as any;
      return {
        success: resJson.status === true,
        message: resJson.data?.display_text || resJson.message || 'PIN submitted.',
        paystackStatus: resJson.data?.status,
      };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  }

  /**
   * Verify a transaction by reference via Paystack's verify endpoint.
   * Use this as a polling fallback when webhooks cannot reach localhost.
   */
  async verifyTransaction(reference: string): Promise<{
    success: boolean;
    status: string;
    amount: number;
    message: string;
  }> {
    if (!this.secretKey) throw new Error('PAYSTACK_SECRET_KEY is not configured.');

    try {
      const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
        },
      });

      const resJson = (await response.json()) as any;
      console.log(`[Paystack Gateway] Verify reference=${reference} status=${resJson.data?.status}`);

      if (resJson.status === true && resJson.data) {
        return {
          success: true,
          status: resJson.data.status || 'pending', // 'success', 'failed', 'abandoned', etc.
          amount: Math.round((resJson.data.amount || 0) / 100), // convert pesewas → cedis
          message: resJson.data.gateway_response || resJson.message || '',
        };
      }

      return { success: false, status: 'failed', amount: 0, message: resJson.message || 'Verification failed.' };
    } catch (error: any) {
      return { success: false, status: 'error', amount: 0, message: error.message };
    }
  }
}

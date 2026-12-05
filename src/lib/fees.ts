/**
 * fees.ts — Platform fee constants and payout helpers.
 *
 * All escrow-release paths (user-driven confirmation AND admin Push Payout)
 * MUST import from here so the platform fee rate is a single source of truth.
 */

/** Fraction of the total escrow amount retained by the platform on completion. */
export const PLATFORM_FEE_RATE = 0.05;

export interface PayoutBreakdown {
  /** Gross amount held in escrow (what the client paid). */
  totalAmount: number;
  /** The platform's cut (PLATFORM_FEE_RATE × totalAmount). */
  platformFee: number;
  /** Net amount credited to the worker (totalAmount − platformFee). */
  workerPayout: number;
}

/**
 * calcPayout — Compute the worker payout and platform fee for a given escrow total.
 *
 * @param totalAmount  The full escrow amount in GHS (e.g. booking.amount or task.budget).
 * @returns A { totalAmount, platformFee, workerPayout } breakdown, all rounded to 2 d.p.
 *
 * @example
 *   const { platformFee, workerPayout } = calcPayout(100);
 *   // platformFee  = 5.00
 *   // workerPayout = 95.00
 */
export function calcPayout(totalAmount: number): PayoutBreakdown {
  const fee = Number((totalAmount * PLATFORM_FEE_RATE).toFixed(2));
  const payout = Number((totalAmount - fee).toFixed(2));
  return {
    totalAmount: Number(totalAmount.toFixed(2)),
    platformFee: fee,
    workerPayout: payout,
  };
}

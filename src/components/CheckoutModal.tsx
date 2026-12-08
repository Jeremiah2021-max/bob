import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, CheckCircle, Star, Coins, AlertCircle } from 'lucide-react';
import { Listing, User, Booking } from '../types';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedListing: Listing | null;
  onConfirmBooking: (listing: Listing, totalPaid: number, paymentMethod: string) => void;
  bookings: Booking[];
  user: User;
}

export default function CheckoutModal({
  isOpen,
  onClose,
  selectedListing,
  onConfirmBooking,
  user,
  bookings,
}: CheckoutModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setIsProcessing(false);
      setErrorMsg('');
    }
  }, [isOpen]);

  if (!isOpen || !selectedListing) return null;

  const price        = Number(selectedListing.price);
  const clientFee   = Math.round(price * 0.05 * 100) / 100;
  const totalTokens = Math.round((price + clientFee) * 100) / 100;
  const hasBalance  = user.walletBalance >= totalTokens;

  const handleConfirm = async () => {
    if (!hasBalance) {
      setErrorMsg(`Insufficient tokens. You need ${totalTokens.toFixed(2)} tokens but have ${user.walletBalance.toFixed(2)}. Buy more tokens in your profile.`);
      return;
    }
    setIsProcessing(true);
    setErrorMsg('');
    // Tokens are deducted server-side when the booking is created
    onConfirmBooking(selectedListing, totalTokens, 'tokens');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex justify-center items-center p-4">
      <div className="w-full max-w-md bg-brand-bg rounded-3xl overflow-hidden shadow-2xl border border-outline-variant/30 animate-scale-in">

        {/* Header */}
        <header className="bg-white px-6 h-16 border-b border-outline-variant/20 flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-on-surface">Review & Confirm</h3>
          <button onClick={onClose} disabled={isProcessing} className="p-2 text-brand-secondary hover:text-brand-error hover:bg-rose-50 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </header>

        <main className="p-5 flex flex-col gap-5">

          {/* Service summary */}
          <div className="bg-white border border-outline-variant/30 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
            <div className="w-14 h-14 rounded-xl overflow-hidden bg-surface-container shrink-0 border border-outline-variant/20">
              <img src={selectedListing.providerAvatar} className="w-full h-full object-cover" alt={selectedListing.providerName} />
            </div>
            <div>
              <span className="text-[9px] uppercase font-bold tracking-widest text-primary block">{selectedListing.category}</span>
              <h4 className="font-bold text-sm text-on-surface leading-tight mt-0.5">{selectedListing.title}</h4>
              <p className="text-xs text-brand-secondary mt-1 flex items-center gap-1">
                by <span className="font-semibold">{selectedListing.providerName}</span>
                &nbsp;•&nbsp;
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 inline" />
                {selectedListing.providerRating}
              </p>
            </div>
          </div>

          {/* Token breakdown */}
          <div className="bg-white border border-outline-variant/30 rounded-2xl p-4 flex flex-col gap-3 text-xs text-brand-secondary">
            <div className="flex justify-between">
              <span>Service price</span>
              <span className="font-mono font-bold text-on-surface">{price.toFixed(2)} tokens</span>
            </div>
            <div className="flex justify-between">
              <span>Platform fee (5%)</span>
              <span className="font-mono font-bold text-on-surface">+{clientFee.toFixed(2)} tokens</span>
            </div>
            <div className="h-px bg-outline-variant/20" />
            <div className="flex justify-between items-baseline">
              <span className="font-bold text-sm text-on-surface">Total deducted</span>
              <span className="font-mono font-bold text-lg text-primary">{totalTokens.toFixed(2)} tokens</span>
            </div>
            <div className="flex justify-between items-center pt-1 border-t border-outline-variant/10">
              <span>Your balance</span>
              <span className={`font-mono font-bold ${hasBalance ? 'text-brand-success' : 'text-brand-error'}`}>
                {user.walletBalance.toFixed(2)} tokens
              </span>
            </div>
          </div>

          {/* Contact sharing notice */}
          <div className="bg-primary/5 border border-primary/10 rounded-2xl p-3 flex gap-3">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p className="text-[11px] text-brand-secondary leading-normal">
              Your contact will be securely shared with <strong>{selectedListing.providerName}</strong> after confirmation to coordinate the service.
            </p>
          </div>

          {!hasBalance && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex gap-2 text-xs text-amber-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>Not enough tokens. Go to <strong>Profile → Buy Tokens</strong> to top up your wallet first.</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-brand-error/20 rounded-xl text-xs text-brand-error">
              {errorMsg}
            </div>
          )}

          <button
            onClick={handleConfirm}
            disabled={isProcessing || !hasBalance}
            className="w-full py-4 bg-primary hover:bg-primary-dark text-white rounded-2xl font-bold text-sm shadow-lg shadow-primary/10 transition-all flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                Confirming...
              </span>
            ) : (
              <>
                <Coins className="w-4 h-4" />
                <span>Confirm & Use {totalTokens.toFixed(2)} Tokens</span>
              </>
            )}
          </button>

          <p className="text-[10px] text-brand-secondary text-center">
            Tokens are held in escrow and released to the worker after job completion.
          </p>
        </main>
      </div>
    </div>
  );
}

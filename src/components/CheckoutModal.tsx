/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, ArrowRight, ShieldCheck, AlertCircle, CheckCircle, Info, Smartphone, Loader2, CreditCard, Banknote, Star } from 'lucide-react';
import { Listing, User, Booking } from '../types';


const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3000';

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
  bookings,
  user,
}: CheckoutModalProps) {
  const [allowContactShare, setAllowContactShare] = useState(true);
  const [selectedPayOption, setSelectedPayOption] = useState<'mtn' | 'telecel'>('mtn');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Payment Tracking states
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [paymentState, setPaymentState] = useState<'Idle' | 'Waiting' | 'Approved' | 'Failed' | 'OTPRequired' | 'PINRequired'>('Idle');
  const [otpValue, setOtpValue] = useState('');
  const [pinValue, setPinValue] = useState('');
  const [paystackReference, setPaystackReference] = useState('');
  const [isSubmittingAuthStep, setIsSubmittingAuthStep] = useState(false);
  const [authErrorMessage, setAuthErrorMessage] = useState('');

  // Clear states when closed or opened
  useEffect(() => {
    if (isOpen) {
      setPhoneNumber('');
      setPhoneError('');
      setIsProcessing(false);
      setErrorMsg('');
      setActiveBookingId(null);
      setPaymentState('Idle');
      setOtpValue('');
      setPinValue('');
      setPaystackReference('');
      setIsSubmittingAuthStep(false);
      setAuthErrorMessage('');
    }
  }, [isOpen]);

  // Real-time Firestore Booking tracking
  useEffect(() => {
    if (!activeBookingId || paymentState !== 'Waiting') return;

    // Find the current booking in real-time synced bookings state
    const currentBooking = bookings.find(b => b.id === activeBookingId);
    if (currentBooking) {
      console.log(`[Checkout] Synchronized payment state updated: ${currentBooking.paymentStatus}`);
      
      if (currentBooking.paymentStatus === 'Paid') {
        setPaymentState('Approved');
        
        // Wait 2 seconds for the gorgeous success animation to show, then finalize the booking
        const timer = setTimeout(() => {
          setIsProcessing(false);
          setActiveBookingId(null);
          setPaymentState('Idle');
          onConfirmBooking(
            selectedListing!,
            currentBooking.amount,
            selectedPayOption === 'mtn' ? 'MTN Mobile Money' : 'Telecel Cash'
          );
        }, 2200);
        return () => clearTimeout(timer);

      } else if (currentBooking.paymentStatus === 'Failed') {
        setPaymentState('Failed');
        setIsProcessing(false);
      }
    }
  }, [bookings, activeBookingId, paymentState, selectedListing, selectedPayOption, onConfirmBooking]);

  // Auto-detect network prefix for Ghanaian carriers
  useEffect(() => {
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    if (cleanPhone.length >= 3) {
      const prefix3 = cleanPhone.slice(0, 3);
      // Ghana MTN prefixes: 024, 054, 055, 059, 053, 025, 233
      if (['024', '054', '055', '059', '053', '025'].includes(prefix3)) {
        setSelectedPayOption('mtn');
      } 
      // Telecel (Vodafone) prefixes: 020, 050
      else if (['020', '050'].includes(prefix3)) {
        setSelectedPayOption('telecel');
      }
    }
  }, [phoneNumber]);

  if (!isOpen || !selectedListing) return null;

  const serviceFee = selectedListing.price;
  const clientFee = Math.round(serviceFee * 0.05 * 100) / 100; // 5% client fee
  const workerFee = Math.round(serviceFee * 0.05 * 100) / 100; // 5% worker fee
  const totalAmount = Math.round((serviceFee + clientFee) * 100) / 100;

  const handlePay = async () => {
    // Validate phone number
    const phoneClean = phoneNumber.trim().replace(/\D/g, '');
    if (!phoneClean) {
      setPhoneError('Mobile Money phone number is required.');
      return;
    }
    // Ghanaian phone validation (starts with 0 or 233, 9 to 12 digits total)
    if (!/^(0|233)?[235][0-9]{8}$/.test(phoneClean)) {
      setPhoneError('Please enter a valid Ghanaian phone number (e.g., 054XXXXXXX).');
      return;
    }

    setPhoneError('');
    setIsProcessing(true);
    setErrorMsg('');

      try {
        console.log('[Checkout] Dispatching Mobile Money Push request to server...');
        const response = await fetch(`${API_BASE}/api/bookings/initiate`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            listingId: selectedListing.id,
            amount: totalAmount,
            phoneNumber: phoneClean,
            network: selectedPayOption,
            clientId: user.id || 'usr_anonymous',
            clientName: user.name || 'Anonymous Client',
            customerEmail: user.email || 'jerryjkm123@gmail.com',
          }),
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || errData.message || 'Payment initiation failed.');
        }

        const data = await response.json();
        console.log('[Checkout] STK push initiated:', data);

        if (data.success && data.booking) {
          setActiveBookingId(data.booking.id);
          setPaystackReference(data.booking.referenceNumber || data.booking.id);
          
          if (data.paystackStatus === 'send_otp') {
            setPaymentState('OTPRequired');
          } else if (data.paystackStatus === 'send_pin') {
            setPaymentState('PINRequired');
          } else {
            setPaymentState('Waiting');
          }
        } else {
          throw new Error(data.message || 'Failed to trigger Mobile Money push notification.');
        }

      } catch (err: any) {
        console.error('[Checkout] Payment initialization error:', err);
        setErrorMsg(err.message || 'Unable to connect to payment server. Please verify keys or try again.');
        setIsProcessing(false);
      }
  };

  const handleSubmitOTP = async () => {
    if (!otpValue.trim()) {
      setAuthErrorMessage('Please enter the verification code (OTP).');
      return;
    }

    setIsSubmittingAuthStep(true);
    setAuthErrorMessage('');

    try {
      console.log(`[Checkout] Submitting OTP for booking: ${activeBookingId}, reference: ${paystackReference}`);
      const response = await fetch(`${API_BASE}/api/bookings/submit-otp`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: activeBookingId,
          otp: otpValue.trim(),
          reference: paystackReference,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'OTP verification failed.');
      }

      console.log('[Checkout] OTP submitted successfully:', data);

      if (data.paystackStatus === 'send_pin') {
        setPaymentState('PINRequired');
        setAuthErrorMessage('');
        setPinValue('');
      } else if (data.paystackStatus === 'success' || data.paystackStatus === 'pending' || data.paystackStatus === 'Waiting' || !data.paystackStatus) {
        setPaymentState('Waiting');
      } else {
        setPaymentState('Waiting');
      }
    } catch (err: any) {
      console.error('[Checkout] Error submitting OTP:', err);
      setAuthErrorMessage(err.message || 'Verification failed. Please check the code and try again.');
    } finally {
      setIsSubmittingAuthStep(false);
    }
  };

  const handleSubmitPIN = async () => {
    if (!pinValue.trim()) {
      setAuthErrorMessage('Please enter your Mobile Money PIN.');
      return;
    }

    setIsSubmittingAuthStep(true);
    setAuthErrorMessage('');

    try {
      console.log(`[Checkout] Submitting PIN for booking: ${activeBookingId}, reference: ${paystackReference}`);
      const response = await fetch(`${API_BASE}/api/bookings/submit-pin`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: activeBookingId,
          pin: pinValue.trim(),
          reference: paystackReference,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'PIN verification failed.');
      }

      console.log('[Checkout] PIN submitted successfully:', data);

      if (data.paystackStatus === 'send_otp') {
        setPaymentState('OTPRequired');
        setAuthErrorMessage('');
        setOtpValue('');
      } else if (data.paystackStatus === 'success' || data.paystackStatus === 'pending' || data.paystackStatus === 'Waiting' || !data.paystackStatus) {
        setPaymentState('Waiting');
      } else {
        setPaymentState('Waiting');
      }
    } catch (err: any) {
      console.error('[Checkout] Error submitting PIN:', err);
      setAuthErrorMessage(err.message || 'Verification failed. Please check the PIN and try again.');
    } finally {
      setIsSubmittingAuthStep(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex justify-center items-center p-4">
      <div className="w-full max-w-md bg-brand-bg rounded-3xl overflow-hidden shadow-2xl border border-outline-variant/30 animate-scale-in relative">
        
        {/* Modal Header */}
        <header className="bg-white px-6 h-16 border-b border-outline-variant/20 flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-on-surface">Checkout</h3>
          <button
            onClick={onClose}
            disabled={isProcessing && paymentState === 'Waiting'}
            className="p-2 text-brand-secondary hover:text-brand-error hover:bg-rose-50 rounded-full transition-colors disabled:opacity-30"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Modal Contents */}
        <main className="p-5 flex flex-col gap-5 overflow-y-auto max-h-[calc(100vh-180px)] custom-scrollbar">
          
          {/* Section 1: Gig/Service Summary Card */}
          <div className="bg-white border border-outline-variant/30 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-surface-container shrink-0 border border-outline-variant/20">
              <img
                src={selectedListing.providerAvatar}
                className="w-full h-full object-cover"
                alt={selectedListing.providerName}
              />
            </div>
            <div>
              <span className="text-[9px] uppercase font-bold tracking-widest text-primary block">
                {selectedListing.category}
              </span>
              <h4 className="font-bold text-sm text-on-surface leading-tight mt-0.5">
                {selectedListing.title}
              </h4>
              <p className="text-xs text-brand-secondary mt-1 flex items-center gap-1">
                by <span className="font-semibold">{selectedListing.providerName}</span> • <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 inline" /> {selectedListing.providerRating}
              </p>
            </div>
          </div>

          {/* Section 2: Contact Privacy Permission Control */}
          <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex gap-3">
              <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div>
                <h5 className="font-bold text-xs text-primary">Contact Sharing Privacy</h5>
                <p className="text-[11px] text-brand-secondary mt-1 leading-normal">
                  To protect your privacy, contact details are hidden by default. Finalizing will securely share your WhatsApp number with {selectedListing.providerName} to coordinate delivery.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between bg-white border border-outline-variant/20 p-2.5 rounded-xl mt-1">
              <span className="text-[11px] font-bold text-on-surface">Allow contact sharing</span>
              <button
                type="button"
                onClick={() => setAllowContactShare(!allowContactShare)}
                className={`w-11 h-6 rounded-full relative transition-colors ${
                  allowContactShare ? 'bg-primary' : 'bg-outline-variant'
                }`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                  allowContactShare ? 'right-1' : 'left-1'
                }`} />
              </button>
            </div>
          </div>

          {/* Section 3: Payment Method Selection list (Ghana local MoMo options) */}
          <div className="flex flex-col gap-2.5">
            <h5 className="text-xs font-bold text-brand-secondary ml-1">Payment Method</h5>
            <div className="flex flex-col gap-2">
              
              {/* MTN Mobile Money Option */}
              <label className={`flex items-center justify-between p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                selectedPayOption === 'mtn' ? 'border-primary bg-primary/5' : 'border-outline-variant/30 bg-white hover:bg-brand-bg'
              }`}>
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payOption"
                    checked={selectedPayOption === 'mtn'}
                    onChange={() => setSelectedPayOption('mtn')}
                    className="hidden"
                  />
                  <div className="w-9 h-9 bg-[#FFCC00] rounded-lg flex items-center justify-center font-bold text-xs text-black shrink-0 p-1 select-none">
                    MTN
                  </div>
                  <div>
                    <h6 className="font-bold text-xs text-on-surface">MTN Mobile Money (MoMo)</h6>
                    <span className="text-[10px] text-brand-secondary">Ghana's primary STK Push network</span>
                  </div>
                </div>
                {selectedPayOption === 'mtn' && (
                  <CheckCircle className="w-5 h-5 text-primary fill-primary text-white" />
                )}
              </label>

              {/* Telecel Cash Option */}
              <label className={`flex items-center justify-between p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                selectedPayOption === 'telecel' ? 'border-primary bg-primary/5' : 'border-outline-variant/30 bg-white hover:bg-brand-bg'
              }`}>
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payOption"
                    checked={selectedPayOption === 'telecel'}
                    onChange={() => setSelectedPayOption('telecel')}
                    className="hidden"
                  />
                  <div className="w-9 h-9 bg-[#E60000] text-white rounded-lg flex items-center justify-center font-bold text-[10px] shrink-0 p-1 uppercase leading-none select-none">
                    Tele
                  </div>
                  <div>
                    <h6 className="font-bold text-xs text-on-surface">Telecel Cash</h6>
                    <span className="text-[10px] text-brand-secondary">Instant wallet notification</span>
                  </div>
                </div>
                {selectedPayOption === 'telecel' && (
                  <CheckCircle className="w-5 h-5 text-primary fill-primary text-white" />
                )}
              </label>

            </div>
          </div>

          {/* Section 3.5: Phone Number Input for Mobile Money */}
          <div className="flex flex-col gap-1.5 bg-white border border-outline-variant/30 rounded-2xl p-4 shadow-sm animate-fade-in">
            <label className="text-xs font-bold text-on-surface flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-primary" />
              <span>Mobile Money Phone Number</span>
            </label>
            <div className="relative mt-1">
              <span className="absolute left-3.5 top-3 text-xs font-bold text-brand-secondary font-mono">
                GH
              </span>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  if (phoneError) setPhoneError('');
                }}
                className="w-full pl-11 pr-4 py-2.5 bg-brand-bg border border-outline-variant rounded-xl text-xs font-mono font-bold focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                placeholder="e.g. 0541234567"
                disabled={isProcessing}
              />
            </div>
            {phoneError ? (
              <p className="text-[11px] text-brand-error font-medium flex items-center gap-1 mt-0.5">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span>{phoneError}</span>
              </p>
            ) : (
              <p className="text-[10px] text-brand-secondary leading-normal">
                Type your network number. It automatically pairs matching channels.
              </p>
            )}
          </div>

          {/* Section 4: Breakdown math panel */}
          <div className="p-4 bg-white/70 border border-outline-variant/30 rounded-2xl flex flex-col gap-2.5 text-xs text-brand-secondary mt-1">
            <div className="flex justify-between items-center">
              <span>Service Gig Price</span>
              <span className="font-mono font-bold text-on-surface">₵{serviceFee.toFixed(2)}</span>
            </div>

            <>
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1.5 text-green-600 font-medium">
                  <span>Momo Escrow Security (Client 5%)</span>
                </span>
                <span className="font-mono font-bold text-green-600">+₵{clientFee.toFixed(2)}</span>
              </div>
              
              <div className="flex justify-between items-center text-[10px] text-gray-400 border-t border-dashed border-outline-variant/20 pt-1">
                <span>Worker Escrow Fee (Deducted from payout - 5%)</span>
                <span className="font-mono font-bold">-₵{workerFee.toFixed(2)}</span>
              </div>
            </>

            <div className="h-px bg-outline-variant/20 my-1" />
            
            <div className="flex justify-between items-baseline">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-secondary">
                  Total Amount Authorized
                </span>
                <p className="font-display font-bold text-2xl text-on-surface leading-tight">₵{totalAmount.toFixed(2)}</p>
              </div>
              <span className="text-[10px] text-brand-success bg-brand-success/15 px-2 py-1 rounded-md font-bold uppercase tracking-wider">
                Price Locked
              </span>
            </div>

            <p className="text-[9px] text-brand-secondary leading-normal mt-1 border-t border-outline-variant/10 pt-2 font-mono uppercase flex items-center gap-1">
              <Info className="w-3.5 h-3.5 shrink-0 text-brand-secondary" /> Split commissions (10% total) are routed securely to escrow clearance.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 bg-rose-50 border border-brand-error/20 rounded-xl flex gap-2.5 text-xs text-brand-error leading-normal">
              <AlertCircle className="w-4.5 h-4.5 text-brand-error shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Checkout final actions */}
          <button
            onClick={handlePay}
            disabled={isProcessing}
            className="w-full py-4 bg-primary hover:bg-primary-dark text-white rounded-2xl font-bold text-sm shadow-lg shadow-primary/10 transition-all flex items-center justify-center gap-1.5 mt-2 active:scale-[0.98] disabled:opacity-85 disabled:pointer-events-none cursor-pointer"
          >
            {isProcessing && paymentState === 'Idle' ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </span>
            ) : (
              <>
                <span>Pay Now (MoMo STK Push)</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

        </main>

        {/* ------------------ GORGEOUS GHANA MOBILE MONEY STK PUSH OVERLAY ------------------ */}
        {paymentState !== 'Idle' && (
          <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-center items-center p-6 text-center text-white animate-fade-in">
            
            {/* OTP VERIFICATION SCREEN */}
            {paymentState === 'OTPRequired' && (
              <div className="flex flex-col items-center gap-5 max-w-xs animate-scale-in">
                
                {/* OTP Lock icon with styling */}
                <div className="relative w-16 h-16 bg-[#FFCC00]/10 rounded-full flex items-center justify-center text-[#FFCC00]">
                  <Smartphone className="w-8 h-8 text-[#FFCC00] animate-pulse" />
                </div>

                <div className="flex flex-col gap-1.5">
                  <h4 className="font-display font-black text-lg tracking-tight text-[#FFCC00]">
                    Verification Required
                  </h4>
                  <p className="text-xs text-gray-300 leading-relaxed font-mono">
                    Paystack has sent a one-time verification code (OTP) to your mobile number <span className="text-white font-bold underline">{phoneNumber}</span>.
                  </p>
                </div>

                {/* OTP Input Form */}
                <div className="w-full flex flex-col gap-3">
                  <input
                    type="text"
                    maxLength={10}
                    value={otpValue}
                    onChange={(e) => setOtpValue(e.target.value)}
                    placeholder="Enter OTP Code"
                    className="w-full text-center tracking-widest font-mono font-bold text-lg bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
                    disabled={isSubmittingAuthStep}
                  />

                  {authErrorMessage && (
                    <p className="text-xs text-rose-400 font-medium font-mono">
                      {authErrorMessage}
                    </p>
                  )}

                  <button
                    onClick={handleSubmitOTP}
                    disabled={isSubmittingAuthStep}
                    className="w-full py-3 bg-[#FFCC00] hover:bg-[#E6B800] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSubmittingAuthStep ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying...</span>
                      </>
                    ) : (
                      <span>Verify and Continue</span>
                    )}
                  </button>
                </div>

                <button
                  onClick={() => {
                    setPaymentState('Idle');
                    setIsProcessing(false);
                    setActiveBookingId(null);
                  }}
                  className="mt-2 text-xs font-bold text-gray-400 hover:text-white border-b border-gray-600 hover:border-white transition-all cursor-pointer"
                  disabled={isSubmittingAuthStep}
                >
                  Cancel and Go Back
                </button>
              </div>
            )}

            {/* PIN VERIFICATION SCREEN */}
            {paymentState === 'PINRequired' && (
              <div className="flex flex-col items-center gap-5 max-w-xs animate-scale-in">
                
                {/* PIN Lock icon with styling */}
                <div className="relative w-16 h-16 bg-primary/15 rounded-full flex items-center justify-center text-primary">
                  <Smartphone className="w-8 h-8 text-primary animate-pulse" />
                </div>

                <div className="flex flex-col gap-1.5">
                  <h4 className="font-display font-black text-lg tracking-tight text-primary">
                    Enter wallet PIN
                  </h4>
                  <p className="text-xs text-gray-300 leading-relaxed font-mono">
                    Please provide your 4-digit Mobile Money wallet PIN to complete authorization for this charge.
                  </p>
                </div>

                {/* PIN Input Form */}
                <div className="w-full flex flex-col gap-3">
                  <input
                    type="password"
                    maxLength={4}
                    value={pinValue}
                    onChange={(e) => setPinValue(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    className="w-full text-center tracking-widest font-mono font-bold text-2xl bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary"
                    disabled={isSubmittingAuthStep}
                  />

                  {authErrorMessage && (
                    <p className="text-xs text-rose-400 font-medium font-mono">
                      {authErrorMessage}
                    </p>
                  )}

                  <button
                    onClick={handleSubmitPIN}
                    disabled={isSubmittingAuthStep}
                    className="w-full py-3 bg-primary hover:bg-primary-dark text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSubmittingAuthStep ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Authorize Charge</span>
                    )}
                  </button>
                </div>

                <button
                  onClick={() => {
                    setPaymentState('Idle');
                    setIsProcessing(false);
                    setActiveBookingId(null);
                  }}
                  className="mt-2 text-xs font-bold text-gray-400 hover:text-white border-b border-gray-600 hover:border-white transition-all cursor-pointer"
                  disabled={isSubmittingAuthStep}
                >
                  Cancel and Go Back
                </button>
              </div>
            )}
            
            {/* WAITING FOR PIN CONFIRMATION */}
            {paymentState === 'Waiting' && (
              <div className="flex flex-col items-center gap-5 max-w-xs animate-scale-in">
                
                {/* Visual MoMo Device Mockup */}
                <div className="relative w-20 h-20 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-4 border-dashed border-primary animate-spin" style={{ animationDuration: '6s' }} />
                  <Smartphone className="w-10 h-10 text-[#FFCC00] animate-bounce" />
                </div>

                <div className="flex flex-col gap-2">
                  <h4 className="font-display font-black text-lg tracking-tight text-[#FFCC00] animate-pulse">
                    Waiting for payment confirmation...
                  </h4>
                  <p className="text-xs text-gray-300 font-medium font-mono leading-relaxed bg-white/5 border border-white/10 rounded-xl p-3">
                    Your phone <span className="text-white font-bold underline">{phoneNumber}</span> should receive an official MTN/Telecel Mobile Money payment prompt with the amount <span className="text-white font-bold">₵{totalAmount.toFixed(2)}</span> already populated.
                  </p>
                </div>

                <div className="flex flex-col gap-2 text-xs text-gray-400">
                  <p className="leading-relaxed">
                    Simply enter your Mobile Money PIN on your phone to authorize the transaction. <span className="text-primary font-bold">No need to dial *170# or manually navigate any menus!</span>
                  </p>
                  <p className="text-[11px] leading-relaxed italic text-primary bg-primary/10 border border-primary/20 px-3 py-2 rounded-lg mt-1">
                    Once you confirm with your PIN, this screen will automatically refresh. Do not close this browser tab.
                  </p>
                </div>

                {/* Sandbox / Simulation Helper Badge */}
                <div className="bg-[#1A1A1A] border border-dashed border-gray-700 rounded-xl p-3 text-[10px] text-gray-400 mt-2 flex flex-col gap-1 leading-normal">
                  <span className="text-[#FFCC00] font-bold uppercase tracking-wider flex items-center justify-center gap-1">
                    <Info className="w-3.5 h-3.5" />
                    <span>Sandbox Active</span>
                  </span>
                  <span>Since no live Paystack API keys are configured, our backend is in simulation. This booking will auto-approve in 5 seconds.</span>
                </div>

                <button
                  onClick={() => {
                    setPaymentState('Idle');
                    setIsProcessing(false);
                    setActiveBookingId(null);
                  }}
                  className="mt-2 text-xs font-bold text-gray-400 hover:text-white border-b border-gray-600 hover:border-white transition-all cursor-pointer"
                >
                  Cancel and Go Back
                </button>
              </div>
            )}

            {/* PAYMENT APPROVED CHECKMARK SCREEN */}
            {paymentState === 'Approved' && (
              <div className="flex flex-col items-center gap-5 max-w-xs animate-scale-in">
                <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg shadow-green-500/30 animate-pulse">
                  ✓
                </div>
                <div className="flex flex-col gap-1">
                  <h4 className="font-display font-black text-xl text-green-400">
                    Payment Succeeded
                  </h4>
                  <p className="text-xs text-gray-300 uppercase tracking-widest font-mono mt-1">
                    MOMO ESCROW LOCKED
                  </p>
                </div>
                <p className="text-xs text-gray-400 leading-normal">
                  Mobile Money transaction cleared! Generating artisan work task, setting up your coordination chat, and notifying provider <span className="text-white font-semibold">{selectedListing.providerName}</span>.
                </p>
                <div className="w-12 h-1 bg-green-500/20 rounded-full overflow-hidden mt-1">
                  <div className="h-full bg-green-500 w-full animate-progress-bar" />
                </div>
              </div>
            )}

            {/* PAYMENT FAILED SCREEN */}
            {paymentState === 'Failed' && (
              <div className="flex flex-col items-center gap-5 max-w-xs animate-scale-in">
                <div className="w-16 h-16 bg-brand-error rounded-full flex items-center justify-center text-white text-3xl font-bold">
                  ✕
                </div>
                <div className="flex flex-col gap-1">
                  <h4 className="font-display font-black text-lg text-brand-error">
                    Transaction Declined
                  </h4>
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest font-mono">
                    AUTHORIZATION FAILURE
                  </p>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Your payment authorization request was rejected. This happens when the PIN is incorrect, the wallet is short of funds, or the push prompt timed out.
                </p>
                <div className="flex flex-col gap-2 w-full mt-2">
                  <button
                    onClick={() => {
                      setPaymentState('Idle');
                      setIsProcessing(false);
                      setActiveBookingId(null);
                    }}
                    className="w-full py-2.5 bg-white text-black font-bold text-xs uppercase tracking-widest hover:bg-gray-200 transition-all rounded-xl cursor-pointer"
                  >
                    Try Again
                  </button>
                  <button
                    onClick={() => {
                      setPaymentState('Idle');
                      setIsProcessing(false);
                      setActiveBookingId(null);
                      onClose();
                    }}
                    className="text-xs text-gray-400 hover:text-white transition-colors py-1 cursor-pointer"
                  >
                    Cancel Booking
                  </button>
                </div>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}

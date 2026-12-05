/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  CreditCard, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Clock, CheckCircle, 
  XCircle, Loader2, Sparkles, Phone, Send, Search, Check, Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User, WalletTransaction } from '../types';

const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3000';

interface WalletScreenProps {
  currentUser: User;
}

export default function WalletScreen({ currentUser }: WalletScreenProps) {
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(true);

  // Modals / Actions states
  const [activeModal, setActiveModal] = useState<'none' | 'deposit' | 'withdraw' | 'transfer'>('none');
  const [amount, setAmount] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [network, setNetwork] = useState('mtn');
  const [recipientInput, setRecipientInput] = useState('');
  const [recipientSearchLoading, setRecipientSearchLoading] = useState(false);
  const [recipientFound, setRecipientFound] = useState<{ id: string; name: string; email: string } | null>(null);

  // Status message states
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [simulationStep, setSimulationStep] = useState<string>('');

  // Load transactions on mount and poll every 10 seconds
  useEffect(() => {
    if (!currentUser || !currentUser.id) return;

    const fetchTransactions = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/wallet/ledger?limit=50`, {
          credentials: 'include',
        });
        if (!response.ok) {
          console.error("Error fetching wallet transactions:", response.status);
          return;
        }
        const data = await response.json();
        const txs: WalletTransaction[] = (data.entries || []) as WalletTransaction[];
        // Sort by timestamp descending
        txs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setTransactions(txs);
      } catch (error) {
        console.error("Error fetching wallet transactions:", error);
      } finally {
        setLoadingTransactions(false);
      }
    };

    setLoadingTransactions(true);
    fetchTransactions();
    const intervalId = setInterval(fetchTransactions, 10000);

    return () => clearInterval(intervalId);
  }, [currentUser]);

  // Handle Search Recipient P2P — queries the dedicated search API (indexed, no full scan)
  const handleSearchRecipient = async () => {
    if (!recipientInput.trim()) return;
    setRecipientSearchLoading(true);
    setErrorMessage('');
    setRecipientFound(null);

    try {
    const response = await fetch(
        `${API_BASE}/api/wallet/search-recipient?q=${encodeURIComponent(recipientInput.trim())}&excludeId=${encodeURIComponent(currentUser.id)}`,
        { credentials: 'include' }
      );

      const data = await response.json();

      if (!response.ok || !data.found) {
        setErrorMessage(data.error || `No student matches "${recipientInput}". Please enter their exact name, email, or Student ID.`);
      } else {
        setRecipientFound({
          id: data.recipient.id,
          name: data.recipient.name,
          email: data.recipient.email || ''
        });
      }
    } catch (err) {
      console.error("Error searching recipient:", err);
      setErrorMessage("Error searching for recipient. Please try again.");
    } finally {
      setRecipientSearchLoading(false);
    }
  };

  // Submit deposit
  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (localStorage.getItem('bob_demo_account') === 'true') {
      localStorage.setItem('bob_force_auth_tab', 'signup');
      localStorage.removeItem('bob_user_email');
      localStorage.removeItem('bob_session_id');
      window.alert('Demo mode is read-only. Deposit and wallet actions require a registered account. Please create an account to continue.');
      window.location.reload();
      return;
    }

    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) {
      setErrorMessage("Please enter a valid deposit amount.");
      return;
    }
    if (!phoneNumber) {
      setErrorMessage("Please enter your mobile money number.");
      return;
    }

    setActionLoading(true);
    setErrorMessage('');
    setSuccessMessage('');
    setSimulationStep('1. Contacting mobile money provider...');

    try {
      const response = await fetch(`${API_BASE}/api/wallet/deposit`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          userName: currentUser.name,
          customerEmail: currentUser.email,
          amount: amt,
          phoneNumber: phoneNumber,
          network: network
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Deposit failed. Please try again.");
      }

      setSimulationStep(`2. STK Push sent successfully to ${phoneNumber}!`);
      
      // Simulate progress for beautiful user feedback
      setTimeout(() => {
        setSimulationStep('3. Awaiting secure PIN entry on your handset/phone screen...');
      }, 1500);

      setTimeout(() => {
        setSimulationStep('4. Registering pending deposit ledger with Admin queue...');
      }, 3500);

      setTimeout(() => {
        setActionLoading(false);
        setSuccessMessage(`₵${amt.toFixed(2)} deposit request received! Once authorized on your phone and verified by the admin, it will be credited to your wallet.`);
        setAmount('');
        setPhoneNumber('');
        setSimulationStep('');
        setActiveModal('none');
      }, 5200);

    } catch (err: any) {
      console.error("Deposit error:", err);
      setErrorMessage(err.message || "Failed to initiate mobile money deposit.");
      setActionLoading(false);
      setSimulationStep('');
    }
  };

  // Submit withdraw
  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();

    if (localStorage.getItem('bob_demo_account') === 'true') {
      localStorage.setItem('bob_force_auth_tab', 'signup');
      localStorage.removeItem('bob_user_email');
      localStorage.removeItem('bob_session_id');
      window.alert('Demo mode is read-only. Cash-out actions require a registered account. Please create an account to continue.');
      window.location.reload();
      return;
    }

    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) {
      setErrorMessage("Please enter a valid cash-out amount.");
      return;
    }
    if (amt > currentUser.walletBalance) {
      setErrorMessage(`Insufficient balance. You only have ₵${currentUser.walletBalance.toFixed(2)}.`);
      return;
    }
    if (!phoneNumber) {
      setErrorMessage("Please enter your cash-out MoMo number.");
      return;
    }

    setActionLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const response = await fetch(`${API_BASE}/api/wallet/withdraw`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          userName: currentUser.name,
          amount: amt,
          phoneNumber,
          network,
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Withdrawal failed.");
      }

      setSuccessMessage(`Cash-out request of ₵${amt.toFixed(2)} to ${phoneNumber} submitted! Awaiting admin approval.`);
      setAmount('');
      setPhoneNumber('');
      setActiveModal('none');
    } catch (err: any) {
      console.error("Withdraw error:", err);
      setErrorMessage(err.message || "Withdrawal request failed.");
    } finally {
      setActionLoading(false);
    }
  };

  // Submit transfer
  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();

    if (localStorage.getItem('bob_demo_account') === 'true') {
      localStorage.setItem('bob_force_auth_tab', 'signup');
      localStorage.removeItem('bob_user_email');
      localStorage.removeItem('bob_session_id');
      window.alert('Demo mode is read-only. P2P transfers require a registered account. Please create an account to continue.');
      window.location.reload();
      return;
    }

    const amt = parseFloat(amount);
    if (!recipientFound) {
      setErrorMessage("Please find and confirm a recipient first.");
      return;
    }
    if (isNaN(amt) || amt <= 0) {
      setErrorMessage("Please enter a valid transfer amount.");
      return;
    }
    if (amt > currentUser.walletBalance) {
      setErrorMessage(`Insufficient balance. You only have ₵${currentUser.walletBalance.toFixed(2)}.`);
      return;
    }

    setActionLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const response = await fetch(`${API_BASE}/api/wallet/transfer`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: currentUser.id,
          recipientEmailOrId: recipientFound.id,
          amount: amt,
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Transfer failed.");
      }

      const msg = data.autoApproved
        ? `✓ ₵${amt.toFixed(2)} sent to ${recipientFound.name} instantly!`
        : `Transfer of ₵${amt.toFixed(2)} to ${recipientFound.name} submitted — awaiting admin review.`;
      setSuccessMessage(msg);
      setAmount('');
      setRecipientInput('');
      setRecipientFound(null);
      setActiveModal('none');
    } catch (err: any) {
      console.error("Transfer error:", err);
      setErrorMessage(err.message || "Transfer failed.");
    } finally {
      setActionLoading(false);
    }
  };

  // Helper styles for transaction badges
  const getTxTypeBadge = (type: string) => {
    switch (type) {
      case 'deposit':
        return {
          bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
          label: 'Deposit',
          sign: '+'
        };
      case 'withdrawal':
        return {
          bg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20',
          label: 'Withdraw',
          sign: '-'
        };
      case 'transfer_send':
        return {
          bg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
          label: 'Sent Coins',
          sign: '-'
        };
      case 'transfer_receive':
        return {
          bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
          label: 'Received Coins',
          sign: '+'
        };
      case 'escrow_payment':
        return {
          bg: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20',
          label: 'Escrow Out',
          sign: '-'
        };
      case 'escrow_release':
        return {
          bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
          label: 'Job Payout',
          sign: '+'
        };
      default:
        return {
          bg: 'bg-gray-500/10 text-gray-600 border border-gray-500/20',
          label: 'Transaction',
          sign: ''
        };
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      {/* Wallet Balance Card Banner */}
      <section className="bg-gradient-to-br from-[#121826] via-[#1a2333] to-[#0e131d] rounded-2xl p-6 border border-slate-800 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#4285F4]/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-[#34A853]/10 rounded-full blur-2xl animate-pulse" />

        <div className="flex flex-col gap-1 items-center md:items-start text-center md:text-left">
          <div className="flex items-center gap-2 text-xs font-mono text-[#4285F4] uppercase tracking-widest">
            <Sparkles className="w-4 h-4 text-[#FBBC05] animate-pulse" />
            Secured Student Wallet
          </div>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight font-sans mt-2 text-white">
            ₵{(currentUser.walletBalance || 0).toFixed(2)}
          </h2>
          <p className="text-xs text-indigo-200/85 font-mono mt-1">
            Student ID: {currentUser.studentId || 'N/A'}
          </p>
        </div>

        {/* Quick Action Trigger Buttons */}
        <div className="grid grid-cols-3 gap-2.5 w-full md:w-auto">
          <button
            onClick={() => {
              setActiveModal('deposit');
              setErrorMessage('');
              setSuccessMessage('');
            }}
            className="flex flex-col items-center justify-center p-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 transition-all group shadow-sm shrink-0"
          >
            <ArrowDownLeft className="w-5 h-5 text-emerald-200 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-100 mt-2">Deposit</span>
          </button>

          <button
            onClick={() => {
              setActiveModal('withdraw');
              setErrorMessage('');
              setSuccessMessage('');
            }}
            className="flex flex-col items-center justify-center p-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 transition-all group shadow-sm shrink-0"
          >
            <ArrowUpRight className="w-5 h-5 text-rose-200 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-100 mt-2">Cash Out</span>
          </button>

          <button
            onClick={() => {
              setActiveModal('transfer');
              setErrorMessage('');
              setSuccessMessage('');
              setRecipientFound(null);
            }}
            className="flex flex-col items-center justify-center p-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 transition-all group shadow-sm shrink-0"
          >
            <ArrowLeftRight className="w-5 h-5 text-amber-200 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-100 mt-2">Send</span>
          </button>
        </div>
      </section>

      <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm text-sky-50 shadow-sm">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-200">Wallet guide</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sky-100/90">
          <li>Deposit first, then place a service request or accept a gig assignment.</li>
          <li>Funds are secured in escrow until the work is confirmed.</li>
          <li>If a client cancels, 95% is returned and 5% stays as the platform fee.</li>
          <li>After completion, the worker is paid 95% and the platform keeps 5%.</li>
          <li>Large transfers and cash-outs need admin approval before release.</li>
        </ul>
      </div>

      {/* Dynamic Action Modals / Expandable Forms */}
      <AnimatePresence mode="wait">
        {activeModal !== 'none' && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white rounded-2xl p-6 border border-outline-variant/40 shadow-xl flex flex-col gap-4 relative overflow-hidden"
          >
            <button
              onClick={() => setActiveModal('none')}
              className="absolute top-4 right-4 text-gray-400 hover:text-black font-mono text-xs font-bold"
            >
              [Close]
            </button>

            {/* DEPOSIT FORM */}
            {activeModal === 'deposit' && (
              <form onSubmit={handleDeposit} className="flex flex-col gap-4">
                <div className="flex items-center gap-2 border-b border-outline-variant/60 pb-3">
                  <ArrowDownLeft className="w-5 h-5 text-emerald-500" />
                  <h3 className="font-sans font-bold text-base text-gray-900">Deposit using Mobile Money</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-500">Amount (GHS)</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 50"
                      min="0.01"
                      step="0.01"
                      onKeyDown={(e) => ['-', '+', 'e', 'E'].includes(e.key) && e.preventDefault()}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === '' || parseFloat(v) > 0) setAmount(v);
                      }}
                      className="w-full p-3 rounded-xl border border-outline-variant/60 font-sans text-sm outline-none focus:border-emerald-500"
                      value={amount}
                      disabled={actionLoading}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-500">MoMo Provider Network</label>
                    <select
                      className="w-full p-3 rounded-xl border border-outline-variant/60 bg-white font-sans text-sm outline-none"
                      value={network}
                      onChange={(e) => setNetwork(e.target.value)}
                      disabled={actionLoading}
                    >
                      <option value="mtn">MTN Mobile Money</option>
                      <option value="telecel">Telecel Cash</option>
                      <option value="tigo">AirtelTigo Money</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-500">MoMo Phone Number</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3.5 w-4 h-4 text-gray-400" />
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 0244123456"
                        className="w-full pl-10 pr-4 p-3 rounded-xl border border-outline-variant/60 font-sans text-sm outline-none focus:border-emerald-500"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        disabled={actionLoading}
                      />
                    </div>
                  </div>
                </div>

                {actionLoading && (
                  <div className="p-4 bg-[#F9F9F9] border border-outline-variant/40 rounded-xl flex items-center gap-3 animate-pulse">
                    <Loader2 className="w-5 h-5 text-emerald-500 animate-spin" />
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-gray-900">Push payment initiated</span>
                      <span className="text-[10px] font-mono text-emerald-600 mt-0.5">{simulationStep}</span>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full py-3 rounded-xl bg-emerald-500 text-white font-mono text-xs font-bold uppercase tracking-widest hover:bg-emerald-600 transition-colors disabled:opacity-50"
                >
                  {actionLoading ? "Processing payment..." : "Initiate Deposit"}
                </button>
              </form>
            )}

            {/* WITHDRAW FORM */}
            {activeModal === 'withdraw' && (
              <form onSubmit={handleWithdraw} className="flex flex-col gap-4">
                <div className="flex items-center gap-2 border-b border-outline-variant/60 pb-3">
                  <ArrowUpRight className="w-5 h-5 text-rose-500" />
                  <h3 className="font-sans font-bold text-base text-gray-900">Withdraw Real Cash to MoMo</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-500">Amount to Cash Out (₵)</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 20"
                      min="0.01"
                      step="0.01"
                      onKeyDown={(e) => ['-', '+', 'e', 'E'].includes(e.key) && e.preventDefault()}
                      className="w-full p-3 rounded-xl border border-outline-variant/60 font-sans text-sm outline-none focus:border-rose-500"
                      value={amount}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === '' || parseFloat(v) > 0) setAmount(v);
                      }}
                      disabled={actionLoading}
                    />
                    <span className="text-[9px] text-[#888] font-mono">Spendable Balance: ₵{currentUser.walletBalance.toFixed(2)}</span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-500">Payout Network</label>
                    <select
                      className="w-full p-3 rounded-xl border border-outline-variant/60 bg-white font-sans text-sm outline-none"
                      value={network}
                      onChange={(e) => setNetwork(e.target.value)}
                      disabled={actionLoading}
                    >
                      <option value="mtn">MTN Mobile Money</option>
                      <option value="telecel">Telecel Cash</option>
                      <option value="tigo">AirtelTigo Money</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-500">MoMo Destination Account</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3.5 w-4 h-4 text-gray-400" />
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 0551122334"
                        className="w-full pl-10 pr-4 p-3 rounded-xl border border-outline-variant/60 font-sans text-sm outline-none focus:border-rose-500"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        disabled={actionLoading}
                      />
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-[#FCF8F2] border border-[#F0D5B5]/60 rounded-xl flex gap-2">
                  <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-[10px] text-amber-800 leading-relaxed">
                    Withdrawals are submitted for administrative verification to comply with campus regulations and safety policies. Upon admin approval, funds are immediately disbursed to your mobile money number.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full py-3 rounded-xl bg-rose-500 text-white font-mono text-xs font-bold uppercase tracking-widest hover:bg-rose-600 transition-colors disabled:opacity-50"
                >
                  {actionLoading ? "Processing Cash-Out..." : "Withdraw Real Cash"}
                </button>
              </form>
            )}

            {/* P2P TRANSFER FORM */}
            {activeModal === 'transfer' && (
              <form onSubmit={handleTransfer} className="flex flex-col gap-4">
                <div className="flex items-center gap-2 border-b border-outline-variant/60 pb-3">
                  <ArrowLeftRight className="w-5 h-5 text-amber-500" />
                  <h3 className="font-sans font-bold text-base text-gray-900">Send Coins (Peer-to-Peer Transfer)</h3>
                </div>

                {/* Step A: Find Recipient */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-gray-500">Find Recipient student on campus</label>
                  <div className="flex gap-2">
                    <div className="relative flex-grow">
                      <Search className="absolute left-3 top-3.5 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search student Name, Email, or Student ID"
                        className="w-full pl-10 pr-4 p-3 rounded-xl border border-outline-variant/60 font-sans text-sm outline-none focus:border-amber-500"
                        value={recipientInput}
                        onChange={(e) => setRecipientInput(e.target.value)}
                        disabled={actionLoading || recipientSearchLoading}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSearchRecipient}
                      disabled={recipientSearchLoading || actionLoading || !recipientInput.trim()}
                      className="px-4 bg-[#1F1F1F] hover:bg-black text-white rounded-xl font-mono text-[11px] font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                    >
                      {recipientSearchLoading ? "Searching..." : "Find"}
                    </button>
                  </div>
                </div>

                {/* Recipient Confirmation Box */}
                {recipientFound && (
                  <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-mono text-emerald-600 uppercase tracking-widest font-extrabold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Recipient Confirmed
                      </span>
                      <span className="text-sm font-bold text-gray-900 mt-1">{recipientFound.name}</span>
                      <span className="text-[10px] text-gray-500 font-mono">{recipientFound.email}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRecipientFound(null)}
                      className="text-[10px] text-red-500 font-bold font-mono uppercase tracking-wider"
                    >
                      Change
                    </button>
                  </div>
                )}

                {/* Amount input, shown only if recipient is confirmed */}
                {recipientFound && (
                  <div className="flex flex-col gap-1.5 animate-fade-in">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-500">Amount of Coins to Send (₵)</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 15"
                      min="0.01"
                      step="0.01"
                      onKeyDown={(e) => ['-', '+', 'e', 'E'].includes(e.key) && e.preventDefault()}
                      className="w-full p-3 rounded-xl border border-outline-variant/60 font-sans text-sm outline-none focus:border-amber-500"
                      value={amount}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === '' || parseFloat(v) > 0) setAmount(v);
                      }}
                      disabled={actionLoading}
                    />
                    <span className="text-[9px] text-[#888] font-mono">Available Balance: ₵{currentUser.walletBalance.toFixed(2)}</span>
                  </div>
                )}

                <div className="p-3 bg-[#FCF8F2] border border-[#F0D5B5]/60 rounded-xl flex gap-2 mb-2">
                  <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-[10px] text-amber-800 leading-relaxed">
                    Transfers under <strong>₵10</strong> are <strong>instant</strong> — no admin required. Larger transfers are held in escrow for admin review before delivery.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={actionLoading || !recipientFound}
                  className="w-full py-3 rounded-xl bg-amber-500 text-white font-mono text-xs font-bold uppercase tracking-widest hover:bg-amber-600 transition-colors disabled:opacity-50"
                >
                  {actionLoading ? "Submitting..." : parseFloat(amount) < 10 && parseFloat(amount) > 0 ? "Send Instantly ⚡" : "Send Coins (Needs Admin Review)"}
                </button>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success/Error Alerts inside transaction screen */}
      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center gap-3 animate-fade-in shadow-sm">
          <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />
          <span className="text-xs font-bold">{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-center gap-3 animate-fade-in shadow-sm">
          <XCircle className="w-5 h-5 text-rose-500 flex-shrink-0" />
          <span className="text-xs font-bold">{errorMessage}</span>
        </div>
      )}

      {/* Transaction History Section */}
      <section className="bg-white rounded-2xl border border-outline-variant/40 p-6 shadow-sm flex flex-col gap-4">
        <div className="flex justify-between items-center border-b border-outline-variant/40 pb-3">
          <h3 className="font-display font-semibold text-xs text-gray-900 uppercase tracking-widest flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#888]" />
            Transaction History
          </h3>
          <span className="text-[9px] font-mono font-bold text-[#888] bg-gray-100 px-2 py-0.5 rounded-full">
            {transactions.length} items
          </span>
        </div>

        <div className="flex flex-col divide-y divide-[#F0F0F0] max-h-[420px] overflow-y-auto">
          {loadingTransactions ? (
            <div className="p-12 text-center flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 text-primary animate-spin mb-2" />
              <p className="text-xs text-gray-500 font-mono">Syncing secure transaction logs...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center justify-center">
              <CreditCard className="w-10 h-10 text-gray-300 mb-2" />
              <p className="text-xs text-gray-500 font-bold">No transactions found</p>
              <p className="text-[10px] text-[#888] mt-1 max-w-[240px]">
                Initiate a deposit using Ghana Mobile Money to start sending and receiving coins in real time!
              </p>
            </div>
          ) : (
            transactions.map((tx) => {
              const badge = getTxTypeBadge(tx.type);
              const txTimeStr = new Date(tx.timestamp).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              });

              return (
                <div key={tx.id} className="py-3.5 flex justify-between items-center gap-4 hover:bg-[#FAF9F6]/30 px-1 transition-colors">
                  <div className="flex items-center gap-3">
                    {/* Icon matching type */}
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center border ${
                      tx.type === 'deposit' || tx.type === 'transfer_receive' || tx.type === 'escrow_release'
                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                        : tx.type === 'withdrawal' || tx.type === 'transfer_send'
                        ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                        : 'bg-slate-500/10 text-slate-600 border-slate-500/20'
                    }`}>
                      {tx.type === 'deposit' && <ArrowDownLeft className="w-4 h-4" />}
                      {tx.type === 'withdrawal' && <ArrowUpRight className="w-4 h-4" />}
                      {tx.type === 'transfer_send' && <Send className="w-4 h-4" />}
                      {tx.type === 'transfer_receive' && <ArrowDownLeft className="w-4 h-4" />}
                      {tx.type === 'escrow_payment' && <CreditCard className="w-4 h-4" />}
                      {tx.type === 'escrow_release' && <Sparkles className="w-4 h-4" />}
                    </div>

                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-bold text-gray-900 truncate">
                        {tx.type === 'deposit' && `Loaded wallet via ${tx.momoNetwork?.toUpperCase() || 'MoMo'}`}
                        {tx.type === 'withdrawal' && `Cashed out to ${tx.momoNumber}`}
                        {tx.type === 'transfer_send' && `Sent to ${tx.recipientName || 'Student'}`}
                        {tx.type === 'transfer_receive' && `Received from ${tx.senderName || 'Student'}`}
                        {tx.type === 'escrow_payment' && `Paid escrow (Ref: ${tx.reference?.slice(0, 8)})`}
                        {tx.type === 'escrow_release' && `Released escrow (Job complete)`}
                      </span>
                      <span className="text-[9px] font-mono text-[#888] mt-0.5">{txTimeStr}</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end flex-shrink-0">
                    <span className={`text-xs font-mono font-bold ${
                      badge.sign === '+' ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {badge.sign}₵{tx.amount.toFixed(2)}
                    </span>
                    <span className={`text-[8px] font-mono uppercase tracking-wider font-extrabold mt-1 px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                      tx.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : tx.status === 'failed'
                        ? 'bg-rose-100 text-rose-800'
                        : tx.status === 'pending_approval'
                        ? 'bg-violet-100 text-violet-800 animate-pulse'
                        : tx.status === 'pending_payment'
                        ? 'bg-sky-100 text-sky-800 animate-pulse'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {tx.status === 'pending_payment'
                        ? '📲 Awaiting PIN'
                        : tx.status === 'pending_approval'
                        ? '⏳ Admin Review'
                        : tx.status === 'completed'
                        ? '✓ Completed'
                        : tx.status === 'failed'
                        ? '✗ Failed'
                        : tx.status}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

    </div>
  );
}

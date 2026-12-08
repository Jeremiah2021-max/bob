import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowDownLeft, ArrowUpRight, ArrowLeftRight,
  Phone, Search, Check, Info, Loader2, X,
  Sparkles, TrendingUp, Clock, CheckCircle, XCircle,
} from 'lucide-react';
import { User } from '../types';

const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3000';

// ─── Bob coin SVG icon ───────────────────────────────────────────────────────
const BobCoin = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="11" fill="#FBBF24" stroke="#F59E0B" strokeWidth="1.5" />
    <text x="12" y="16.5" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#78350F" fontFamily="sans-serif">B</text>
  </svg>
);

// ─── Types ───────────────────────────────────────────────────────────────────
interface LedgerEntry {
  id: string;
  type: string;
  amountInGhs: number;
  balanceAfterInGhs: number;
  reference: string;
  timestamp: string;
  status: string;
  metadata?: any;
}

type Modal = 'none' | 'buy' | 'cashout' | 'send';

interface WalletScreenProps {
  currentUser: User;
}

// ─── Helper: network label ───────────────────────────────────────────────────
const NETWORKS = [
  { value: 'mtn',     label: 'MTN Mobile Money',  color: '#FFCC00', text: '#000' },
  { value: 'telecel', label: 'Telecel Cash',       color: '#E60000', text: '#fff' },
  { value: 'tigo',    label: 'AirtelTigo Money',   color: '#FF6600', text: '#fff' },
];

// ─── Helper: ledger badge ────────────────────────────────────────────────────
function ledgerBadge(type: string, amountMinor: number) {
  const isPositive = amountMinor >= 0;
  const map: Record<string, { label: string; color: string }> = {
    DEPOSIT:      { label: 'Bought Bobs',   color: 'emerald' },
    WITHDRAWAL:   { label: 'Cashed Out',    color: 'rose'    },
    TRANSFER_OUT: { label: 'Sent Bobs',     color: 'amber'   },
    TRANSFER_IN:  { label: 'Received Bobs', color: 'emerald' },
    ESCROW_HOLD:  { label: 'In Escrow',     color: 'indigo'  },
    ESCROW_RELEASE:{ label: 'Job Payout',   color: 'emerald' },
    ESCROW_REFUND:{ label: 'Refunded',      color: 'sky'     },
    PLATFORM_FEE: { label: 'Platform Fee',  color: 'slate'   },
  };
  const entry = map[type] ?? { label: type, color: 'gray' };
  const c = entry.color;
  return {
    label: entry.label,
    sign: isPositive ? '+' : '-',
    bg: `bg-${c}-500/10 text-${c}-600 border border-${c}-500/20`,
  };
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function WalletScreen({ currentUser }: WalletScreenProps) {
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<Modal>('none');

  // Shared form state
  const [amount, setAmount]       = useState('');
  const [phone, setPhone]         = useState('');
  const [network, setNetwork]     = useState('mtn');
  const [busy, setBusy]           = useState(false);
  const [error, setError]         = useState('');
  const [success, setSuccess]     = useState('');
  const [step, setStep]           = useState<string>('');   // sub-status text

  // Send Bobs state
  const [query, setQuery]         = useState('');
  const [searching, setSearching] = useState(false);
  const [recipient, setRecipient] = useState<{ id: string; name: string; email: string } | null>(null);

  // ─── Fetch ledger ──────────────────────────────────────────────────────────
  const fetchLedger = useCallback(async () => {
    try {
      const r = await fetch(`${API_BASE}/api/wallet/ledger?limit=50`, { credentials: 'include' });
      if (!r.ok) return;
      const d = await r.json();
      setLedger((d.entries ?? []).sort((a: LedgerEntry, b: LedgerEntry) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      ));
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchLedger();
    const id = setInterval(fetchLedger, 10000);
    return () => clearInterval(id);
  }, [fetchLedger]);

  // ─── Open modal helper ─────────────────────────────────────────────────────
  const open = (m: Modal) => {
    setModal(m);
    setAmount(''); setPhone(''); setNetwork('mtn');
    setError(''); setSuccess(''); setStep('');
    setQuery(''); setRecipient(null);
  };
  const close = () => setModal('none');

  // ─── Buy Bobs ──────────────────────────────────────────────────────────────
  const handleBuy = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return setError('Enter a valid amount.');
    if (!phone.trim()) return setError('Enter your MoMo phone number.');

    setBusy(true); setError(''); setSuccess('');
    setStep('Sending push notification to your phone…');
    try {
      const r = await fetch(`${API_BASE}/api/wallet/deposit`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountInGhs: amt, phoneNumber: phone.trim(), provider: network }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Deposit failed');
      setStep('✓ Check your phone and enter your MoMo PIN to confirm.');
      setTimeout(() => {
        setBusy(false);
        setSuccess(`₵${amt.toFixed(2)} = ${amt} Bobs is being processed. Your wallet will update automatically once you confirm on your phone.`);
        setStep('');
        setAmount(''); setPhone('');
      }, 3000);
    } catch (err: any) {
      setError(err.message); setBusy(false); setStep('');
    }
  };

  // ─── Cash Out Bobs ─────────────────────────────────────────────────────────
  const handleCashout = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return setError('Enter a valid amount.');
    if (amt > currentUser.walletBalance) return setError(`You only have ${currentUser.walletBalance.toFixed(2)} Bobs.`);
    if (!phone.trim()) return setError('Enter your MoMo phone number.');

    setBusy(true); setError(''); setSuccess('');
    try {
      const r = await fetch(`${API_BASE}/api/wallet/withdraw`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountInGhs: amt,
          accountNumber: phone.trim(),
          bankCode: network,
          accountName: currentUser.name,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Cashout failed');
      setSuccess(d.message || `Cashout submitted. Funds will arrive on ${phone} shortly.`);
      setAmount(''); setPhone('');
      fetchLedger();
    } catch (err: any) {
      setError(err.message);
    } finally { setBusy(false); }
  };

  // ─── Search recipient ──────────────────────────────────────────────────────
  const handleSearch = async () => {
    if (query.trim().length < 2) return setError('Enter at least 2 characters.');
    setSearching(true); setError(''); setRecipient(null);
    try {
      const r = await fetch(`${API_BASE}/api/wallet/search-recipient?q=${encodeURIComponent(query.trim())}`, { credentials: 'include' });
      const d = await r.json();
      if (!r.ok || !d.found) return setError(`No student found for "${query}".`);
      setRecipient(d.recipient);
    } catch { setError('Search failed. Try again.'); }
    finally { setSearching(false); }
  };

  // ─── Send Bobs ─────────────────────────────────────────────────────────────
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipient) return setError('Find a recipient first.');
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return setError('Enter a valid amount.');
    if (amt > currentUser.walletBalance) return setError(`You only have ${currentUser.walletBalance.toFixed(2)} Bobs.`);

    setBusy(true); setError(''); setSuccess('');
    try {
      const r = await fetch(`${API_BASE}/api/wallet/transfer`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receiverId: recipient.id, amountInGhs: amt }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Transfer failed');
      setSuccess(d.autoApproved
        ? `✓ ${amt} Bobs sent to ${recipient.name} instantly!`
        : `${amt} Bobs sent to ${recipient.name} — pending admin approval for large transfers.`
      );
      setAmount(''); setQuery(''); setRecipient(null);
      fetchLedger();
    } catch (err: any) {
      setError(err.message);
    } finally { setBusy(false); }
  };

  const balance = Number(currentUser.walletBalance ?? 0);

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6 w-full max-w-2xl mx-auto animate-fade-in">

      {/* ── Balance card ────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f1623] via-[#1a2538] to-[#0a0f1a] border border-slate-700/50 p-6 text-white shadow-2xl">
        {/* decorative blobs */}
        <div className="pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-8 -left-8 w-32 h-32 rounded-full bg-emerald-400/10 blur-2xl" />

        <div className="relative flex flex-col gap-4">
          {/* label row */}
          <div className="flex items-center gap-2">
            <BobCoin className="w-5 h-5" />
            <span className="text-xs font-bold tracking-widest uppercase text-amber-300">Bob Wallet</span>
          </div>

          {/* balance */}
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-widest mb-1">Your Balance</p>
            <div className="flex items-end gap-2">
              <span className="text-5xl font-black tracking-tight text-white leading-none">
                {balance.toFixed(2)}
              </span>
              <span className="text-lg font-bold text-amber-400 mb-1">Bobs</span>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-mono">1 Bob = ₵1 Ghana Cedi</p>
          </div>

          {/* action buttons */}
          <div className="grid grid-cols-3 gap-3 mt-2">
            <button onClick={() => open('buy')}
              className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/20 transition-all group">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <ArrowDownLeft className="w-4 h-4 text-emerald-300" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">Buy Bobs</span>
            </button>

            <button onClick={() => open('send')}
              className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/20 transition-all group">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <ArrowLeftRight className="w-4 h-4 text-amber-300" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200">Send Bobs</span>
            </button>

            <button onClick={() => open('cashout')}
              className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/20 transition-all group">
              <div className="w-9 h-9 rounded-xl bg-rose-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <ArrowUpRight className="w-4 h-4 text-rose-300" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-200">Cash Out</span>
            </button>
          </div>
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-amber-400/20 bg-amber-500/5 p-4">
        <div className="flex items-center gap-2 mb-2">
          <BobCoin className="w-4 h-4" />
          <p className="text-xs font-bold uppercase tracking-widest text-amber-700">How Bobs work</p>
        </div>
        <ul className="text-xs text-amber-900/80 space-y-1 pl-1 leading-relaxed">
          <li>• Buy Bobs with MoMo — ₵1 = 1 Bob, credited instantly after PIN confirmation</li>
          <li>• Spend Bobs to book services or post gig requests — held in escrow until job done</li>
          <li>• Send Bobs to any student on the platform instantly</li>
          <li>• Workers earn Bobs on completed jobs (95% payout, 5% platform fee)</li>
          <li>• Cash out Bobs to MoMo anytime — 5% fee applies on cashout</li>
        </ul>
      </div>

      {/* ── Transaction history ──────────────────────────────────────────── */}
      <section className="bg-white rounded-2xl border border-outline-variant/30 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-outline-variant/20 flex items-center justify-between">
          <h3 className="font-bold text-sm text-on-surface">Transaction History</h3>
          <span className="text-xs text-brand-secondary font-mono">{ledger.length} entries</span>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-brand-secondary">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-xs">Loading transactions…</span>
          </div>
        ) : ledger.length === 0 ? (
          <div className="py-12 text-center">
            <BobCoin className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-bold text-on-surface">No transactions yet</p>
            <p className="text-xs text-brand-secondary mt-1">Buy your first Bobs to get started</p>
          </div>
        ) : (
          <ul className="divide-y divide-outline-variant/10">
            {ledger.map(tx => {
              const badge = ledgerBadge(tx.type, tx.amountInGhs);
              const isPending = tx.status === 'PENDING';
              return (
                <li key={tx.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-brand-bg/40 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      badge.sign === '+' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'
                    }`}>
                      {badge.sign === '+' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-on-surface">{badge.label}</p>
                      <p className="text-[10px] text-brand-secondary font-mono mt-0.5">
                        {new Date(tx.timestamp).toLocaleDateString('en-GH', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`text-sm font-black font-mono ${badge.sign === '+' ? 'text-emerald-600' : 'text-rose-500'}`}>
                      {badge.sign}{tx.amountInGhs.toFixed(2)} <span className="text-[10px] font-bold">Bobs</span>
                    </span>
                    {isPending ? (
                      <span className="text-[9px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-md flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" /> Pending
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md flex items-center gap-1">
                        <CheckCircle className="w-2.5 h-2.5" /> Done
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ── Modals ──────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {modal !== 'none' && (
          <motion.div
            key="modal-backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
            onClick={(e) => { if (e.target === e.currentTarget) close(); }}
          >
            <motion.div
              key="modal-panel"
              initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
              className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              {/* Modal header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/20">
                <div className="flex items-center gap-2">
                  <BobCoin className="w-5 h-5" />
                  <h3 className="font-bold text-base text-on-surface">
                    {modal === 'buy' ? 'Buy Bobs' : modal === 'cashout' ? 'Cash Out Bobs' : 'Send Bobs'}
                  </h3>
                </div>
                <button onClick={close} className="p-1.5 rounded-full text-brand-secondary hover:bg-brand-bg hover:text-on-surface transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 flex flex-col gap-4 max-h-[70vh] overflow-y-auto">

                {/* ── BUY BOBS ──────────────────────────────────────────── */}
                {modal === 'buy' && (
                  <form onSubmit={handleBuy} className="flex flex-col gap-4">
                    {/* Rate callout */}
                    <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-xl border border-amber-200">
                      <BobCoin className="w-6 h-6 shrink-0" />
                      <p className="text-xs text-amber-800 font-semibold leading-snug">
                        You pay <strong>₵1 GHS</strong> and receive <strong>1 Bob</strong>.<br />
                        Bobs are credited automatically after MoMo PIN confirmation.
                      </p>
                    </div>

                    {/* Amount */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-brand-secondary uppercase tracking-wider">Amount (GHS = Bobs)</label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-brand-secondary">₵</span>
                        <input type="number" required min="1" step="1"
                          placeholder="e.g. 50"
                          value={amount}
                          onChange={e => setAmount(e.target.value)}
                          disabled={busy}
                          className="w-full pl-8 pr-20 py-3 rounded-xl border border-outline-variant/40 text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-400"
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg">
                          = {amount ? parseFloat(amount).toFixed(0) : '0'} Bobs
                        </span>
                      </div>
                    </div>

                    {/* Network */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-brand-secondary uppercase tracking-wider">MoMo Network</label>
                      <div className="grid grid-cols-3 gap-2">
                        {NETWORKS.map(n => (
                          <button key={n.value} type="button"
                            onClick={() => setNetwork(n.value)}
                            className={`py-2.5 rounded-xl text-xs font-bold border-2 transition-all ${
                              network === n.value ? 'border-primary' : 'border-outline-variant/30'
                            }`}
                            style={network === n.value ? { backgroundColor: n.color, color: n.text, borderColor: n.color } : {}}
                          >
                            {n.value === 'mtn' ? 'MTN' : n.value === 'telecel' ? 'Telecel' : 'AirtelTigo'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Phone */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-brand-secondary uppercase tracking-wider">MoMo Phone Number</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-secondary" />
                        <input type="tel" required placeholder="0244123456"
                          value={phone} onChange={e => setPhone(e.target.value)} disabled={busy}
                          className="w-full pl-9 pr-4 py-3 rounded-xl border border-outline-variant/40 text-sm font-mono font-bold outline-none focus:ring-2 focus:ring-emerald-400"
                        />
                      </div>
                    </div>

                    {step && (
                      <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-700 font-medium animate-pulse">
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        {step}
                      </div>
                    )}

                    <button type="submit" disabled={busy}
                      className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowDownLeft className="w-4 h-4" />}
                      {busy ? 'Processing…' : `Buy ${amount ? parseFloat(amount).toFixed(0) : '—'} Bobs`}
                    </button>
                  </form>
                )}

                {/* ── CASH OUT ──────────────────────────────────────────── */}
                {modal === 'cashout' && (
                  <form onSubmit={handleCashout} className="flex flex-col gap-4">
                    {/* Fee callout */}
                    <div className="flex gap-2 p-3 bg-amber-50 rounded-xl border border-amber-200">
                      <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-800 leading-snug">
                        5% platform fee applies on cashout. <br />
                        <strong>Example:</strong> Cash out 100 Bobs → receive ₵95.00 on MoMo.
                      </p>
                    </div>

                    {/* Balance */}
                    <div className="flex items-center justify-between p-3 bg-brand-bg rounded-xl border border-outline-variant/20">
                      <span className="text-xs text-brand-secondary font-bold">Available</span>
                      <div className="flex items-center gap-1.5">
                        <BobCoin className="w-4 h-4" />
                        <span className="text-sm font-black text-on-surface">{balance.toFixed(2)} Bobs</span>
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-brand-secondary uppercase tracking-wider">Bobs to Cash Out</label>
                      <div className="relative">
                        <BobCoin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" />
                        <input type="number" required min="1" step="1"
                          placeholder="e.g. 50"
                          value={amount}
                          onChange={e => setAmount(e.target.value)} disabled={busy}
                          className="w-full pl-9 pr-28 py-3 rounded-xl border border-outline-variant/40 text-sm font-bold outline-none focus:ring-2 focus:ring-rose-400"
                        />
                        {amount && parseFloat(amount) > 0 && (
                          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-lg whitespace-nowrap">
                            → ₵{(parseFloat(amount) * 0.95).toFixed(2)}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-brand-secondary font-mono">You receive 95% after fee</p>
                    </div>

                    {/* Network */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-brand-secondary uppercase tracking-wider">Payout Network</label>
                      <div className="grid grid-cols-3 gap-2">
                        {NETWORKS.map(n => (
                          <button key={n.value} type="button" onClick={() => setNetwork(n.value)}
                            className={`py-2.5 rounded-xl text-xs font-bold border-2 transition-all ${
                              network === n.value ? 'border-primary' : 'border-outline-variant/30'
                            }`}
                            style={network === n.value ? { backgroundColor: n.color, color: n.text, borderColor: n.color } : {}}>
                            {n.value === 'mtn' ? 'MTN' : n.value === 'telecel' ? 'Telecel' : 'AirtelTigo'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Phone */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-brand-secondary uppercase tracking-wider">MoMo Number to Receive Cash</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-secondary" />
                        <input type="tel" required placeholder="0244123456"
                          value={phone} onChange={e => setPhone(e.target.value)} disabled={busy}
                          className="w-full pl-9 pr-4 py-3 rounded-xl border border-outline-variant/40 text-sm font-mono font-bold outline-none focus:ring-2 focus:ring-rose-400"
                        />
                      </div>
                    </div>

                    <button type="submit" disabled={busy}
                      className="w-full py-3.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-bold text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUpRight className="w-4 h-4" />}
                      {busy ? 'Processing…' : `Cash Out ${amount ? parseFloat(amount).toFixed(0) : '—'} Bobs`}
                    </button>
                  </form>
                )}

                {/* ── SEND BOBS ─────────────────────────────────────────── */}
                {modal === 'send' && (
                  <form onSubmit={handleSend} className="flex flex-col gap-4">
                    {/* Info */}
                    <div className="flex gap-2 p-3 bg-amber-50 rounded-xl border border-amber-200">
                      <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-800 leading-snug">
                        Transfers up to <strong>10 Bobs</strong> are instant. Larger amounts require admin approval.
                      </p>
                    </div>

                    {/* Search */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-brand-secondary uppercase tracking-wider">Find Recipient</label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-secondary" />
                          <input type="text" placeholder="Name, email or student ID"
                            value={query} onChange={e => setQuery(e.target.value)}
                            disabled={searching || !!recipient}
                            className="w-full pl-9 pr-4 py-3 rounded-xl border border-outline-variant/40 text-sm outline-none focus:ring-2 focus:ring-amber-400"
                          />
                        </div>
                        {!recipient && (
                          <button type="button" onClick={handleSearch} disabled={searching || query.trim().length < 2}
                            className="px-4 bg-on-surface text-white rounded-xl text-xs font-bold disabled:opacity-40 hover:bg-black transition-colors">
                            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Find'}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Recipient card */}
                    {recipient && (
                      <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                            {recipient.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-on-surface">{recipient.name}</p>
                            <p className="text-[10px] text-brand-secondary font-mono">{recipient.email}</p>
                          </div>
                        </div>
                        <button type="button" onClick={() => { setRecipient(null); setQuery(''); }}
                          className="text-xs font-bold text-rose-500 hover:text-rose-700">
                          Change
                        </button>
                      </div>
                    )}

                    {/* Amount */}
                    {recipient && (
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-brand-secondary uppercase tracking-wider">Bobs to Send</label>
                        <div className="relative">
                          <BobCoin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" />
                          <input type="number" required min="0.01" step="0.01"
                            placeholder="e.g. 10"
                            value={amount} onChange={e => setAmount(e.target.value)} disabled={busy}
                            className="w-full pl-9 pr-4 py-3 rounded-xl border border-outline-variant/40 text-sm font-bold outline-none focus:ring-2 focus:ring-amber-400"
                          />
                        </div>
                        <p className="text-[10px] text-brand-secondary font-mono">
                          Balance: {balance.toFixed(2)} Bobs
                          {amount && parseFloat(amount) > 0 && ` → after: ${(balance - parseFloat(amount)).toFixed(2)} Bobs`}
                        </p>
                      </div>
                    )}

                    <button type="submit" disabled={busy || !recipient || !amount}
                      className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowLeftRight className="w-4 h-4" />}
                      {busy ? 'Sending…' : recipient ? `Send ${amount ? parseFloat(amount).toFixed(2) : '—'} Bobs to ${recipient.name}` : 'Find a recipient first'}
                    </button>
                  </form>
                )}

                {/* Error / Success */}
                {error && (
                  <div className="flex items-start gap-2 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    {error}
                  </div>
                )}
                {success && (
                  <div className="flex items-start gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700">
                    <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    {success}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

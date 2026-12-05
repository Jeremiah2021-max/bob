/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, Users, CheckCircle, TrendingUp, ArrowUpRight, ShieldCheck, 
  UserX, AlertTriangle, RefreshCw, BarChart2, DollarSign, Calendar,
  Lock, Unlock, RotateCcw, Check, Coins, CreditCard, ArrowDownLeft, Landmark,
  Loader2, Wallet, PlusCircle, MinusCircle, Search, X
} from 'lucide-react';
import { AdminStats, SystemAlert, Booking, Request, Task } from '../types';
const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3000';

interface AdminScreenProps {
  stats: AdminStats;
  alerts: SystemAlert[];
  bookings: Booking[];
  requests: Request[];
  tasks: Task[];
  onResolveAlert: (alertId: string) => void;
  onClearPlatformData?: () => void;
  onApproveDeposit: (id: string, type: 'booking' | 'request') => void;
  onReleasePayout: (id: string, type: 'booking' | 'task') => void;
  onRefundClient: (id: string, type: 'booking' | 'task' | 'request') => void;
  adminSection?: 'overview' | 'escrow' | 'wallet_approvals' | 'wallet_manager';
  setAdminSection?: (section: 'overview' | 'escrow' | 'wallet_approvals' | 'wallet_manager') => void;
}

export default function AdminScreen({ 
  stats, 
  alerts, 
  bookings = [], 
  requests = [], 
  tasks = [], 
  onResolveAlert, 
  onClearPlatformData,
  onApproveDeposit,
  onReleasePayout,
  onRefundClient,
  adminSection: externalAdminSection,
  setAdminSection: externalSetAdminSection
}: AdminScreenProps) {
  const [filterPeriod, setFilterPeriod] = useState('Last 30 Days');
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'resolved'>('all');
  const [localAdminSection, setLocalAdminSection] = useState<'overview' | 'escrow' | 'wallet_approvals' | 'wallet_manager'>('overview');
  
  const adminSection = externalAdminSection !== undefined ? externalAdminSection : localAdminSection;
  const setAdminSection = externalSetAdminSection !== undefined ? externalSetAdminSection : setLocalAdminSection;
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'Pending' | 'Held' | 'Released' | 'Refunded'>('all');

  const [pendingTxs, setPendingTxs] = useState<any[]>([]);
  const [txActionLoading, setTxActionLoading] = useState<string | null>(null);

  // Wallet Manager state
  const [wmSearch, setWmSearch] = useState('');
  const [wmSearchResults, setWmSearchResults] = useState<any[]>([]);
  const [wmSearching, setWmSearching] = useState(false);
  const [wmSelectedUser, setWmSelectedUser] = useState<any | null>(null);
  const [wmAction, setWmAction] = useState<'credit' | 'debit'>('credit');
  const [wmAmount, setWmAmount] = useState('');
  const [wmReason, setWmReason] = useState('');
  const [wmLoading, setWmLoading] = useState(false);
  const [wmResult, setWmResult] = useState<{ ok: boolean; message: string } | null>(null);

  // Poll for pending wallet approvals from the API
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/wallet/withdrawals`, { credentials: 'include' });
        if (!res.ok) return;
        const data = await res.json();
        const pending = (data.withdrawals || []).filter((w: any) => w.status === 'PENDING' || w.status === 'pending_approval');
        setPendingTxs(pending);
      } catch {}
    };
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleApproveTx = async (txId: string) => {
    if (!window.confirm("Are you sure you want to approve this transaction? This will disburse the funds/coins immediately.")) {
      return;
    }
    setTxActionLoading(txId);
    try {
      const res = await fetch(`${API_BASE}/api/admin/approve-transaction`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId: txId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to approve transaction.");
      alert("Transaction successfully approved and finalized!");
    } catch (err: any) {
      console.error("Error approving:", err);
      alert(err.message || "Approval failed.");
    } finally {
      setTxActionLoading(null);
    }
  };

  const handleRejectTx = async (txId: string) => {
    const reason = window.prompt("Enter rejection reason (the funds will be refunded to the user's wallet):", "Declined due to security verification.");
    if (reason === null) return; // cancelled
    
    setTxActionLoading(txId);
    try {
      const res = await fetch(`${API_BASE}/api/admin/reject-transaction`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId: txId, reason })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reject transaction.");
      alert("Transaction declined and refunded successfully!");
    } catch (err: any) {
      console.error("Error rejecting:", err);
      alert(err.message || "Rejection failed.");
    } finally {
      setTxActionLoading(null);
    }
  };

  // Simple mock revenue chart points for rendering nice dynamic bars
  const mockRevenueChart = [15, 22, 18, 28, 25, 38];

  // Wallet Manager handlers
  const handleWmSearch = async () => {
    if (wmSearch.trim().length < 2) return;
    setWmSearching(true);
    setWmSearchResults([]);
    setWmSelectedUser(null);
    setWmResult(null);
    try {
      const res = await fetch(`${API_BASE}/api/admin/search-users?q=${encodeURIComponent(wmSearch.trim())}`, {
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Search failed');
      setWmSearchResults(data.users || []);
    } catch (err: any) {
      setWmResult({ ok: false, message: err.message });
    } finally {
      setWmSearching(false);
    }
  };

  const handleWmAdjust = async () => {
    if (!wmSelectedUser || !wmAmount || !wmReason.trim()) return;
    if (!window.confirm(`${wmAction === 'credit' ? 'Credit' : 'Debit'} ₵${wmAmount} ${wmAction === 'credit' ? 'to' : 'from'} ${wmSelectedUser.name}'s wallet?\nReason: ${wmReason}`)) return;
    setWmLoading(true);
    setWmResult(null);
    try {
      const res = await fetch(`${API_BASE}/api/admin/wallet-adjust`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: wmSelectedUser.id,
          amount: parseFloat(wmAmount),
          action: wmAction,
          reason: wmReason
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Adjustment failed');
      setWmResult({ ok: true, message: data.message });
      // Update the selected user's balance in the UI
      setWmSelectedUser((prev: any) => ({ ...prev, walletBalance: data.newBalance }));
      setWmAmount('');
      setWmReason('');
    } catch (err: any) {
      setWmResult({ ok: false, message: err.message });
    } finally {
      setWmLoading(false);
    }
  };

  const filteredAlerts = alerts.filter(alert => {
    if (activeTab === 'pending') return alert.status === 'Pending';
    if (activeTab === 'resolved') return alert.status === 'Resolved';
    return true;
  });

  // Comprehensive Escrow Ledger calculation and mapping
  const ledgerItems = [
    ...bookings.map(b => ({
      id: b.id,
      type: 'booking' as const,
      title: b.listingTitle,
      amount: b.amount,
      clientName: b.clientName,
      clientId: b.clientId,
      workerName: b.providerName,
      workerId: b.providerId,
      paymentStatus: b.paymentStatus,
      status: b.status,
      escrowStatus: b.escrowStatus || (b.paymentStatus === 'Paid' ? (b.status === 'Completed' ? 'Released' : 'Held') : 'Pending'),
      timestamp: b.timestamp,
      phone: b.clientPhone || '',
      paymentMethod: b.paymentMethod
    })),
    ...requests.map(r => ({
      id: r.id,
      type: 'request' as const,
      title: r.title,
      amount: r.budget,
      clientName: r.clientName,
      clientId: r.clientId || '',
      workerName: r.workerName || undefined,
      workerId: r.workerId || undefined,
      paymentStatus: r.paymentStatus || 'Pending',
      status: r.status || 'PendingPayment',
      escrowStatus: r.escrowStatus || (r.paymentStatus === 'Paid' ? 'Held' : 'Pending'),
      timestamp: r.createdAt,
      phone: r.clientPhone || '',
      paymentMethod: r.paymentMethod || 'momo'
    })),
    ...tasks.filter(t => t.requestId).map(t => ({
      id: t.id,
      type: 'task' as const,
      title: t.title,
      amount: t.budget,
      clientName: t.clientName || '',
      clientId: t.clientId || '',
      workerName: t.workerName,
      workerId: t.workerId,
      paymentStatus: 'Paid' as const,
      status: t.status,
      escrowStatus: 'Held' as const,
      timestamp: t.createdAt || new Date().toISOString(),
      phone: '',
      paymentMethod: 'momo'
    }))
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Search and Filter logic for the Ledger Statement
  const searchedLedgerItems = ledgerItems.filter(item => {
    if (ledgerFilter !== 'all') {
      if (ledgerFilter === 'Pending' && item.paymentStatus !== 'Pending') return false;
      if (ledgerFilter === 'Held' && (item.paymentStatus !== 'Paid' || item.escrowStatus !== 'Held')) return false;
      if (ledgerFilter === 'Released' && item.escrowStatus !== 'Released') return false;
      if (ledgerFilter === 'Refunded' && item.escrowStatus !== 'Refunded') return false;
    }

    if (ledgerSearch.trim() !== '') {
      const q = ledgerSearch.toLowerCase();
      return (
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.clientName.toLowerCase().includes(q) ||
        (item.workerName && item.workerName.toLowerCase().includes(q))
      );
    }

    return true;
  });

  // Calculate high-fidelity escrow statistics
  const totalLockedInEscrow = ledgerItems
    .filter(item => item.paymentStatus === 'Paid' && item.escrowStatus === 'Held')
    .reduce((sum, item) => sum + item.amount, 0);

  const totalReleasedPayouts = ledgerItems
    .filter(item => item.escrowStatus === 'Released')
    .reduce((sum, item) => sum + item.amount, 0);

  const totalPendingDeposits = ledgerItems
    .filter(item => item.paymentStatus === 'Pending')
    .reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full animate-fade-in">
      {/* Header and Filter */}
      <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-2xl text-on-surface">Platform Administration</h2>
          <p className="text-sm text-brand-secondary font-medium">Real-time metrics, system escrow accounts, and moderation panels.</p>
        </div>
        <div className="flex items-center gap-2 relative">
          {onClearPlatformData && (
            <button
              onClick={() => {
                if (window.confirm("Are you sure you want to clear all platform statistical data and alerts? This will reset stats back to 0.")) {
                  onClearPlatformData();
                }
              }}
              className="bg-rose-50 text-brand-error border border-brand-error/20 hover:bg-rose-100 font-semibold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 active:scale-95 duration-100"
              title="Clear stats and system alerts"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Clear Platform Data</span>
            </button>
          )}
          <select
            value={filterPeriod}
            onChange={(e) => setFilterPeriod(e.target.value)}
            className="bg-surface-container border border-outline-variant/30 text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer hover:bg-surface-container-high transition-colors text-brand-secondary outline-none"
          >
            <option value="Today">Today</option>
            <option value="Last 7 Days">Last 7 Days</option>
            <option value="Last 30 Days">Last 30 Days</option>
            <option value="All Time">All Time</option>
          </select>
        </div>
      </section>

      <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900 shadow-sm">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-700">Admin payout flow</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 leading-relaxed">
          <li>Review pending wallet approvals and deposit requests in the ledger.</li>
          <li>Approve valid deposits, transfer requests, or cash-outs with the action buttons.</li>
          <li>Release escrow only after a job is completed and both parties confirm success.</li>
          <li>If a cancellation or dispute occurs, refund 95% to the client and keep 5% as platform fee.</li>
          <li>For worker payout, the app releases 95% to the worker and retains 5% on the platform.</li>
        </ol>
      </div>

      {/* Primary Section Tabs */}
      <div className="flex border-b border-outline-variant/20">
        <button
          onClick={() => setAdminSection('overview')}
          className={`px-5 py-3 font-display font-bold text-sm border-b-2 transition-all flex items-center gap-2 ${
            adminSection === 'overview'
              ? 'border-primary text-primary'
              : 'border-transparent text-brand-secondary hover:text-on-surface'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>Telemetry & Security Logs</span>
        </button>
        <button
          onClick={() => setAdminSection('escrow')}
          className={`px-5 py-3 font-display font-bold text-sm border-b-2 transition-all flex items-center gap-2 relative ${
            adminSection === 'escrow'
              ? 'border-primary text-primary'
              : 'border-transparent text-brand-secondary hover:text-on-surface'
          }`}
        >
          <Coins className="w-4 h-4" />
          <span>Campus Escrow Ledger</span>
          {ledgerItems.filter(item => item.paymentStatus === 'Pending' || (item.paymentStatus === 'Paid' && item.escrowStatus === 'Held')).length > 0 && (
            <span className="w-2 h-2 rounded-full bg-brand-success inline-block animate-pulse absolute right-2 top-3" />
          )}
        </button>
        <button
          onClick={() => setAdminSection('wallet_approvals')}
          className={`px-5 py-3 font-display font-bold text-sm border-b-2 transition-all flex items-center gap-2 relative ${
            adminSection === 'wallet_approvals'
              ? 'border-primary text-primary'
              : 'border-transparent text-brand-secondary hover:text-on-surface'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Wallet Approvals</span>
          {pendingTxs.length > 0 && (
            <span className="ml-1 bg-rose-500 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full inline-flex items-center justify-center animate-pulse">
              {pendingTxs.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setAdminSection('wallet_manager')}
          className={`px-5 py-3 font-display font-bold text-sm border-b-2 transition-all flex items-center gap-2 ${
            adminSection === 'wallet_manager'
              ? 'border-primary text-primary'
              : 'border-transparent text-brand-secondary hover:text-on-surface'
          }`}
        >
          <Wallet className="w-4 h-4" />
          <span>Wallet Manager</span>
        </button>
      </div>

      {adminSection === 'overview' ? (
        <>
          {/* Main Telemetry Stats Cards (matched perfectly to visual screens) */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Total Users Card */}
            <div className="bg-white rounded-2xl p-5 border border-outline-variant/30 shadow-sm flex justify-between items-start">
              <div className="flex flex-col gap-3 w-full">
                <div>
                  <span className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider block">Total Users</span>
                  <span className="font-display font-bold text-2xl text-on-surface">
                    {stats.totalUsers.toLocaleString()}
                  </span>
                </div>
                
                {/* Minor counts */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-outline-variant/10 text-xs text-brand-secondary">
                  <div>
                    <span className="block font-medium opacity-85 text-[11px]">Students</span>
                    <span className="font-bold text-on-surface">{stats.studentsCount.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="block font-medium opacity-85 text-[11px]">Workers</span>
                    <span className="font-bold text-on-surface">{stats.workersCount.toLocaleString()}</span>
                  </div>
                </div>
              </div>
              <div className="p-3 bg-brand-bg text-primary rounded-xl shrink-0">
                <Users className="w-6 h-6" />
              </div>
            </div>

            {/* Active Tasks Card */}
            <div className="bg-white rounded-2xl p-5 border border-outline-variant/30 shadow-sm flex justify-between items-start">
              <div className="flex flex-col gap-3">
                <div>
                  <span className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider block">Active Tasks</span>
                  <span className="font-display font-bold text-2xl text-on-surface">
                    {stats.activeTasks.toLocaleString()}
                  </span>
                </div>
                <span className="text-brand-success text-xs font-bold flex items-center gap-0.5 mt-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>+{stats.weeklyGrowth}% from last week</span>
                </span>
              </div>
              <div className="p-3 bg-brand-bg text-primary rounded-xl shrink-0">
                <CheckCircle className="w-6 h-6" />
              </div>
            </div>

            {/* Platform Revenue Widget with SVG Bar Chart */}
            <div className="bg-primary text-white rounded-2xl p-5 shadow-lg shadow-primary/10 flex justify-between items-stretch">
              <div className="flex flex-col justify-between w-full">
                <div>
                  <span className="text-[10px] font-bold tracking-widest uppercase opacity-75 block">Platform Revenue</span>
                  <span className="font-display font-bold text-2xl">
                    ₵{stats.revenue.toLocaleString()}
                  </span>
                </div>
                
                {/* Elegant SVG Mini Bar Chart */}
                <div className="flex items-end gap-1.5 h-10 mt-3 pt-1">
                  {mockRevenueChart.map((height, idx) => (
                    <div
                      key={idx}
                      style={{ height: `${height * 2.2}%` }}
                      className={`w-full rounded-sm transition-all duration-300 ${
                        idx === mockRevenueChart.length - 1 ? 'bg-white' : 'bg-white/40'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Quick Access Moderator Rails */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* User Management Rail */}
            <div className="bg-white p-5 rounded-2xl border border-outline-variant/30 flex gap-4 items-center cursor-pointer hover:shadow-md transition-all group">
              <div className="p-3 bg-brand-bg text-primary rounded-xl shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="flex-grow">
                <h4 className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors">User Management</h4>
                <p className="text-xs text-brand-secondary mt-0.5">Handle reports, suspensions, and verifications.</p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-outline group-hover:text-primary transition-colors shrink-0" />
            </div>

            {/* Task Moderation Rail */}
            <div className="bg-white p-5 rounded-2xl border border-outline-variant/30 flex gap-4 items-center cursor-pointer hover:shadow-md transition-all group">
              <div className="p-3 bg-rose-50 text-brand-error rounded-xl shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-grow">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm text-on-surface group-hover:text-brand-error transition-colors">Task Moderation</h4>
                  <span className="bg-brand-error text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full">
                    {alerts.filter(a => a.status === 'Pending').length} Pending
                  </span>
                </div>
                <p className="text-xs text-brand-secondary mt-0.5">Review flagged student gig listings.</p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-outline group-hover:text-brand-error transition-colors shrink-0" />
            </div>
          </section>

          {/* Recent System Alerts Log Tabular View */}
          <section className="bg-white rounded-2xl border border-outline-variant/30 overflow-hidden shadow-sm flex flex-col">
            <div className="p-5 border-b border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-display font-bold text-base text-on-surface">Recent System Alerts</h3>
              
              {/* Status logs tabs */}
              <div className="flex bg-brand-bg p-1 rounded-xl border border-outline-variant/20 self-start">
                <button
                  onClick={() => setActiveTab('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeTab === 'all' ? 'bg-white shadow-sm text-primary' : 'text-brand-secondary'
                  }`}
                >
                  All Alerts
                </button>
                <button
                  onClick={() => setActiveTab('pending')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeTab === 'pending' ? 'bg-white shadow-sm text-primary' : 'text-brand-secondary'
                  }`}
                >
                  Pending
                </button>
                <button
                  onClick={() => setActiveTab('resolved')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeTab === 'resolved' ? 'bg-white shadow-sm text-primary' : 'text-brand-secondary'
                  }`}
                >
                  Resolved
                </button>
              </div>
            </div>

            {/* Tabular Logging Feed */}
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-brand-bg border-b border-outline-variant/20 text-[10px] uppercase font-bold tracking-wider text-brand-secondary">
                    <th className="py-3 px-5">Alert ID</th>
                    <th className="py-3 px-5">Type</th>
                    <th className="py-3 px-5">Target Entity</th>
                    <th className="py-3 px-5">Description</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10 text-xs text-on-surface">
                  {filteredAlerts.length > 0 ? (
                    filteredAlerts.map((alert) => (
                      <tr key={alert.id} className="hover:bg-brand-bg/30 transition-colors">
                        <td className="py-4 px-5 font-mono font-bold text-brand-secondary">
                          {alert.id}
                        </td>
                        <td className="py-4 px-5 font-semibold">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                            alert.type === 'Flagged Gig'
                              ? 'bg-rose-50 text-brand-error border border-brand-error/20'
                              : alert.type === 'User Report'
                              ? 'bg-amber-50 text-amber-800 border border-amber-500/25'
                              : 'bg-indigo-50 text-indigo-800 border border-indigo-500/25'
                          }`}>
                            {alert.type}
                          </span>
                        </td>
                        <td className="py-4 px-5 font-bold">
                          {alert.entity}
                        </td>
                        <td className="py-4 px-5 text-brand-secondary leading-normal max-w-xs truncate" title={alert.description}>
                          {alert.description}
                        </td>
                        <td className="py-4 px-5">
                          <span className={`px-2 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 ${
                            alert.status === 'Resolved'
                              ? 'bg-brand-success/10 text-brand-success'
                              : 'bg-rose-100 text-brand-error'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${alert.status === 'Resolved' ? 'bg-brand-success' : 'bg-brand-error'}`} />
                            {alert.status}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          {alert.status === 'Pending' ? (
                            <button
                              onClick={() => onResolveAlert(alert.id)}
                              className="bg-brand-success hover:bg-brand-success/90 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg active:scale-95 transition-all"
                            >
                              Resolve Dispute
                            </button>
                          ) : (
                            <span className="text-brand-secondary font-semibold italic text-[11px] pr-2">
                              Handled
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-brand-secondary">
                        <ShieldCheck className="w-10 h-10 text-brand-success mx-auto mb-3" />
                        <p className="font-bold text-sm text-on-surface">All alerts cleared</p>
                        <p className="text-xs text-brand-secondary mt-0.5">The platform status is healthy and fully moderated.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <>
          {/* Escrow Balance & Analytics Overview Widgets */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Secured in Escrow */}
            <div className="bg-white rounded-2xl p-5 border border-outline-variant/30 shadow-sm flex justify-between items-start">
              <div className="flex flex-col gap-1 w-full">
                <span className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider block">Secured in Escrow</span>
                <span className="font-display font-extrabold text-2xl text-on-surface flex items-center gap-1.5">
                  <Lock className="w-5 h-5 text-indigo-600 shrink-0" />
                  ₵{totalLockedInEscrow.toFixed(2)}
                </span>
                <span className="text-[11px] text-brand-secondary font-medium leading-relaxed mt-1">
                  Active secured student deposits held for worker payout confirmation.
                </span>
              </div>
            </div>

            {/* Released Payouts */}
            <div className="bg-white rounded-2xl p-5 border border-outline-variant/30 shadow-sm flex justify-between items-start">
              <div className="flex flex-col gap-1 w-full">
                <span className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider block">Total Disbursed</span>
                <span className="font-display font-extrabold text-2xl text-brand-success flex items-center gap-1.5">
                  <Unlock className="w-5 h-5 shrink-0" />
                  ₵{totalReleasedPayouts.toFixed(2)}
                </span>
                <span className="text-[11px] text-brand-secondary font-medium leading-relaxed mt-1">
                  Successfully completed works paid out to student-workers' balances.
                </span>
              </div>
            </div>

            {/* Pending Deposits */}
            <div className="bg-white rounded-2xl p-5 border border-outline-variant/30 shadow-sm flex justify-between items-start">
              <div className="flex flex-col gap-1 w-full">
                <span className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider block">Pending Checkout</span>
                <span className="font-display font-extrabold text-2xl text-amber-600 flex items-center gap-1.5">
                  <CreditCard className="w-5 h-5 shrink-0 animate-pulse" />
                  ₵{totalPendingDeposits.toFixed(2)}
                </span>
                <span className="text-[11px] text-brand-secondary font-medium leading-relaxed mt-1">
                  Draft checkouts or offline transactions pending gateway/manual confirmation.
                </span>
              </div>
            </div>
          </section>

          {/* Ledger Table Section */}
          <section className="bg-white rounded-2xl border border-outline-variant/30 overflow-hidden shadow-sm flex flex-col">
            <div className="p-5 border-b border-outline-variant/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-base text-on-surface">Campus Escrow Ledger Statement</h3>
                <p className="text-xs text-brand-secondary font-medium mt-0.5">Approve checkout transactions and disburse completed escrow balances.</p>
              </div>

              {/* Table search & filters */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  placeholder="Search clients, workers, IDs..."
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  className="bg-brand-bg text-xs font-semibold px-4 py-2.5 rounded-xl border border-outline-variant/30 text-on-surface outline-none focus:border-primary transition-all max-w-xs"
                />
                <select
                  value={ledgerFilter}
                  onChange={(e) => setLedgerFilter(e.target.value as any)}
                  className="bg-brand-bg border border-outline-variant/30 text-xs font-semibold px-4 py-2.5 rounded-xl text-brand-secondary outline-none cursor-pointer"
                >
                  <option value="all">All States</option>
                  <option value="Pending">Pending Deposit</option>
                  <option value="Held">Locked / Held</option>
                  <option value="Released">Released / Paid</option>
                  <option value="Refunded">Refunded</option>
                </select>
              </div>
            </div>

            {/* Ledger Table */}
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse min-w-[750px]">
                <thead>
                  <tr className="bg-brand-bg border-b border-outline-variant/20 text-[10px] uppercase font-bold tracking-wider text-brand-secondary">
                    <th className="py-3 px-5">ID & Origin</th>
                    <th className="py-3 px-5">Job/Service Details</th>
                    <th className="py-3 px-5">Client ➡️ Worker</th>
                    <th className="py-3 px-5">MoMo & Gateway Details</th>
                    <th className="py-3 px-5">Amount</th>
                    <th className="py-3 px-5">Escrow State</th>
                    <th className="py-3 px-5 text-right">Escrow Management</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10 text-xs text-on-surface">
                  {searchedLedgerItems.length > 0 ? (
                    searchedLedgerItems.map((item) => (
                      <tr key={item.id} className="hover:bg-brand-bg/30 transition-colors">
                        {/* ID & Origin */}
                        <td className="py-4 px-5">
                          <span className="font-mono font-bold text-on-surface block truncate max-w-[110px]" title={item.id}>
                            {item.id}
                          </span>
                          <span className={`text-[9px] font-bold uppercase inline-block px-1.5 py-0.5 rounded-md mt-1 ${
                            item.type === 'booking'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200'
                              : item.type === 'request'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {item.type === 'booking' ? 'Service Booking' : item.type === 'request' ? 'Open Custom Gig' : 'Live Custom Gig'}
                          </span>
                        </td>

                        {/* Title */}
                        <td className="py-4 px-5">
                          <span className="font-bold text-on-surface block max-w-[140px] truncate" title={item.title}>
                            {item.title}
                          </span>
                          <span className="text-[10px] text-brand-secondary block mt-0.5 font-medium">
                            {new Date(item.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>

                        {/* Parties */}
                        <td className="py-4 px-5">
                          <span className="font-bold text-on-surface block truncate max-w-[120px]" title={item.clientName}>
                            Client: {item.clientName}
                          </span>
                          <span className="text-[11px] text-brand-secondary block mt-0.5 truncate max-w-[120px]" title={item.workerName || 'Unassigned'}>
                            Worker: <span className="font-semibold text-on-surface">{item.workerName || 'Unassigned ⏳'}</span>
                          </span>
                        </td>

                        {/* MoMo Details */}
                        <td className="py-4 px-5 font-mono text-[11px] text-brand-secondary">
                          {item.phone ? (
                            <span className="block font-medium text-on-surface">
                              📱 {item.phone} ({item.paymentMethod?.toUpperCase() || 'MOMO'})
                            </span>
                          ) : (
                            <span className="block italic text-outline">No Phone Registered</span>
                          )}
                          <span className="text-[10px] text-brand-secondary block mt-0.5">
                            REF: {item.id.replace('req_', '').replace('task_', '')}
                          </span>
                        </td>

                        {/* Amount */}
                        <td className="py-4 px-5 font-display font-extrabold text-on-surface text-sm">
                          ₵{item.amount.toFixed(2)}
                        </td>

                        {/* Escrow State */}
                        <td className="py-4 px-5">
                          {item.paymentStatus === 'Pending' ? (
                            <span className="px-2 py-1 rounded-md text-[9px] font-extrabold uppercase bg-amber-100 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                              Pending Deposit
                            </span>
                          ) : item.escrowStatus === 'Held' ? (
                            <span className="px-2 py-1 rounded-md text-[9px] font-extrabold uppercase bg-indigo-100 text-indigo-800 border border-indigo-200 inline-flex items-center gap-1">
                              <Lock className="w-2.5 h-2.5 shrink-0" />
                              Held in Escrow
                            </span>
                          ) : item.escrowStatus === 'Released' ? (
                            <span className="px-2 py-1 rounded-md text-[9px] font-extrabold uppercase bg-green-100 text-green-800 border border-green-200 inline-flex items-center gap-1">
                              <Unlock className="w-2.5 h-2.5 shrink-0" />
                              Disbursed
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded-md text-[9px] font-extrabold uppercase bg-rose-100 text-rose-800 border border-rose-200 inline-flex items-center gap-1">
                              <RotateCcw className="w-2.5 h-2.5 shrink-0" />
                              Refunded
                            </span>
                          )}
                        </td>

                        {/* Escrow Management Action Column */}
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          {item.paymentStatus === 'Pending' ? (
                            <button
                              onClick={() => {
                                if (window.confirm(`Confirm receipt of ₵${item.amount.toFixed(2)} manual/offline deposit for "${item.title}"?`)) {
                                  onApproveDeposit(item.id, item.type as any);
                                }
                              }}
                              className="bg-brand-success hover:bg-brand-success/90 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg active:scale-95 transition-all inline-flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              <span>Confirm Deposit</span>
                            </button>
                          ) : item.escrowStatus === 'Held' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  if (window.confirm(`Disburse ₵${item.amount.toFixed(2)} escrow payment directly to worker "${item.workerName || 'Assigned Worker'}"?`)) {
                                    onReleasePayout(item.id, item.type as any);
                                  }
                                }}
                                className="bg-primary hover:bg-primary-dark text-white text-[10px] font-extrabold px-3 py-1.5 rounded-lg active:scale-95 transition-all inline-flex items-center gap-1"
                                disabled={item.type === 'request'} // Wait for a worker to be assigned / active task created
                                title={item.type === 'request' ? "Wait for worker to accept this custom gig before disburse" : "Release funds to worker wallet"}
                              >
                                <Unlock className="w-3 h-3" />
                                <span>Push Payout</span>
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm(`Are you sure you want to refund ₵${item.amount.toFixed(2)} to client "${item.clientName}"? This will cancel the task.`)) {
                                    onRefundClient(item.id, item.type);
                                  }
                                }}
                                className="border border-brand-error/30 hover:bg-rose-50 text-brand-error text-[10px] font-bold px-3 py-1.5 rounded-lg active:scale-95 transition-all inline-flex items-center gap-1"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Refund</span>
                              </button>
                            </div>
                          ) : item.escrowStatus === 'Released' ? (
                            <span className="text-brand-success font-bold text-[11px] bg-brand-success/5 px-2.5 py-1 rounded-md border border-brand-success/20">
                              ✓ Paid Out
                            </span>
                          ) : (
                            <span className="text-brand-error font-bold text-[11px] bg-rose-50 px-2.5 py-1 rounded-md border border-brand-error/15">
                              ↺ Refunded
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-brand-secondary">
                        <Landmark className="w-10 h-10 text-slate-350 mx-auto mb-3" />
                        <p className="font-bold text-sm text-on-surface">No transactions found</p>
                        <p className="text-xs text-brand-secondary mt-0.5">Either no transactions match your filters, or the ledger is empty.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {adminSection === 'wallet_approvals' && (
        <section className="bg-white rounded-2xl border border-outline-variant/30 overflow-hidden shadow-sm flex flex-col animate-fade-in">
          <div className="p-5 border-b border-outline-variant/20">
            <h3 className="font-display font-bold text-base text-on-surface">Pending Wallet Approvals</h3>
            <p className="text-xs text-brand-secondary font-medium mt-0.5">
              Review and authorize peer-to-peer transfers and MoMo cashouts. Funds are held in escrow/pending status until approved or rejected.
            </p>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-brand-bg border-b border-outline-variant/20 text-[10px] uppercase font-bold tracking-wider text-brand-secondary">
                  <th className="py-3 px-5">Date & ID</th>
                  <th className="py-3 px-5">Type</th>
                  <th className="py-3 px-5">Sender / Initiator</th>
                  <th className="py-3 px-5">Destination / Recipient</th>
                  <th className="py-3 px-5">Amount</th>
                  <th className="py-3 px-5 text-right">Verification Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10 text-xs text-on-surface">
                {pendingTxs.length > 0 ? (
                  pendingTxs.map((tx) => (
                    <tr key={tx.id} className="hover:bg-brand-bg/30 transition-colors">
                      {/* Date & ID */}
                      <td className="py-4 px-5">
                        <span className="font-mono font-bold text-on-surface block truncate max-w-[120px]" title={tx.id}>
                          {tx.id}
                        </span>
                        <span className="text-[10px] text-brand-secondary block mt-0.5 font-medium">
                          {new Date(tx.timestamp).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </td>

                      {/* Type */}
                      <td className="py-4 px-5">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider ${
                          tx.type === 'withdrawal'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {tx.type === 'withdrawal' ? 'MoMo Cashout' : 'P2P Transfer'}
                        </span>
                      </td>

                      {/* Sender */}
                      <td className="py-4 px-5">
                        <span className="font-bold text-on-surface block">{tx.userName}</span>
                        <span className="text-[10px] text-brand-secondary font-mono block">ID: {tx.userId?.replace(/[.$#[\]]/g, '@').slice(0, 16)}</span>
                      </td>

                      {/* Destination */}
                      <td className="py-4 px-5">
                        {tx.type === 'withdrawal' ? (
                          <div className="flex flex-col">
                            <span className="font-semibold text-on-surface flex items-center gap-1">
                              📲 {tx.momoNumber}
                            </span>
                            <span className="text-[9px] text-brand-secondary uppercase font-bold font-mono">
                              {tx.momoNetwork || 'MoMo'}
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col">
                            <span className="font-semibold text-on-surface">
                              👤 {tx.recipientName || 'Student'}
                            </span>
                            <span className="text-[10px] text-brand-secondary font-mono">
                              {tx.recipientId?.replace(/_/g, '.')}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Amount */}
                      <td className="py-4 px-5 font-display font-extrabold text-on-surface text-sm">
                        ₵{tx.amount.toFixed(2)}
                      </td>

                      {/* Controls */}
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleApproveTx(tx.id)}
                            disabled={txActionLoading !== null}
                            className="bg-brand-success hover:bg-brand-success/90 text-white text-[10px] font-extrabold px-3 py-1.5 rounded-lg active:scale-95 transition-all inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            {txActionLoading === tx.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Check className="w-3 h-3" />
                            )}
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() => handleRejectTx(tx.id)}
                            disabled={txActionLoading !== null}
                            className="border border-brand-error/30 hover:bg-rose-50 text-brand-error text-[10px] font-bold px-3 py-1.5 rounded-lg active:scale-95 transition-all inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <span>Decline</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-brand-secondary">
                      <ShieldCheck className="w-12 h-12 text-brand-success mx-auto mb-3" />
                      <p className="font-bold text-sm text-on-surface">No Pending Approvals</p>
                      <p className="text-xs text-brand-secondary mt-0.5">
                        All student transactions are processed and fully verified.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {adminSection === 'wallet_manager' && (
        <section className="flex flex-col gap-5 animate-fade-in">
          {/* Header */}
          <div className="bg-white rounded-2xl border border-outline-variant/30 shadow-sm p-5">
            <div className="flex items-center gap-3 mb-1">
              <div className="p-2.5 bg-primary/10 rounded-xl">
                <Wallet className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-on-surface">Wallet Manager</h3>
                <p className="text-xs text-brand-secondary font-medium">
                  Manually credit or debit a user's wallet balance. All adjustments are logged and the user is notified.
                </p>
              </div>
            </div>
          </div>

          {/* Search Panel */}
          <div className="bg-white rounded-2xl border border-outline-variant/30 shadow-sm p-5 flex flex-col gap-4">
            <h4 className="font-bold text-sm text-on-surface">1. Find User</h4>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Search by name or email..."
                value={wmSearch}
                onChange={e => setWmSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleWmSearch()}
                className="flex-1 bg-brand-bg text-sm font-medium px-4 py-2.5 rounded-xl border border-outline-variant/30 text-on-surface outline-none focus:border-primary transition-all"
              />
              <button
                onClick={handleWmSearch}
                disabled={wmSearching || wmSearch.trim().length < 2}
                className="bg-primary text-white px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 disabled:opacity-50 active:scale-95 transition-all"
              >
                {wmSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Search
              </button>
            </div>

            {/* Search Results */}
            {wmSearchResults.length > 0 && !wmSelectedUser && (
              <div className="flex flex-col gap-2 mt-1">
                <p className="text-xs text-brand-secondary font-semibold">{wmSearchResults.length} result(s) — click to select:</p>
                {wmSearchResults.map(u => (
                  <button
                    key={u.id}
                    onClick={() => { setWmSelectedUser(u); setWmSearchResults([]); setWmResult(null); }}
                    className="flex items-center justify-between w-full bg-brand-bg hover:bg-primary/5 border border-outline-variant/30 rounded-xl px-4 py-3 text-left transition-all group"
                  >
                    <div>
                      <p className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors">{u.name}</p>
                      <p className="text-xs text-brand-secondary font-mono">{u.email || u.id}</p>
                    </div>
                    <span className="font-display font-extrabold text-on-surface text-sm">₵{Number(u.walletBalance).toFixed(2)}</span>
                  </button>
                ))}
              </div>
            )}

            {wmSearchResults.length === 0 && !wmSearching && wmSearch.length > 1 && !wmSelectedUser && (
              <p className="text-xs text-brand-secondary italic">No users found. Try a different name or email.</p>
            )}
          </div>

          {/* Adjustment Panel — shown once a user is selected */}
          {wmSelectedUser && (
            <div className="bg-white rounded-2xl border border-outline-variant/30 shadow-sm p-5 flex flex-col gap-5">
              {/* Selected User Card */}
              <div className="flex items-center justify-between bg-primary/5 border border-primary/15 rounded-xl px-4 py-3">
                <div>
                  <p className="font-bold text-sm text-on-surface">2. Selected: {wmSelectedUser.name}</p>
                  <p className="text-xs text-brand-secondary font-mono">{wmSelectedUser.email || wmSelectedUser.id}</p>
                  <p className="text-xs font-semibold text-primary mt-1">Current Balance: ₵{Number(wmSelectedUser.walletBalance).toFixed(2)}</p>
                </div>
                <button
                  onClick={() => { setWmSelectedUser(null); setWmResult(null); setWmAmount(''); setWmReason(''); }}
                  className="text-brand-secondary hover:text-brand-error transition-colors p-1"
                  title="Clear selection"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Credit / Debit Toggle */}
              <div>
                <p className="text-xs font-bold text-brand-secondary uppercase tracking-wider mb-2">3. Action</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setWmAction('credit')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm border transition-all ${
                      wmAction === 'credit'
                        ? 'bg-brand-success text-white border-brand-success shadow-sm'
                        : 'bg-brand-bg text-brand-secondary border-outline-variant/30 hover:bg-green-50'
                    }`}
                  >
                    <PlusCircle className="w-4 h-4" />
                    Credit (Add)
                  </button>
                  <button
                    onClick={() => setWmAction('debit')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm border transition-all ${
                      wmAction === 'debit'
                        ? 'bg-brand-error text-white border-brand-error shadow-sm'
                        : 'bg-brand-bg text-brand-secondary border-outline-variant/30 hover:bg-rose-50'
                    }`}
                  >
                    <MinusCircle className="w-4 h-4" />
                    Debit (Remove)
                  </button>
                </div>
              </div>

              {/* Amount */}
              <div>
                <label className="text-xs font-bold text-brand-secondary uppercase tracking-wider block mb-2">4. Amount (₵)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="e.g. 50.00"
                  value={wmAmount}
                  onChange={e => setWmAmount(e.target.value)}
                  className="w-full bg-brand-bg text-sm font-bold px-4 py-3 rounded-xl border border-outline-variant/30 text-on-surface outline-none focus:border-primary transition-all"
                />
              </div>

              {/* Reason */}
              <div>
                <label className="text-xs font-bold text-brand-secondary uppercase tracking-wider block mb-2">5. Reason / Note</label>
                <textarea
                  placeholder="e.g. Manual deposit confirmation, compensation, correction..."
                  value={wmReason}
                  onChange={e => setWmReason(e.target.value)}
                  rows={2}
                  className="w-full bg-brand-bg text-sm font-medium px-4 py-3 rounded-xl border border-outline-variant/30 text-on-surface outline-none focus:border-primary transition-all resize-none"
                />
              </div>

              {/* Result Banner */}
              {wmResult && (
                <div className={`rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2 ${
                  wmResult.ok
                    ? 'bg-brand-success/10 border border-brand-success/20 text-brand-success'
                    : 'bg-rose-50 border border-brand-error/20 text-brand-error'
                }`}>
                  {wmResult.ok ? <Check className="w-4 h-4 shrink-0" /> : <X className="w-4 h-4 shrink-0" />}
                  {wmResult.message}
                </div>
              )}

              {/* Submit */}
              <button
                onClick={handleWmAdjust}
                disabled={wmLoading || !wmAmount || !wmReason.trim()}
                className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50 ${
                  wmAction === 'credit'
                    ? 'bg-brand-success hover:bg-brand-success/90 text-white'
                    : 'bg-brand-error hover:bg-brand-error/90 text-white'
                }`}
              >
                {wmLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : wmAction === 'credit' ? (
                  <PlusCircle className="w-4 h-4" />
                ) : (
                  <MinusCircle className="w-4 h-4" />
                )}
                {wmLoading ? 'Processing…' : `${wmAction === 'credit' ? 'Credit' : 'Debit'} ₵${wmAmount || '0.00'}`}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

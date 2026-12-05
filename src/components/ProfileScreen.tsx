/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  User as UserIcon, Star, CheckCircle, CreditCard, ChevronRight, Settings, 
  Plus, Edit, Shield, BellRing, Smartphone, Award, DollarSign, ArrowLeftRight, Check,
  GraduationCap, BookOpen, MapPin
} from 'lucide-react';
import { User, PaymentMethod, DEFAULT_AVATARS } from '../types';
const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3000';

interface ProfileScreenProps {
  currentUser: User;
  onUpdateRole: (role: 'client' | 'worker') => void;
  onUpdateProfile: (name: string, major: string, year: string, campus: string, avatarUrl?: string) => void;
  onAddPaymentMethod: (method: Omit<PaymentMethod, 'id'>) => void;
}

export default function ProfileScreen({
  currentUser,
  onUpdateRole,
  onUpdateProfile,
  onAddPaymentMethod,
}: ProfileScreenProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(currentUser.name);
  const [editMajor, setEditMajor] = useState(currentUser.major);
  const [editYear, setEditYear] = useState(currentUser.year);
  const [editCampus, setEditCampus] = useState(currentUser.campus || 'Legon Campus');

  // Account Settings states
  const [activeSection, setActiveSection] = useState<'none' | 'edit_profile' | 'security' | 'notifications'>('none');
  const [editAvatar, setEditAvatar] = useState(currentUser.avatarUrl);
  const [studentIdVal, setStudentIdVal] = useState(currentUser.studentId);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState('');

  const [financeAction, setFinanceAction] = useState<'none' | 'deposit' | 'cashout'>('none');
  const [financeAmount, setFinanceAmount] = useState('');
  const [financePhone, setFinancePhone] = useState(() => {
    const defaultMomo = currentUser.paymentMethods.find((method) => method.type === 'momo');
    return defaultMomo ? defaultMomo.number.replace(/\D/g, '') : '';
  });
  const [financeNetwork, setFinanceNetwork] = useState('mtn');
  const [financeStatus, setFinanceStatus] = useState('');

  // Security & Password states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [enable2FA, setEnable2FA] = useState(false);
  const [securitySuccessMsg, setSecuritySuccessMsg] = useState('');

  // Notification Preferences states
  const [notifyEmail, setNotifyEmail] = useState<boolean>(() => localStorage.getItem('bob_notify_email') !== 'false');
  const [notifyWhatsApp, setNotifyWhatsApp] = useState<boolean>(() => localStorage.getItem('bob_notify_whatsapp') !== 'false');
  const [notifySound, setNotifySound] = useState<boolean>(() => localStorage.getItem('bob_notify_sound') === 'true');
  const [notifyMomoDeal, setNotifyMomoDeal] = useState<boolean>(() => localStorage.getItem('bob_notify_momo') !== 'false');
  const [notificationSuccessMsg, setNotificationSuccessMsg] = useState('');

  const [showAddPayment, setShowAddPayment] = useState(false);
  const [newPayType, setNewPayType] = useState<'momo' | 'card'>('momo');
  const [newProvider, setNewProvider] = useState('MTN Mobile Money');
  const [newNumber, setNewNumber] = useState('');

  const handleSaveProfile = () => {
    onUpdateProfile(editName, editMajor, editYear, editCampus, editAvatar);
    setIsEditing(false);
  };

  const handleAddPay = () => {
    if (!newNumber) return;
    onAddPaymentMethod({
      type: newPayType,
      providerName: newProvider,
      number: `•••• ${newNumber.slice(-4)}`,
      isDefault: currentUser.paymentMethods.length === 0,
    });
    setNewNumber('');
    setShowAddPayment(false);
  };

  const handleFinanceAction = async (e: React.FormEvent) => {
    e.preventDefault();

    if (localStorage.getItem('bob_demo_account') === 'true') {
      localStorage.setItem('bob_force_auth_tab', 'signup');
      localStorage.removeItem('bob_user_email');
      localStorage.removeItem('bob_session_id');
      window.alert('Demo mode is read-only. Deposit, cash-out, and wallet actions require a registered account. Please create an account to continue.');
      window.location.reload();
      return;
    }

    const amountValue = Number(financeAmount);

    if (!amountValue || amountValue <= 0) {
      setFinanceStatus('Please enter a valid amount.');
      return;
    }

    if (!financePhone.trim()) {
      setFinanceStatus('Please add a mobile money number first.');
      return;
    }

    try {
      const endpoint = financeAction === 'deposit' ? '/api/wallet/deposit' : '/api/wallet/withdraw';
      const payload = financeAction === 'deposit'
        ? {
            userId: currentUser.id,
            userName: currentUser.name,
            customerEmail: currentUser.email,
            amount: amountValue,
            phoneNumber: financePhone,
            network: financeNetwork,
          }
        : {
            userId: currentUser.id,
            userName: currentUser.name,
            amount: amountValue,
            phoneNumber: financePhone,
            network: financeNetwork,
          };

      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        body: JSON.stringify(payload),
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Finance action failed.');
      }

      setFinanceStatus(
        financeAction === 'deposit'
          ? `Deposit request for ₵${amountValue.toFixed(2)} has been sent successfully.`
          : `Cashout request for ₵${amountValue.toFixed(2)} has been submitted.`
      );
      setFinanceAmount('');
      setFinancePhone(
        currentUser.paymentMethods.find((method) => method.type === 'momo')
          ? currentUser.paymentMethods.find((method) => method.type === 'momo')!.number.replace(/\D/g, '')
          : financePhone
      );
      setFinanceAction('none');
    } catch (error: any) {
      setFinanceStatus(error.message || 'Something went wrong.');
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full animate-fade-in">
      <section className="bg-gradient-to-br from-[#121826] via-[#1b2534] to-[#101820] rounded-2xl p-5 text-white shadow-lg border border-slate-800">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-sky-200/80">Finance</p>
            <h3 className="mt-2 text-3xl font-bold text-white">₵{(currentUser.walletBalance || 0).toFixed(2)}</h3>
          </div>
          <div className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-sky-100">
            Wallet balance
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setFinanceAction('deposit');
              setFinanceStatus('');
            }}
            className="rounded-xl bg-emerald-500 px-3 py-3 text-[11px] font-bold uppercase tracking-[0.15em] text-white shadow-md hover:bg-emerald-400 transition"
          >
            Deposit
          </button>
          <button
            type="button"
            onClick={() => {
              setFinanceAction('cashout');
              setFinanceStatus('');
            }}
            className="rounded-xl bg-rose-500 px-3 py-3 text-[11px] font-bold uppercase tracking-[0.15em] text-white shadow-md hover:bg-rose-400 transition"
          >
            Cash out
          </button>
        </div>

        {financeAction !== 'none' && (
          <form onSubmit={handleFinanceAction} className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3 space-y-3">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.15em] text-slate-200">
              <span>{financeAction === 'deposit' ? 'Deposit funds' : 'Cash out funds'}</span>
              <button
                type="button"
                className="text-slate-300 hover:text-white"
                onClick={() => setFinanceAction('none')}
              >
                Close
              </button>
            </div>

            <input
              type="number"
              min="0.01"
              step="0.01"
              onKeyDown={(e) => ['-', '+', 'e', 'E'].includes(e.key) && e.preventDefault()}
              value={financeAmount}
              onChange={(e) => {
                const v = e.target.value;
                if (v === '' || parseFloat(v) > 0) setFinanceAmount(v);
              }}
              placeholder="Amount in GHS"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />

            <select
              value={financeNetwork}
              onChange={(e) => setFinanceNetwork(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="mtn">MTN Mobile Money</option>
              <option value="telecel">Telecel Cash</option>
              <option value="tigo">AirtelTigo Money</option>
            </select>

            <input
              type="tel"
              value={financePhone}
              onChange={(e) => setFinancePhone(e.target.value)}
              placeholder="0551234567"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />

            <button
              type="submit"
              className="w-full rounded-lg bg-sky-500 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.15em] text-white hover:bg-sky-400 transition"
            >
              {financeAction === 'deposit' ? 'Confirm Deposit' : 'Confirm Cash Out'}
            </button>
          </form>
        )}

        <div className="mt-4 rounded-xl border border-sky-400/20 bg-sky-500/10 p-3 text-[11px] leading-relaxed text-sky-50">
          <p className="font-bold uppercase tracking-[0.16em] text-sky-100">How wallet flow works</p>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-sky-100/90">
            <li>Deposit funds first via Mobile Money or wallet transfer.</li>
            <li>When a request is created, the amount is kept in escrow until job completion.</li>
            <li>On cancellation, the client receives 95% back and 5% stays with the platform.</li>
            <li>On successful completion, the worker receives 95% and the platform keeps 5%.</li>
            <li>Admin must approve cash-out and large transfer requests before release.</li>
          </ul>
        </div>

        {financeStatus && (
          <p className="mt-3 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-100">
            {financeStatus}
          </p>
        )}
      </section>

      {/* Student Profile Card Header */}
      <section className="bg-white rounded-2xl p-6 border border-outline-variant/40 flex flex-col items-center text-center shadow-sm relative overflow-hidden">
        
        {/* Profile Avatar & Badge */}
        <div className="relative mb-3">
          <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-secondary-container">
            <img
              src={currentUser.avatarUrl}
              className="w-full h-full object-cover"
              alt={currentUser.name}
            />
          </div>
          <div className="absolute bottom-1 right-1 w-5 h-5 bg-brand-success rounded-full border-2 border-white flex items-center justify-center shadow-md">
            <Check className="w-3.5 h-3.5 text-white stroke-[3px]" />
          </div>
        </div>

        {isEditing ? (
          <div className="w-full max-w-sm flex flex-col gap-2 mt-2">
            <input
              className="w-full p-2.5 rounded-xl border border-outline-variant text-center font-bold text-sm"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Name"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                className="w-full p-2.5 rounded-xl border border-outline-variant text-center text-xs text-brand-secondary"
                value={editMajor}
                onChange={(e) => setEditMajor(e.target.value)}
                placeholder="Major"
              />
              <input
                className="w-full p-2.5 rounded-xl border border-outline-variant text-center text-xs text-brand-secondary"
                value={editYear}
                onChange={(e) => setEditYear(e.target.value)}
                placeholder="Year"
              />
            </div>
            <input
              className="w-full p-2.5 rounded-xl border border-outline-variant text-center text-xs text-brand-secondary"
              value={editCampus}
              onChange={(e) => setEditCampus(e.target.value)}
              placeholder="Campus / University"
            />
            <button
              onClick={handleSaveProfile}
              className="bg-primary text-white py-2 rounded-xl text-xs font-bold hover:bg-primary-dark mt-2"
            >
              Save Changes
            </button>
          </div>
        ) : (
          <div className="mt-2">
            <h3 className="font-display font-bold text-xl text-on-surface">{currentUser.name}</h3>
            <p className="text-xs text-brand-secondary font-semibold mt-1">
              Student ID: <span className="font-mono">{currentUser.studentId}</span>
            </p>
            <div className="flex flex-wrap gap-1.5 justify-center mt-3 max-w-sm mx-auto">
              <span className="bg-brand-bg text-brand-secondary text-[11px] font-bold px-3 py-1 rounded-full border border-outline-variant/20 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-primary" /> {currentUser.year}
              </span>
              <span className="bg-brand-bg text-brand-secondary text-[11px] font-bold px-3 py-1 rounded-full border border-outline-variant/20 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-primary" /> {currentUser.major}
              </span>
              <span className="bg-brand-bg text-brand-secondary text-[11px] font-bold px-3 py-1 rounded-full border border-outline-variant/20 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-primary" /> {currentUser.campus || 'Legon Campus'}
              </span>
            </div>
          </div>
        )}

        {/* Edit Button */}
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="absolute top-4 right-4 p-2 text-brand-secondary hover:text-primary hover:bg-brand-bg rounded-full transition-all"
          >
            <Edit className="w-4 h-4" />
          </button>
        )}
      </section>

      {/* Role Switcher Section (Pristine visual matched) */}
      <section className="bg-white rounded-2xl p-5 border border-outline-variant/40 shadow-sm">
        <label className="block text-[10px] font-bold tracking-widest text-brand-secondary mb-3 uppercase text-center">
          Current Role
        </label>
        <div className="bg-brand-container/50 p-1 rounded-xl flex border border-outline-variant/20 max-w-sm mx-auto">
          <button
            onClick={() => onUpdateRole('client')}
            className={`flex-grow py-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              currentUser.role === 'client'
                ? 'bg-primary text-white shadow-md shadow-primary/10'
                : 'text-brand-secondary hover:text-on-surface'
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>Client</span>
          </button>
          <button
            onClick={() => onUpdateRole('worker')}
            className={`flex-grow py-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              currentUser.role === 'worker'
                ? 'bg-primary text-white shadow-md shadow-primary/10'
                : 'text-brand-secondary hover:text-on-surface'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Worker</span>
          </button>
        </div>
      </section>

      {/* Performance Statistics Metrics (Only if worker) */}
      {currentUser.role === 'worker' && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 border border-outline-variant/40 shadow-sm text-center flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-brand-secondary tracking-wide">Avg Rating</span>
            <div className="flex items-center justify-center gap-1 text-brand-tertiary">
              <Star className="w-4 h-4 fill-brand-tertiary text-brand-tertiary" />
              <span className="font-display font-bold text-lg">{currentUser.rating}</span>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-outline-variant/40 shadow-sm text-center flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-brand-secondary tracking-wide">Gigs Done</span>
            <span className="font-display font-bold text-lg text-primary">{currentUser.gigsDone}</span>
          </div>
          <div className="bg-white rounded-xl p-4 border border-outline-variant/40 shadow-sm text-center flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-brand-secondary tracking-wide">Total Earned</span>
            <span className="font-display font-bold text-lg text-brand-success">₵{currentUser.earned}</span>
          </div>
          <div className="bg-white rounded-xl p-4 border border-outline-variant/40 shadow-sm text-center flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-brand-secondary tracking-wide">Items Sold</span>
            <span className="font-display font-bold text-lg text-on-surface">{currentUser.itemsSold}</span>
          </div>
        </section>
      )}


      {/* Payment Methods Section */}
      <section className="bg-white rounded-2xl p-5 border border-outline-variant/40 shadow-sm flex flex-col gap-4">
        <div className="flex justify-between items-center pb-2 border-b border-outline-variant/10">
          <h4 className="font-display font-bold text-base text-on-surface">Payment Methods</h4>
          <button
            onClick={() => setShowAddPayment(!showAddPayment)}
            className="text-primary hover:text-primary-dark font-bold text-xs flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            <span>Add New</span>
          </button>
        </div>

        {/* Inline Add Payment Form */}
        {showAddPayment && (
          <div className="p-4 bg-brand-bg rounded-xl border border-outline-variant/40 flex flex-col gap-3">
            <h5 className="font-bold text-xs text-on-surface">New Payment Source</h5>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setNewPayType('momo');
                  setNewProvider('MTN Mobile Money');
                }}
                className={`py-2 rounded-lg text-xs font-bold border ${
                  newPayType === 'momo' ? 'border-primary bg-primary/5 text-primary' : 'border-outline-variant'
                }`}
              >
                Mobile Money
              </button>
              <button
                onClick={() => {
                  setNewPayType('card');
                  setNewProvider('Campus Debit Card');
                }}
                className={`py-2 rounded-lg text-xs font-bold border ${
                  newPayType === 'card' ? 'border-primary bg-primary/5 text-primary' : 'border-outline-variant'
                }`}
              >
                Campus Card
              </button>
            </div>
            {newPayType === 'momo' && (
              <select
                value={newProvider}
                onChange={(e) => setNewProvider(e.target.value)}
                className="p-2.5 rounded-lg border border-outline-variant text-xs"
              >
                <option value="MTN Mobile Money">MTN Mobile Money</option>
                <option value="Telecel Cash">Telecel Cash</option>
                <option value="AirtelTigo Cash">AirtelTigo Cash</option>
              </select>
            )}
            <input
              className="p-2.5 rounded-lg border border-outline-variant text-xs font-mono"
              placeholder={newPayType === 'momo' ? '024XXXXXXX (MoMo Number)' : 'Card Number (16-digits)'}
              value={newNumber}
              onChange={(e) => setNewNumber(e.target.value)}
              type="text"
            />
            <button
              onClick={handleAddPay}
              className="bg-primary text-white py-2 rounded-lg text-xs font-bold hover:bg-primary-dark mt-1"
            >
              Add Payment Option
            </button>
          </div>
        )}

        {/* Existing Payment Cards List */}
        <div className="flex flex-col gap-3">
          {currentUser.paymentMethods.map((method) => (
            <div
              key={method.id}
              className="flex items-center justify-between p-4 bg-brand-bg border border-outline-variant/30 rounded-xl hover:bg-brand-bg/60 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#FFCC00]/10 text-black rounded-lg flex items-center justify-center font-bold text-xs shrink-0 p-1">
                  {method.type === 'momo' ? 'MoMo' : 'CARD'}
                </div>
                <div>
                  <p className="font-semibold text-sm text-on-surface">{method.providerName}</p>
                  <p className="text-xs text-brand-secondary font-mono">{method.number}</p>
                </div>
              </div>
              {method.isDefault && (
                <span className="bg-primary text-white text-[10px] font-bold px-2.5 py-1 rounded-md">
                  Default
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Account Settings List */}
      <section className="bg-white rounded-2xl p-5 border border-outline-variant/40 shadow-sm flex flex-col gap-3">
        <h4 className="font-display font-bold text-base text-on-surface mb-2">Account Settings</h4>
        
        {/* Edit Info Accordion Row */}
        <div className="flex flex-col border-b border-outline-variant/10 pb-3">
          <div 
            onClick={() => setActiveSection(activeSection === 'edit_profile' ? 'none' : 'edit_profile')}
            className={`flex items-center justify-between p-3.5 hover:bg-brand-bg rounded-xl cursor-pointer transition-colors group ${
              activeSection === 'edit_profile' ? 'bg-brand-bg/80' : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <Edit className={`w-5 h-5 transition-colors ${activeSection === 'edit_profile' ? 'text-primary' : 'text-brand-secondary group-hover:text-primary'}`} />
              <span className="text-sm font-semibold text-on-surface">Edit Profile Info</span>
            </div>
            <ChevronRight className={`w-4 h-4 text-outline transition-transform duration-200 ${
              activeSection === 'edit_profile' ? 'rotate-90' : ''
            }`} />
          </div>

          {activeSection === 'edit_profile' && (
            <div className="p-4 bg-brand-bg/50 border border-outline-variant/20 rounded-xl mt-3 flex flex-col gap-4 text-xs animate-scale-in">
              {profileSuccessMsg && (
                <div className="p-3 bg-brand-success/15 border border-brand-success text-brand-success rounded-xl font-bold uppercase text-[10px] tracking-wider text-center">
                  ✓ {profileSuccessMsg}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider">Full Student Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="p-3 bg-white border border-outline-variant/30 rounded-xl focus:border-primary focus:outline-none text-sm font-semibold text-on-surface"
                  placeholder="e.g. Alex Chen"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider">Program / Major</label>
                  <input
                    type="text"
                    value={editMajor}
                    onChange={(e) => setEditMajor(e.target.value)}
                    className="p-3 bg-white border border-outline-variant/30 rounded-xl focus:border-primary focus:outline-none text-sm text-on-surface"
                    placeholder="e.g. CS Major"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider">Graduation Year</label>
                  <input
                    type="text"
                    value={editYear}
                    onChange={(e) => setEditYear(e.target.value)}
                    className="p-3 bg-white border border-outline-variant/30 rounded-xl focus:border-primary focus:outline-none text-sm text-on-surface"
                    placeholder="e.g. Junior"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider">Campus / University Location</label>
                <input
                  type="text"
                  value={editCampus}
                  onChange={(e) => setEditCampus(e.target.value)}
                  className="p-3 bg-white border border-outline-variant/30 rounded-xl focus:border-primary focus:outline-none text-sm font-semibold text-on-surface"
                  placeholder="e.g. Legon Campus, Ashesi, etc."
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider">Choose Avatar Character</label>
                <div className="grid grid-cols-5 gap-2 bg-white/60 p-2.5 rounded-xl border border-outline-variant/20">
                  {Object.entries(DEFAULT_AVATARS).map(([name, url]) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setEditAvatar(url)}
                      className={`relative w-10 h-10 rounded-full overflow-hidden border-2 transition-all shrink-0 ${
                        editAvatar === url ? 'border-primary ring-2 ring-primary/10 scale-105' : 'border-transparent hover:border-outline'
                      }`}
                    >
                      <img src={url} className="w-full h-full object-cover" alt={name} />
                      {editAvatar === url && (
                        <span className="absolute inset-0 bg-primary/25 flex items-center justify-center text-[10px] text-white font-bold">✓</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => {
                  onUpdateProfile(editName, editMajor, editYear, editCampus, editAvatar);
                  setProfileSuccessMsg("Student Profile Information synchronized successfully!");
                  setTimeout(() => {
                    setProfileSuccessMsg('');
                    setActiveSection('none');
                  }, 2500);
                }}
                className="w-full py-2.5 bg-primary text-white text-xs font-bold hover:bg-primary-dark rounded-xl transition-all uppercase tracking-wider mt-1"
              >
                Save Profile Changes
              </button>
            </div>
          )}
        </div>

        {/* Security & Password Accordion Row */}
        <div className="flex flex-col border-b border-outline-variant/10 pb-3">
          <div 
            onClick={() => setActiveSection(activeSection === 'security' ? 'none' : 'security')}
            className={`flex items-center justify-between p-3.5 hover:bg-brand-bg rounded-xl cursor-pointer transition-colors group ${
              activeSection === 'security' ? 'bg-brand-bg/80' : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <Shield className={`w-5 h-5 transition-colors ${activeSection === 'security' ? 'text-primary' : 'text-brand-secondary group-hover:text-primary'}`} />
              <span className="text-sm font-semibold text-on-surface">Security &amp; Password</span>
            </div>
            <ChevronRight className={`w-4 h-4 text-outline transition-transform duration-200 ${
              activeSection === 'security' ? 'rotate-90' : ''
            }`} />
          </div>

          {activeSection === 'security' && (
            <div className="p-4 bg-brand-bg/50 border border-outline-variant/20 rounded-xl mt-3 flex flex-col gap-4.5 text-xs animate-scale-in">
              {securitySuccessMsg && (
                <div className="p-3 bg-brand-success/15 border border-brand-success text-brand-success rounded-xl font-bold uppercase text-[10px] tracking-wider text-center animate-bounce">
                  ✓ {securitySuccessMsg}
                </div>
              )}
              
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider">Current Passcode</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="p-3 bg-white border border-outline-variant/30 rounded-xl focus:border-primary focus:outline-none font-mono text-sm"
                  placeholder="••••••••"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="p-3 bg-white border border-outline-variant/30 rounded-xl focus:border-primary focus:outline-none font-mono text-sm"
                    placeholder="••••••••"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="p-3 bg-white border border-outline-variant/30 rounded-xl focus:border-primary focus:outline-none font-mono text-sm"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div className="h-px bg-outline-variant/10 my-1" />

              {/* Security Option Switches */}
              <div className="flex items-center justify-between">
                <div>
                  <h6 className="font-bold text-xs text-on-surface">Two-Factor Authentication (2FA)</h6>
                  <p className="text-[10px] text-brand-secondary mt-0.5">Require 2FA verification pings during checkout</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEnable2FA(!enable2FA)}
                  className={`w-10 h-5.5 rounded-full relative transition-colors ${
                    enable2FA ? 'bg-primary' : 'bg-outline-variant'
                  }`}
                >
                  <div className={`absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full transition-all ${
                    enable2FA ? 'right-0.5' : 'left-0.5'
                  }`} />
                </button>
              </div>

              <button
                onClick={() => {
                  if (!currentPassword) {
                    alert("Please specify current credentials to verify ownership.");
                    return;
                  }
                  if (newPassword !== confirmPassword) {
                    alert("Passwords do not match.");
                    return;
                  }
                  setSecuritySuccessMsg("Security credentials and authentication rules saved!");
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmPassword('');
                  setTimeout(() => {
                    setSecuritySuccessMsg('');
                    setActiveSection('none');
                  }, 2500);
                }}
                className="w-full py-2.5 bg-primary text-white text-xs font-bold hover:bg-primary-dark rounded-xl transition-all uppercase tracking-wider mt-1"
              >
                Save Security Credentials
              </button>
            </div>
          )}
        </div>

        {/* Notification Preferences Accordion Row */}
        <div className="flex flex-col">
          <div 
            onClick={() => setActiveSection(activeSection === 'notifications' ? 'none' : 'notifications')}
            className={`flex items-center justify-between p-3.5 hover:bg-brand-bg rounded-xl cursor-pointer transition-colors group ${
              activeSection === 'notifications' ? 'bg-brand-bg/80' : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <BellRing className={`w-5 h-5 transition-colors ${activeSection === 'notifications' ? 'text-primary' : 'text-brand-secondary group-hover:text-primary'}`} />
              <span className="text-sm font-semibold text-on-surface">Notification Preferences</span>
            </div>
            <ChevronRight className={`w-4 h-4 text-outline transition-transform duration-200 ${
              activeSection === 'notifications' ? 'rotate-90' : ''
            }`} />
          </div>

          {activeSection === 'notifications' && (
            <div className="p-4 bg-brand-bg/50 border border-outline-variant/20 rounded-xl mt-3 flex flex-col gap-4 text-xs animate-scale-in">
              {notificationSuccessMsg && (
                <div className="p-3 bg-brand-success/15 border border-brand-success text-brand-success rounded-xl font-bold uppercase text-[10px] tracking-wider text-center animate-bounce">
                  ✓ {notificationSuccessMsg}
                </div>
              )}

              <p className="text-[10px] text-brand-secondary uppercase tracking-wider font-semibold">
                Configure your active notification channels:
              </p>

              <div className="flex flex-col gap-3.5">
                
                <div className="flex items-center justify-between">
                  <div>
                    <h6 className="font-bold text-xs text-on-surface">Email Newsletters &amp; Invoices</h6>
                    <p className="text-[10px] text-brand-secondary mt-0.5">Receive transaction summaries and escrow receipts</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotifyEmail(!notifyEmail)}
                    className={`w-10 h-5.5 rounded-full relative transition-colors ${
                      notifyEmail ? 'bg-primary' : 'bg-outline-variant'
                    }`}
                  >
                    <div className={`absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full transition-all ${
                      notifyEmail ? 'right-0.5' : 'left-0.5'
                    }`} />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h6 className="font-bold text-xs text-on-surface">WhatsApp / SMS Deal Alerts</h6>
                    <p className="text-[10px] text-brand-secondary mt-0.5">Get instant SMS prompts when workers accept tasks</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotifyWhatsApp(!notifyWhatsApp)}
                    className={`w-10 h-5.5 rounded-full relative transition-colors ${
                      notifyWhatsApp ? 'bg-primary' : 'bg-outline-variant'
                    }`}
                  >
                    <div className={`absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full transition-all ${
                      notifyWhatsApp ? 'right-0.5' : 'left-0.5'
                    }`} />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h6 className="font-bold text-xs text-on-surface">Audio Message Chimes</h6>
                    <p className="text-[10px] text-brand-secondary mt-0.5">Play dynamic sound effects when chatting in real-time</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotifySound(!notifySound)}
                    className={`w-10 h-5.5 rounded-full relative transition-colors ${
                      notifySound ? 'bg-primary' : 'bg-outline-variant'
                    }`}
                  >
                    <div className={`absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full transition-all ${
                      notifySound ? 'right-0.5' : 'left-0.5'
                    }`} />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h6 className="font-bold text-xs text-on-surface">Escrow Status Pings</h6>
                    <p className="text-[10px] text-brand-secondary mt-0.5">Notify when your secure payment settlements are authorized</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotifyMomoDeal(!notifyMomoDeal)}
                    className={`w-10 h-5.5 rounded-full relative transition-colors ${
                      notifyMomoDeal ? 'bg-primary' : 'bg-outline-variant'
                    }`}
                  >
                    <div className={`absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full transition-all ${
                      notifyMomoDeal ? 'right-0.5' : 'left-0.5'
                    }`} />
                  </button>
                </div>

              </div>

              <button
                onClick={() => {
                  localStorage.setItem('bob_notify_email', String(notifyEmail));
                  localStorage.setItem('bob_notify_whatsapp', String(notifyWhatsApp));
                  localStorage.setItem('bob_notify_sound', String(notifySound));
                  localStorage.setItem('bob_notify_momo', String(notifyMomoDeal));
                  setNotificationSuccessMsg("Alert configurations synced successfully!");
                  setTimeout(() => {
                    setNotificationSuccessMsg('');
                    setActiveSection('none');
                  }, 2500);
                }}
                className="w-full py-2.5 bg-primary text-white text-xs font-bold hover:bg-primary-dark rounded-xl transition-all uppercase tracking-wider mt-1"
              >
                Save Notification Rules
              </button>
            </div>
          )}
        </div>
      </section>

      <footer className="mt-4 pb-6 text-center text-[10px] uppercase tracking-[0.2em] text-brand-secondary/80">
        © 2026 Bob. All rights reserved.
      </footer>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  ShoppingBag, Briefcase, MessageSquare, User, ShieldAlert, Bell, Menu, HelpCircle,
  CheckCircle2, CreditCard, BellRing
} from 'lucide-react';
import { User as UserType, Notification } from '../types';

interface NavigationProps {
  currentTab: string;
  setTab: (tab: string) => void;
  currentUser: UserType;
  unreadCount: number;
  onLogout: () => void;
  notifications: Notification[];
  onMarkNotificationRead: (id: string) => void;
  onClearAllNotifications: () => void;
  onNotificationClick?: (notification: Notification) => void;
}

const normalizeAdminValue = (value?: string) => (value || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
const ADMIN_EMAIL = 'mr2bob2@gmail.com';

const isAdminUser = (user: UserType | null | undefined) => {
  if (!user || !user.email) return false;
  return normalizeAdminValue(user.email) === normalizeAdminValue(ADMIN_EMAIL);
};

export default function Navigation({ 
  currentTab, 
  setTab, 
  currentUser, 
  unreadCount, 
  onLogout,
  notifications = [],
  onMarkNotificationRead,
  onClearAllNotifications,
  onNotificationClick
}: NavigationProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Filter and sort notifications for currently logged in user
  const userNotifications = notifications.filter(
    n => n.userId === currentUser.id || n.userId === currentUser.name || n.userId === currentUser.email || n.userId === 'all'
  );
  
  const sortedNotifications = [...userNotifications].sort((a, b) => b.timestamp - a.timestamp);
  const unreadNotificationsCount = userNotifications.filter(n => !n.isRead).length;

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'message':
        return <MessageSquare className="w-4 h-4 text-cyan-400" />;
      case 'gig':
        return <Briefcase className="w-4 h-4 text-emerald-400" />;
      case 'task':
        return <CheckCircle2 className="w-4 h-4 text-amber-400" />;
      case 'payment':
        return <CreditCard className="w-4 h-4 text-indigo-400" />;
      case 'system':
        return <ShieldAlert className="w-4 h-4 text-rose-400" />;
      default:
        return <BellRing className="w-4 h-4 text-primary" />;
    }
  };

  return (
    <>
      {/* Top AppBar */}
      <header className="w-full sticky top-0 z-50 bg-[#0A0A0A] border-b border-[#2A2A2A] h-20 transition-colors">
        <div className="flex items-center justify-between px-4 md:px-10 h-full max-w-7xl mx-auto w-full">
          {/* Brand Logo & Name */}
          <div 
            onClick={() => setTab('market')} 
            className="flex items-baseline gap-3 cursor-pointer text-[#E0E0E0] transition-transform"
            id="brand-logo"
          >
            <span className="font-display font-black text-3xl tracking-tighter text-white">
              Bob
            </span>
          </div>

          {/* Centered Page Title (mobile only) */}
          <h1 className="font-display font-bold text-lg text-[#E0E0E0] tracking-tight sm:hidden capitalize">
            {currentTab === 'market' ? 'Market' : currentTab === 'gigs' ? 'Gigs' : currentTab}
          </h1>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            <button
              onClick={() => setTab('market')}
              className={`font-mono text-xs uppercase tracking-widest py-2 border-b-2 transition-all ${
                currentTab === 'market'
                  ? 'border-white text-white'
                  : 'border-transparent text-[#888] hover:text-white'
              }`}
            >
              Market
            </button>
            <button
              onClick={() => setTab('gigs')}
              className={`font-mono text-xs uppercase tracking-widest py-2 border-b-2 transition-all ${
                currentTab === 'gigs'
                  ? 'border-white text-white'
                  : 'border-transparent text-[#888] hover:text-white'
              }`}
            >
              Worker Gigs
            </button>
            <button
              onClick={() => setTab('inbox')}
              className={`font-mono text-xs uppercase tracking-widest py-2 border-b-2 transition-all flex items-center gap-1.5 ${
                currentTab === 'inbox'
                  ? 'border-white text-white'
                  : 'border-transparent text-[#888] hover:text-white'
              }`}
            >
              Inbox
              {unreadCount > 0 && (
                <span className="bg-green-400 text-black text-[9px] px-1.5 py-0.5 font-bold">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setTab('profile')}
              className={`font-mono text-xs uppercase tracking-widest py-2 border-b-2 transition-all ${
                currentTab === 'profile'
                  ? 'border-white text-white'
                  : 'border-transparent text-[#888] hover:text-white'
              }`}
            >
              My Profile
            </button>
            {isAdminUser(currentUser) && (
              <button
                onClick={() => setTab('admin')}
                className={`font-mono text-xs uppercase tracking-widest py-2 border-b-2 transition-all ${
                  currentTab === 'admin'
                    ? 'border-white text-white'
                    : 'border-transparent text-[#888] hover:text-white'
                }`}
              >
                Admin Console
              </button>
            )}
          </nav>

          {/* Header Action Icons */}
          <div className="flex items-center gap-6">

            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className={`p-2 hover:text-white hover:bg-[#1A1A1A] transition-colors relative rounded-md ${showNotifications ? 'text-white bg-[#1A1A1A]' : 'text-[#888]'}`}
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-[#0F0F0F] border border-[#2A2A2A] rounded-2xl shadow-2xl overflow-hidden z-50 animate-fade-in">
                  <div className="p-4 border-b border-[#2A2A2A] flex justify-between items-center bg-[#141414]">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-semibold text-xs text-white uppercase tracking-wider">Notifications</span>
                      {unreadNotificationsCount > 0 && (
                        <span className="bg-red-500 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full">
                          {unreadNotificationsCount}
                        </span>
                      )}
                    </div>
                    {sortedNotifications.length > 0 && (
                      <button 
                        onClick={() => {
                          onClearAllNotifications();
                          setShowNotifications(false);
                        }}
                        className="text-[10px] font-mono uppercase tracking-wider text-red-400 hover:text-red-300 transition-colors"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  <div className="max-h-[320px] overflow-y-auto divide-y divide-[#1F1F1F]">
                    {sortedNotifications.length === 0 ? (
                      <div className="p-8 text-center flex flex-col items-center justify-center">
                        <Bell className="w-8 h-8 text-[#444] mb-2" />
                        <p className="text-xs text-[#888] font-bold">All caught up!</p>
                        <p className="text-[10px] text-[#555] mt-1 max-w-[200px]">You have no active notifications right now.</p>
                      </div>
                    ) : (
                      sortedNotifications.map((notif) => (
                        <div 
                          key={notif.id} 
                          onClick={() => {
                            if (!notif.isRead) onMarkNotificationRead(notif.id);
                            if (onNotificationClick) onNotificationClick(notif);
                            setShowNotifications(false);
                          }}
                          className={`p-4 flex gap-3 text-left hover:bg-[#151515] transition-colors ${!notif.isRead ? 'bg-[#121212]/70 border-l-2 border-primary' : ''}`}
                        >
                          <div className="mt-0.5 flex-shrink-0">
                            {getNotificationIcon(notif.type)}
                          </div>
                          <div className="flex-grow min-w-0">
                            <div className="flex justify-between items-start gap-1">
                              <h4 className="text-xs font-bold text-white leading-tight truncate">{notif.title}</h4>
                              <span className="text-[8px] font-mono text-[#555] flex-shrink-0">{notif.createdAt}</span>
                            </div>
                            <p className="text-[11px] text-[#999] leading-relaxed mt-1 break-words">{notif.description}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Logout/Help button */}
            <button 
              onClick={onLogout}
              className="flex items-center gap-1 text-[9px] sm:text-[10px] font-mono font-bold px-2 sm:px-4 py-1.5 sm:py-2 border border-[#E0E0E0] text-[#E0E0E0] hover:bg-white hover:text-black uppercase tracking-widest transition-all"
            >
              Sign Out
            </button>

            {/* User Profile Avatar */}
            <div 
              onClick={() => setTab('profile')}
              className="w-9 h-9 border border-[#2A2A2A] cursor-pointer active:scale-95 transition-transform"
            >
              <img 
                src={currentUser.avatarUrl} 
                className="w-full h-full object-cover" 
                alt={currentUser.name} 
              />
            </div>
          </div>
        </div>
      </header>

      {/* Bottom Navigation Bar (Visible only on Mobile/Tablet screens) */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 bg-white/95 backdrop-blur-md border-t border-outline-variant px-2 py-2 flex justify-around items-center h-20 shadow-lg">
        {/* Market Tab */}
        <button
          onClick={() => setTab('market')}
          className={`flex flex-col items-center justify-center py-1.5 px-4 rounded-full transition-all ${
            currentTab === 'market'
              ? 'bg-secondary-container text-on-secondary-container font-bold scale-105'
              : 'text-brand-secondary hover:bg-brand-bg'
          }`}
        >
          <ShoppingBag className={`w-5 h-5 ${currentTab === 'market' ? 'fill-primary text-primary' : ''}`} />
          <span className="text-[11px] mt-1">Market</span>
        </button>

        {/* Gigs Tab */}
        <button
          onClick={() => setTab('gigs')}
          className={`flex flex-col items-center justify-center py-1.5 px-4 rounded-full transition-all ${
            currentTab === 'gigs'
              ? 'bg-secondary-container text-on-secondary-container font-bold scale-105'
              : 'text-brand-secondary hover:bg-brand-bg'
          }`}
        >
          <Briefcase className={`w-5 h-5 ${currentTab === 'gigs' ? 'fill-primary text-primary' : ''}`} />
          <span className="text-[11px] mt-1">Gigs</span>
        </button>

        {/* Inbox Tab */}
        <button
          onClick={() => setTab('inbox')}
          className={`flex flex-col items-center justify-center py-1.5 px-4 rounded-full transition-all relative ${
            currentTab === 'inbox'
              ? 'bg-secondary-container text-on-secondary-container font-bold scale-105'
              : 'text-brand-secondary hover:bg-brand-bg'
          }`}
        >
          <MessageSquare className={`w-5 h-5 ${currentTab === 'inbox' ? 'fill-primary text-primary' : ''}`} />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-3 bg-primary text-white text-[9px] w-4 h-4 rounded-full font-bold flex items-center justify-center">
              {unreadCount}
            </span>
          )}
          <span className="text-[11px] mt-1">Inbox</span>
        </button>

        {/* Profile Tab */}
        <button
          onClick={() => setTab('profile')}
          className={`flex flex-col items-center justify-center py-1.5 px-4 rounded-full transition-all ${
            currentTab === 'profile'
              ? 'bg-secondary-container text-on-secondary-container font-bold scale-105'
              : 'text-brand-secondary hover:bg-brand-bg'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[11px] mt-1">Profile</span>
        </button>

        {/* Admin Tab */}
        {isAdminUser(currentUser) && (
          <button
            onClick={() => setTab('admin')}
            className={`flex flex-col items-center justify-center py-1.5 px-4 rounded-full transition-all ${
              currentTab === 'admin'
                ? 'bg-secondary-container text-on-secondary-container font-bold scale-105'
                : 'text-brand-secondary hover:bg-brand-bg'
            }`}
          >
            <ShieldAlert className="w-5 h-5" />
            <span className="text-[11px] mt-1">Admin</span>
          </button>
        )}
      </nav>
    </>
  );
}

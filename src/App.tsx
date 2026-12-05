/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ShieldAlert } from 'lucide-react';
import {
  INITIAL_USER, INITIAL_LISTINGS, INITIAL_REQUESTS, INITIAL_TASKS,
  INITIAL_CONVERSATIONS, INITIAL_MESSAGES, INITIAL_ADMIN_STATS, INITIAL_SYSTEM_ALERTS,
  INITIAL_BOOKINGS,
  User, Listing, Request, Task, Conversation, Message, AdminStats, SystemAlert, PaymentMethod,
  Notification, Booking
} from './types';
import { bookingsApi, messagingApi, authApi } from './lib/api';
import { useAuth } from './contexts/AuthContext';
import Navigation from './components/Navigation';
import MarketScreen from './components/MarketScreen';
import GigsScreen from './components/GigsScreen';
import InboxScreen from './components/InboxScreen';
import ProfileScreen from './components/ProfileScreen';
import AdminScreen from './components/AdminScreen';
import AuthScreen from './components/AuthScreen';
import PostRequestModal from './components/PostRequestModal';
import PostServiceModal from './components/PostServiceModal';
import CheckoutModal from './components/CheckoutModal';
import BookingConfirmedModal from './components/BookingConfirmedModal';
import ApplyGigModal from './components/ApplyGigModal';
import { calcPayout } from './lib/fees';
import { getSocket } from './lib/socket';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const normalizeAdminValue = (value?: string) => (value || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
const ADMIN_EMAIL = 'mr2bob2@gmail.com';

const isAdminUser = (user: Partial<User> | null | undefined) => {
  if (!user || !user.email) return false;
  return normalizeAdminValue(user.email) === normalizeAdminValue(ADMIN_EMAIL);
};

async function apiFetch<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || body.message || `Request failed: ${res.status}`);
  }
  return res.json();
}

export default function App() {
  const { user: authUser, loading: authLoading, logout: authLogout, refreshUser } = useAuth();

  // Convert AuthContext user to app User type
  const [user, setUser] = useState<User>(INITIAL_USER);

  const [currentTab, setTab] = useState<'market' | 'gigs' | 'inbox' | 'profile' | 'admin'>('market');

  const [listings, setListings] = useState<Listing[]>(INITIAL_LISTINGS);
  const [requests, setRequests] = useState<Request[]>(INITIAL_REQUESTS);
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [conversations, setConversations] = useState<Conversation[]>(INITIAL_CONVERSATIONS);
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [adminStats, setAdminStats] = useState<AdminStats>(INITIAL_ADMIN_STATS);
  const [systemAlerts, setSystemAlerts] = useState<SystemAlert[]>(INITIAL_SYSTEM_ALERTS);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);

  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isConfirmedOpen, setIsConfirmedOpen] = useState(false);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);

  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [selectedGigForApply, setSelectedGigForApply] = useState<Request | null>(null);
  const [adminSection, setAdminSection] = useState<'overview' | 'escrow' | 'wallet_approvals' | 'wallet_manager'>('overview');

  const [confirmedTotalPaid, setConfirmedTotalPaid] = useState(0);
  const [confirmedPayMethod, setConfirmedPayMethod] = useState('');

  // Sync authUser -> app user shape
  useEffect(() => {
    if (authUser) {
      setUser(prev => ({
        ...INITIAL_USER,
        ...prev,
        id: authUser.id,
        email: authUser.email,
        name: authUser.name,
        avatarUrl: authUser.avatarUrl || prev.avatarUrl,
        role: (authUser.role?.toLowerCase() as any) || 'client',
        isVerified: authUser.isVerified,
        walletBalance: Number(authUser.walletBalance) || 0,
        studentId: authUser.studentId || '',
        major: authUser.major || '',
        year: authUser.year || '',
      }));
    } else {
      setUser(INITIAL_USER);
    }
  }, [authUser]);

  // Check for Google OAuth success on page load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('auth_success') === '1') {
      // Session cookie is set — refresh auth state
      refreshUser();
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Load data from API when authenticated
  const loadData = useCallback(async () => {
    if (!authUser) return;
    try {
      const [listingsRes, requestsRes, bookingsRes, tasksRes, convsRes] = await Promise.allSettled([
        apiFetch('/api/bookings/listings'),
        apiFetch('/api/bookings/requests'),
        apiFetch('/api/bookings/bookings?role=client'),
        apiFetch('/api/bookings/tasks?role=client'),
        apiFetch('/api/messaging/conversations'),
      ]);

      if (listingsRes.status === 'fulfilled') setListings(listingsRes.value.listings || []);
      if (requestsRes.status === 'fulfilled') setRequests(requestsRes.value.requests || []);
      if (bookingsRes.status === 'fulfilled') setBookings(bookingsRes.value.bookings || []);
      if (tasksRes.status === 'fulfilled') setTasks(tasksRes.value.tasks || []);
      if (convsRes.status === 'fulfilled') setConversations(convsRes.value.conversations || []);
    } catch (err) {
      console.error('[App] Data load error:', err);
    }
  }, [authUser]);

  useEffect(() => {
    if (authUser) {
      loadData();
    }
  }, [authUser, loadData]);

  // Socket.io for real-time messaging
  useEffect(() => {
    if (!authUser) return;
    const socket = getSocket();
    socket.emit('join_user', authUser.id);

    socket.on('new_message', (msg: Message) => {
      setMessages(prev => {
        if (prev.find(m => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      setConversations(prev =>
        prev.map(c =>
          c.id === msg.conversationId
            ? { ...c, lastMessageText: msg.text || msg.content, lastMessageTime: 'Just now', isUnread: msg.senderId !== authUser.id }
            : c
        )
      );
    });

    return () => {
      socket.off('new_message');
    };
  }, [authUser]);

  // Load messages when a conversation is selected
  useEffect(() => {
    if (!selectedConversationId) return;
    apiFetch(`/api/messaging/conversations/${selectedConversationId}`)
      .then(res => {
        if (res.conversation?.messages) {
          setMessages(prev => {
            const existing = new Set(prev.map((m: Message) => m.id));
            const fresh = res.conversation.messages.filter((m: Message) => !existing.has(m.id));
            return [...prev, ...fresh];
          });
        }
      })
      .catch(console.error);
  }, [selectedConversationId]);

  const isAuthenticated = !!authUser;

  // ─── Handlers ────────────────────────────────────────────────────────────

  const handleLogin = (_name: string, _email: string) => {
    // AuthContext already refreshes user; this is called from AuthScreen on success
    refreshUser();
  };

  const handleLogout = async () => {
    await authLogout();
    setUser(INITIAL_USER);
    setListings(INITIAL_LISTINGS);
    setRequests(INITIAL_REQUESTS);
    setTasks(INITIAL_TASKS);
    setConversations(INITIAL_CONVERSATIONS);
    setMessages(INITIAL_MESSAGES);
    setBookings(INITIAL_BOOKINGS);
    setSelectedConversationId(null);
  };

  const protectCriticalAction = (actionName: string) => {
    const isDemo = user.email === 'demo@bob.local' || localStorage.getItem('bob_demo_account') === 'true';
    if (!isDemo) return false;
    localStorage.setItem('bob_force_auth_tab', 'signup');
    window.alert(`${actionName} is reserved for registered users. Please create an account to continue.`);
    handleLogout();
    return true;
  };

  const createNotification = async (
    _userId: string,
    title: string,
    description: string,
    type: 'message' | 'gig' | 'task' | 'payment' | 'system'
  ) => {
    // Local-only notification (server pushes via socket in production)
    const newNotif: Notification = {
      id: `notif_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      userId: _userId,
      title,
      description,
      type,
      isRead: false,
      createdAt: 'Just now',
      timestamp: Date.now(),
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
  };

  const handleClearAllNotifications = () => {
    setNotifications([]);
  };

  const handleNotificationClick = (notif: Notification) => {
    const title = notif.title || '';
    const desc = notif.description || '';
    const textToSearch = `${title} ${desc}`.toLowerCase();
    const isAdmin = isAdminUser(user);

    if (isAdmin) {
      if (textToSearch.includes('approval') || textToSearch.includes('withdraw') || textToSearch.includes('transfer') || textToSearch.includes('pending')) {
        setAdminSection('wallet_approvals');
        setTab('admin');
        return;
      }
      if (textToSearch.includes('escrow') || textToSearch.includes('dispute') || textToSearch.includes('release')) {
        setAdminSection('escrow');
        setTab('admin');
        return;
      }
      setTab('admin');
      return;
    }

    const foundConv = conversations.find(c => {
      const name = c.partnerName?.toLowerCase() || '';
      return name.length > 3 && textToSearch.includes(name);
    });

    if (foundConv) {
      handleSelectConversation(foundConv.id);
      setTab('inbox');
      return;
    }

    if (notif.type === 'message') setTab('inbox');
    else if (notif.type === 'payment') setTab('profile');
    else if (notif.type === 'gig' || notif.type === 'task') setTab(user.role === 'worker' ? 'gigs' : 'inbox');
    else setTab('market');
  };

  // ─── Client actions ───────────────────────────────────────────────────────

  const handleCreateRequest = async (req: Omit<Request, 'id' | 'clientName' | 'clientAvatar' | 'isCompleted' | 'createdAt'>) => {
    if (protectCriticalAction('Creating a service request')) return;
    try {
      const res = await bookingsApi.createRequest({
        title: req.title,
        description: req.description,
        budget: req.budget,
        category: req.category,
      });
      if (res.error) throw new Error(res.error);
      await loadData();
    } catch (err: any) {
      throw new Error(err.message);
    }
  };

  const handleOrderService = (listing: Listing) => {
    setSelectedListing(listing);
    setIsCheckoutOpen(true);
  };

  const handleConfirmBooking = async (listing: Listing, totalPaid: number, paymentMethod: string) => {
    setConfirmedTotalPaid(totalPaid);
    setConfirmedPayMethod(paymentMethod);
    setIsCheckoutOpen(false);
    setIsConfirmedOpen(true);

    try {
      const idempotencyKey = `book_${Date.now()}_${listing.id}`;
      await bookingsApi.createBooking({
        listingId: listing.id,
        amount: totalPaid,
        paymentMethod,
        idempotencyKey,
      });

      // Open or create a conversation with the provider
      const convRes = await messagingApi.getOrCreateConversation(listing.providerId, listing.providerName);
      if (!convRes.error && (convRes.data as any)?.conversation) {
        const conv = (convRes.data as any).conversation;
        await messagingApi.sendMessage(conv.id, `Hi! I just booked your service "${listing.title}". Let's coordinate.`);
        setSelectedConversationId(conv.id);
      }

      await loadData();
      await createNotification(listing.providerId, 'New Service Booking', `${user.name} booked "${listing.title}" for ₵${totalPaid.toFixed(2)}.`, 'payment');
    } catch (err) {
      console.error('[App] Booking error:', err);
    }
  };

  // ─── Worker actions ───────────────────────────────────────────────────────

  const handleCreateService = async (service: Omit<Listing, 'id' | 'providerId' | 'providerName' | 'providerAvatar' | 'providerRating' | 'isVerified'>) => {
    try {
      const res = await bookingsApi.createListing({
        title: service.title,
        description: service.description,
        price: service.price,
        category: service.category,
        tags: (service as any).tags || [],
      });
      if (res.error) throw new Error(res.error);
      await loadData();
    } catch (err: any) {
      throw new Error(err.message);
    }
  };

  const handleOpenApplyModal = (gig: Request) => {
    setSelectedGigForApply(gig);
    setIsApplyModalOpen(true);
  };

  const handleConfirmApply = async (gig: Request, note: string) => {
    try {
      await bookingsApi.acceptRequest(gig.id);

      const convRes = await messagingApi.getOrCreateConversation(
        gig.clientId || gig.clientName,
        gig.clientName
      );
      if (!convRes.error && (convRes.data as any)?.conversation) {
        const conv = (convRes.data as any).conversation;
        const greeting = note.trim() || `Hey ${gig.clientName}! I've accepted your gig "${gig.title}". Starting now!`;
        await messagingApi.sendMessage(conv.id, greeting);
        setSelectedConversationId(conv.id);
      }

      await loadData();
      await createNotification(gig.clientName, 'Gig Claimed!', `${user.name} accepted your gig "${gig.title}".`, 'gig');
    } catch (err: any) {
      console.error('[App] Apply error:', err);
    }
  };

  const handleOpenChatForGig = async (gig: Request) => {
    try {
      const convRes = await messagingApi.getOrCreateConversation(
        gig.clientId || gig.clientName,
        gig.clientName
      );
      if (!convRes.error && (convRes.data as any)?.conversation) {
        setSelectedConversationId((convRes.data as any).conversation.id);
      }
      setTab('inbox');
    } catch (err) {
      console.error('[App] Chat open error:', err);
    }
  };

  const handleCompleteTask = async (taskId: string, confirmedBy: 'worker' | 'client' = 'worker') => {
    try {
      const res = await bookingsApi.completeTask(taskId);
      if (res.error) throw new Error(res.error);
      await loadData();
    } catch (err: any) {
      console.error('[App] Complete task error:', err);
    }
  };

  // ─── Messaging ────────────────────────────────────────────────────────────

  const handleSendMessage = async (conversationId: string, text: string) => {
    try {
      const res = await messagingApi.sendMessage(conversationId, text);
      if (res.error) throw new Error(res.error);
      // Socket.io will push the message back; optimistically add it too
      const newMsg: Message = {
        id: `msg_opt_${Date.now()}`,
        conversationId,
        senderId: user.id,
        senderName: user.name,
        text,
        content: text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isRead: false,
      };
      setMessages(prev => [...prev, newMsg]);
      setConversations(prev =>
        prev.map(c => c.id === conversationId
          ? { ...c, lastMessageText: text, lastMessageTime: 'Just now', isUnread: false }
          : c
        )
      );
    } catch (err) {
      console.error('[App] Send message error:', err);
    }
  };

  const handleSelectConversation = async (conversationId: string | null) => {
    setSelectedConversationId(conversationId);
    if (conversationId) {
      try {
        await messagingApi.markAsRead(conversationId);
        setConversations(prev =>
          prev.map(c => c.id === conversationId ? { ...c, isUnread: false } : c)
        );
      } catch { /* non-fatal */ }
    }
  };

  // ─── Admin ────────────────────────────────────────────────────────────────

  const handleResolveAlert = (alertId: string) => {
    setSystemAlerts(prev => prev.map(a => a.id === alertId ? { ...a, status: 'Resolved' } : a));
  };

  const handleClearPlatformData = () => {
    setSystemAlerts([]);
    setAdminStats(INITIAL_ADMIN_STATS);
  };

  const handleApproveDeposit = async (id: string, type: 'booking' | 'request') => {
    console.log('[Admin] Approve deposit', id, type);
    await loadData();
  };

  const handleReleasePayout = async (id: string, type: 'booking' | 'task') => {
    console.log('[Admin] Release payout', id, type);
    await loadData();
  };

  const handleRefundClient = async (id: string, type: 'booking' | 'task' | 'request') => {
    console.log('[Admin] Refund client', id, type);
    await loadData();
  };

  // ─── Profile updates ──────────────────────────────────────────────────────

  const handleUpdateRole = async (role: 'client' | 'worker') => {
    setUser(prev => ({ ...prev, role }));
  };

  const handleUpdateProfile = async (name: string, major: string, year: string, _campus: string, avatarUrl?: string) => {
    try {
      await authApi.updateProfile({ name, major, year, ...(avatarUrl ? { avatarUrl } : {}) });
      await refreshUser();
    } catch (err) {
      console.error('[App] Update profile error:', err);
    }
  };

  const handleAddPaymentMethod = (method: Omit<PaymentMethod, 'id'>) => {
    const newMethod: PaymentMethod = { ...method, id: `pay_${Date.now()}` };
    setUser(prev => ({ ...prev, paymentMethods: [...prev.paymentMethods, newMethod] }));
  };

  // ─── Loading / Auth gate ──────────────────────────────────────────────────

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-bg">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-8 w-8 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-sm font-semibold text-brand-secondary">Loading Bob...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthScreen onLoginSuccess={handleLogin} />;
  }

  // ─── Conversation perspective mapping ────────────────────────────────────

  const mappedConversations = conversations.map(c => {
    if (c.userOneId && c.userTwoId) {
      const isUserOne = c.userOneId === user.id;
      return {
        ...c,
        partnerId: isUserOne ? c.userTwoId : c.userOneId,
        partnerName: isUserOne ? c.userTwoName : c.userOneName,
        partnerAvatar: isUserOne ? (c as any).userTwoAvatar : (c as any).userOneAvatar,
        partnerRole: isUserOne ? (c as any).userTwoRole : (c as any).userOneRole,
        isUnread: c.lastSenderId !== user.id && c.isUnread,
      };
    }
    return c;
  });

  const visibleConversations = mappedConversations.filter(c => {
    if (c.userOneId && c.userTwoId) {
      return c.userOneId === user.id || c.userTwoId === user.id;
    }
    return true;
  });

  const unreadCount = visibleConversations.filter(c => c.isUnread).length;

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg select-none pb-24 md:pb-0">
      <Navigation
        currentTab={currentTab}
        setTab={setTab as any}
        currentUser={user}
        unreadCount={unreadCount}
        onLogout={handleLogout}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onClearAllNotifications={handleClearAllNotifications}
        onNotificationClick={handleNotificationClick}
      />

      <div className="flex-grow max-w-7xl w-full mx-auto p-4 md:p-8">
        <main className="min-w-0" id="main-content-display">
          {currentTab === 'market' && (
            <MarketScreen
              currentUser={user}
              listings={listings}
              requests={requests}
              onOpenRequestModal={() => setIsRequestModalOpen(true)}
              onOpenServiceModal={() => setIsServiceModalOpen(true)}
              onOrderService={handleOrderService}
              onViewRequest={handleOpenApplyModal}
              onUpdateCampus={async (newCampus) => {
                setUser(prev => ({ ...prev, campus: newCampus }));
              }}
            />
          )}

          {currentTab === 'gigs' && (
            <GigsScreen
              tasks={tasks}
              availableGigs={requests}
              onOpenServiceModal={() => setIsServiceModalOpen(true)}
              onApplyForGig={handleOpenApplyModal}
              onOpenChatForGig={handleOpenChatForGig}
              onCompleteTask={handleCompleteTask}
              earnings={user.earned}
            />
          )}

          {currentTab === 'inbox' && (
            <InboxScreen
              conversations={visibleConversations}
              messages={messages}
              currentUserId={user.id}
              onSendMessage={handleSendMessage}
              onSelectConversation={handleSelectConversation}
              selectedConversationId={selectedConversationId}
              tasks={tasks}
              onCompleteTask={handleCompleteTask}
              currentUserRole={user.role}
            />
          )}

          {currentTab === 'profile' && (
            <ProfileScreen
              currentUser={user}
              onUpdateRole={handleUpdateRole}
              onUpdateProfile={handleUpdateProfile}
              onAddPaymentMethod={handleAddPaymentMethod}
            />
          )}

          {currentTab === 'admin' && (
            isAdminUser(user) ? (
              <AdminScreen
                stats={adminStats}
                alerts={systemAlerts}
                bookings={bookings}
                requests={requests}
                tasks={tasks}
                onResolveAlert={handleResolveAlert}
                onClearPlatformData={handleClearPlatformData}
                onApproveDeposit={handleApproveDeposit}
                onReleasePayout={handleReleasePayout}
                onRefundClient={handleRefundClient}
                adminSection={adminSection}
                setAdminSection={setAdminSection}
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center px-4 max-w-md mx-auto">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-red-600 mb-6 border border-red-200">
                  <ShieldAlert className="w-8 h-8" />
                </div>
                <h3 className="font-display font-bold text-xl text-on-surface mb-2">Access Restricted</h3>
                <p className="text-sm text-brand-secondary mb-6">
                  The Admin Console is restricted to authorized platform administrators only.
                </p>
                <button
                  onClick={() => setTab('market')}
                  className="px-6 py-2.5 bg-primary text-white font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-primary-dark transition-colors"
                >
                  Return to Market
                </button>
              </div>
            )
          )}
        </main>
      </div>

      <PostRequestModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        onSubmit={handleCreateRequest}
        user={user}
      />

      <PostServiceModal
        isOpen={isServiceModalOpen}
        onClose={() => setIsServiceModalOpen(false)}
        onSave={handleCreateService}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        selectedListing={selectedListing}
        onConfirmBooking={handleConfirmBooking}
        bookings={bookings}
        user={user}
      />

      <BookingConfirmedModal
        isOpen={isConfirmedOpen}
        onClose={() => setIsConfirmedOpen(false)}
        selectedListing={selectedListing}
        totalPaid={confirmedTotalPaid}
        paymentMethod={confirmedPayMethod}
        onViewOrder={() => {
          setIsConfirmedOpen(false);
          setTab('inbox');
        }}
      />

      <ApplyGigModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        gig={selectedGigForApply}
        onConfirmApply={handleConfirmApply}
      />
    </div>
  );
}

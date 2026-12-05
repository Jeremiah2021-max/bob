/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  name: string;
  email: string;
  studentId: string;
  role: 'client' | 'worker';
  avatarUrl: string;
  rating: number;
  gigsDone: number;
  earned: number;
  itemsSold: number;
  major: string;
  year: string;
  campus?: string;
  paymentMethods: PaymentMethod[];
  activeSessionId?: string;
  walletBalance: number;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  userName: string;
  type: 'deposit' | 'withdrawal' | 'transfer_send' | 'transfer_receive' | 'escrow_payment' | 'escrow_release' | 'escrow_hold';
  amount: number;
  status: 'pending' | 'pending_payment' | 'pending_approval' | 'completed' | 'failed' | 'escrow_held';
  momoNumber?: string;
  momoNetwork?: string;
  recipientId?: string;
  recipientName?: string;
  senderId?: string;
  senderName?: string;
  timestamp: string;
  reference?: string;
}

export interface PaymentMethod {
  id: string;
  type: 'momo' | 'card' | 'cash';
  providerName: string;
  number: string;
  isDefault: boolean;
}

export type GigCategory = 'tutoring' | 'laundry' | 'delivery' | 'cleaning' | 'errands' | 'academic' | 'shopping' | 'general' | (string & {});

export const DEFAULT_GIG_CATEGORIES = [
  'tutoring',
  'laundry',
  'delivery',
  'cleaning',
  'errands',
  'academic',
  'shopping',
  'general',
];

export interface Listing {
  id: string;
  title: string;
  category: GigCategory;
  description: string;
  price: number;
  rateType: 'fixed' | 'hourly';
  availability: string[];
  providerId: string;
  providerName: string;
  providerAvatar: string;
  providerRating: number;
  isVerified: boolean;
}

export interface Request {
  id: string;
  clientName: string;
  clientAvatar: string;
  category: GigCategory;
  title: string;
  description: string;
  budget: number;
  urgency: 'ASAP' | 'Today' | 'This Week';
  locationName: string;
  isCompleted: boolean;
  createdAt: string;
  clientId?: string;
  workerName?: string;
  workerId?: string;
  paymentStatus?: 'Pending' | 'Escrow Held' | 'Paid' | 'Failed' | 'Cancelled';
  status?: 'PendingPayment' | 'Pending' | 'Escrow Held' | 'Confirmed' | 'Completed' | 'Cancelled' | 'Disputed';
  escrowStatus?: 'Pending' | 'Held' | 'Released' | 'Refunded';
  clientPhone?: string;
  paymentMethod?: 'momo' | 'cash';
}

export interface Task {
  id: string;
  title: string;
  budget: number;
  status: 'In Progress' | 'Accepted' | 'Completed';
  dueDate: string;
  workerName: string;
  locationName: string;
  requestId?: string;
  clientId?: string;
  clientName?: string;
  workerId?: string;
  workerConfirmed?: boolean;
  clientConfirmed?: boolean;
  bookingId?: string;
  createdAt?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  text: string;
  content?: string; // alias used by server responses
  imageUrl?: string;
  isRead: boolean;
  timestamp: string;
}

export interface Conversation {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerAvatar: string;
  partnerRole: string;
  lastMessageText: string;
  lastMessageTime: string;
  isUnread: boolean;
  online: boolean;
  // Fields present on server-persisted conversations
  userOneId?: string;
  userOneName?: string;
  userTwoId?: string;
  userTwoName?: string;
  lastSenderId?: string;
}

export interface AdminStats {
  totalUsers: number;
  studentsCount: number;
  workersCount: number;
  activeTasks: number;
  weeklyGrowth: number;
  revenue: number;
}

export interface SystemAlert {
  id: string;
  type: 'Flagged Gig' | 'User Report' | 'Payment Dispute';
  entity: string;
  status: 'Resolved' | 'Pending';
  description: string;
}

// Actual gorgeous photography and mock assets from the mockup images
export const DEFAULT_AVATARS = {
  alex: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', // Alex Chen / Alex Rivero
  sarah: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDY9sliPV0tpofP72ekxwyoyLaRFEYCM96OJ9zENgfXwLeQmg8rEpR8V9IukytKrlPM_efSInW8BMHdO_UTc236C24ZxNbV7TVxyYllkMY1g6pzFzlw-DNuF76vzHRcBXhxZQ23QW7Bev_2nzVZvDlF8BJoZadh0hxQMpJpT8pew4qI36lp9QPCAsRdESz_-rbZpRYcqyv3u-_3c3QK3vWa2NDMm6q-5Tq4SbgeGu6h9CM4BFSsYagYiOmt349hxJvxb37RmwN2x7Y', // Sarah Jenkins
  mike: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlowGrqaRYMkdXkjq1wL4z4os5YnCZVWkAziflbUukP2OGiYGhg7-uu7c_nVau0LrVxrsn8BjRlglPIUZB962RlfAyBxn_DKqS4PMURrLlVQreu_OZerqmZf3EYKNlrkaq3ABWUAT_62Idv1V0-1QzIi0H2B1atVfdGKy8Td3RZqyu9DS9Aj2tt8RGwKVFsmz83TAxlRw3j8bb_IeL0mt_izNxuvet-Rd3jPD8CXtTTCD6k-CDYWxdaQH6l5KOYu7cjspAalhJ0hM', // Mike T
  emma: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBcnEd3CV2fDTA6xbAOrxIMg7xj7srwamZOdxFY1lVPjWKjWaJxSc_dWR1JSGAO4KBi_7dxZ-YyFJZqmJkX7IfdXbcKUZzJo8BhEpsOGyrYrP8rAEBHJHZl34jGzy7YqTjlrLEeP1TitaCrrZeXpJMSVDAT5vcWm6dSumuYw23jMEHVWy_R-dA0PEGqrwEb0DMOme7GN7hcrWz5sM9ifLeuijKLT-UnFh4dTVzr204Po6E592TvhCYx3zfyLqfZGBDrI6SgC4iC5_0', // Emma W
  david: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAUObIT8QXeQPvhe_b7-AfqsP4vPOvnWThfmSEaK9h_o9yf01xH1IHX6HwVcfSWyKRaeYAY7eEz0d7JQoOQADzl0RcGariAmUco-9xDwJsvt-OKwCMsbZ_kccPgieVx3pi1GJnx5U63iDd16Cd4FKERGHXqe2CParRV-wqVbM92ZFfC3zHKvCI3b5AVHb8u_-rcDwECDWcbDMxw8rMx27W8dNRQzA0dyO8G-7RMmgVd8NGI3Kla_gWuAxSh1CVcytJJXZAw8AEwYFc', // David K
  chloe: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDlBinGrhX8iFuZwYHBiKINjj4P89Me71H4qBpF-MB0HfHfoivnDdHeaaeCfT6P420G4fPnPPUlYago08SLPP5hjF89Ar_OpxaKdY9FFvGsxByfTYFRb7UW9WFh6dLLdUJv7KjIMg00FpB8W1AjIS6iB3_JlmnXiosHAtfGVwNO84giHWwHlfVel38i5bvI3zdzx0eAB9bliq6QIaNvjSR-V-Pblv0EWk8OKwuSLLNhvLJGCSJfoukSNytaAnPYwzn_sk5WmdwsiIk', // Chloe R
  kwame: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBQ9jag-us8FAsXE5MEPePFEvEMIF2QXHhhclbocfZz2zmGMlJGmVfd40w-0f4KIfOMcDg_8cn4PcUNDtYOTjSdNm-xat8aE2ulU0inq5gL-GjEu2ItQv1ID4ifjGyZWG5yN8OwDt7zIQFoSjsFo5khQdrCMUKhQJF8fSpTgeHLwxGkEoWhAZPpTLE5sOVwZjoVHlqg00quPEqARwCPEknGNEJxu57d2_a6hi5Qvmw_WK4LwcwnJiwEw3diGPj3QaB2QNx0-dh6j6I', // Kwame Mensah
  alex_rivera: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD7N-sorji83aFq_nGBmfBf3FWh8C5vcAQSs1i1uo7t52LAEoCUJyXDz7HEMEdRE0r6Q_4h-M0Qg0zisqQq0y1s69D40fSYwEvk-1Dgn0sRzN540tX7nEHa5Myk5ZhNlO2PHOZpBoM-dsfprmmSuwU9fuVVod8KC-eqpTz9DZs2EOF6MzIpSqvbr_XAntISc_SvsmE_sVp3WMlJvz8H3ABEKefEeJ2UO_7xAMLMhbzJXk2zozWJ0JWKzy6jZ_30hPWkRKi1dO4gztc', // Alex Rivera (Laundry Expert)
  ama_mensah: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDgLA64ELFY0GFXaK8V7wOPe-u9U-KuX_JTr7BP93guqKFaWh5-xrk8WGJ7RNIbK72c15tO6FO3qpXnSrF05dOig1d4q6i2m-7PPpjrDkvDEKZeG75HIy_qsCOwVR096ROSkWoyTADrkWVrihDzhuN1w29wTOzS51kZs12pf23tG9m1-zukF1eU76TjbfYgIR2z5Rrbltn71xBXCsym_BaZaEutpBu6m0H9cc30S8q9r8jgT4_zon7_3Ioc3ZUc228pw8upHR9gbZ8' // Ama Mensah
};

export const INITIAL_USER: User = {
  id: '',
  name: '',
  email: '',
  studentId: '',
  role: 'client',
  avatarUrl: DEFAULT_AVATARS.alex,
  rating: 5.0,
  gigsDone: 0,
  earned: 0,
  itemsSold: 0,
  major: '',
  year: '',
  campus: 'Legon Campus',
  paymentMethods: [],
  activeSessionId: '',
  walletBalance: 0
};

export const INITIAL_LISTINGS: Listing[] = [];

export const INITIAL_REQUESTS: Request[] = [];

export const INITIAL_TASKS: Task[] = [];

export const INITIAL_CONVERSATIONS: Conversation[] = [];

export const INITIAL_MESSAGES: Message[] = [];

export const INITIAL_ADMIN_STATS: AdminStats = {
  totalUsers: 0,
  studentsCount: 0,
  workersCount: 0,
  activeTasks: 0,
  weeklyGrowth: 0,
  revenue: 0
};

export const INITIAL_SYSTEM_ALERTS: SystemAlert[] = [];

export interface Notification {
  id: string;
  userId: string; // Recipient user's email or name
  title: string;
  description: string;
  type: 'message' | 'gig' | 'task' | 'payment' | 'system';
  isRead: boolean;
  createdAt: string;
  timestamp: number;
}

export interface Booking {
  id: string;
  listingId: string;
  listingTitle: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  providerId: string;
  providerName: string;
  providerAvatar: string;
  amount: number;
  paymentMethod: 'mtn' | 'telecel' | 'cash';
  paymentStatus: 'Pending' | 'Paid' | 'Failed';
  status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
  transactionId?: string;
  paymentProvider?: string;
  referenceNumber?: string;
  timestamp: string;
  escrowStatus?: 'Pending' | 'Held' | 'Released' | 'Refunded';
}

export const INITIAL_BOOKINGS: Booking[] = [];



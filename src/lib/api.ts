// API client utilities for session-based authentication
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

// Helper function for API calls with credentials
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      credentials: 'include', // Important for session cookies
    });

    const data = await response.json();

    if (!response.ok) {
      return { error: data.error || data.message || 'Request failed' };
    }

    return { data };
  } catch (error: any) {
    return { error: error.message || 'Network error' };
  }
}

// Auth API
export const authApi = {
  register: async (data: {
    email: string;
    password: string;
    name: string;
    role?: 'CLIENT' | 'WORKER';
  }) => {
    const res = await apiRequest<{ user: any }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.data) return { data: res.data.user };
    return res;
  },

  login: async (email: string, password: string) => {
    const res = await apiRequest<{ user: any }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.data) return { data: res.data.user };
    return res;
  },

  logout: async () => {
    return apiRequest('/api/auth/logout', {
      method: 'POST',
    });
  },

  getCurrentUser: async () => {
    const res = await apiRequest<{ user: any }>('/api/auth/me');
    if (res.data) return { data: res.data.user };
    return res;
  },

  updateProfile: async (data: {
    name?: string;
    avatarUrl?: string;
    studentId?: string;
    major?: string;
    year?: string;
  }) => {
    return apiRequest('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    return apiRequest('/api/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
};

// Wallet API
export const walletApi = {
  getBalance: async () => {
    return apiRequest('/api/wallet/balance');
  },

  getLedger: async (limit = 50) => {
    return apiRequest(`/api/wallet/ledger?limit=${limit}`);
  },

  getWithdrawals: async () => {
    return apiRequest('/api/wallet/withdrawals');
  },

  createDeposit: async (data: {
    amountInGhs: number;
    email: string;
    phoneNumber: string;
    provider: string;
  }) => {
    return apiRequest('/api/wallet/deposit', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  transfer: async (receiverId: string, amountInGhs: number) => {
    return apiRequest('/api/wallet/transfer', {
      method: 'POST',
      body: JSON.stringify({ receiverId, amountInGhs }),
    });
  },

  withdraw: async (data: {
    amountInGhs: number;
    accountNumber: string;
    bankCode: string;
    accountName: string;
  }) => {
    return apiRequest('/api/wallet/withdraw', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

// Bookings API
export const bookingsApi = {
  // Listings
  createListing: async (data: {
    title: string;
    description: string;
    price: number;
    category: string;
    tags: string[];
  }) => {
    return apiRequest('/api/bookings/listings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getListings: async (filters?: { category?: string; status?: string }) => {
    const params = new URLSearchParams(filters as any).toString();
    return apiRequest(`/api/bookings/listings${params ? `?${params}` : ''}`);
  },

  getListing: async (id: string) => {
    return apiRequest(`/api/bookings/listings/${id}`);
  },

  updateListing: async (id: string, data: any) => {
    return apiRequest(`/api/bookings/listings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteListing: async (id: string) => {
    return apiRequest(`/api/bookings/listings/${id}`, {
      method: 'DELETE',
    });
  },

  // Requests
  createRequest: async (data: {
    title: string;
    description: string;
    budget: number;
    category: string;
  }) => {
    return apiRequest('/api/bookings/requests', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getRequests: async (filters?: { status?: string }) => {
    const params = new URLSearchParams(filters as any).toString();
    return apiRequest(`/api/bookings/requests${params ? `?${params}` : ''}`);
  },

  getRequest: async (id: string) => {
    return apiRequest(`/api/bookings/requests/${id}`);
  },

  acceptRequest: async (id: string) => {
    return apiRequest(`/api/bookings/requests/${id}/accept`, {
      method: 'PUT',
    });
  },

  // Bookings
  createBooking: async (data: {
    listingId: string;
    amount: number;
    paymentMethod: string;
    idempotencyKey: string;
  }) => {
    return apiRequest('/api/bookings/bookings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getBookings: async (role: 'client' | 'provider' = 'client') => {
    return apiRequest(`/api/bookings/bookings?role=${role}`);
  },

  getBooking: async (id: string) => {
    return apiRequest(`/api/bookings/bookings/${id}`);
  },

  initiatePayment: async (id: string, email: string) => {
    return apiRequest(`/api/bookings/bookings/${id}/pay`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  // Tasks
  getTasks: async (role: 'client' | 'worker' = 'client') => {
    return apiRequest(`/api/bookings/tasks?role=${role}`);
  },

  getTask: async (id: string) => {
    return apiRequest(`/api/bookings/tasks/${id}`);
  },

  updateTask: async (id: string, data: any) => {
    return apiRequest(`/api/bookings/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  completeTask: async (id: string) => {
    return apiRequest(`/api/bookings/tasks/${id}/complete`, {
      method: 'PUT',
    });
  },
};

// Messaging API
export const messagingApi = {
  getOrCreateConversation: async (otherUserId: string, otherUserName: string) => {
    return apiRequest('/api/messaging/conversations', {
      method: 'POST',
      body: JSON.stringify({ otherUserId, otherUserName }),
    });
  },

  getConversation: async (id: string) => {
    return apiRequest(`/api/messaging/conversations/${id}`);
  },

  getConversations: async () => {
    return apiRequest('/api/messaging/conversations');
  },

  sendMessage: async (conversationId: string, content: string) => {
    return apiRequest('/api/messaging/messages', {
      method: 'POST',
      body: JSON.stringify({ conversationId, content }),
    });
  },

  markAsRead: async (conversationId: string) => {
    return apiRequest(`/api/messaging/conversations/${conversationId}/read`, {
      method: 'PUT',
    });
  },

  getUnreadCount: async () => {
    return apiRequest('/api/messaging/unread-count');
  },
};

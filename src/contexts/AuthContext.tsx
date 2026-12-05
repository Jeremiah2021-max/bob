import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../lib/api';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role: 'CLIENT' | 'WORKER' | 'ADMIN';
  isVerified: boolean;
  isBlocked: boolean;
  studentId?: string;
  major?: string;
  year?: string;
  walletBalance: number;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: {
    email: string;
    password: string;
    name: string;
    role?: 'CLIENT' | 'WORKER';
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  googleLogin: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    refreshUser();
  }, []);

  const refreshUser = async () => {
    try {
      const response = await authApi.getCurrentUser();
      if (response.data) {
        setUser(response.data as User);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await authApi.login(email, password);
      if ('error' in response && response.error) {
        return { success: false, error: response.error };
      }
      await refreshUser();
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const register = async (data: {
    email: string;
    password: string;
    name: string;
    role?: 'CLIENT' | 'WORKER';
  }) => {
    try {
      const response = await authApi.register(data);
      if ('error' in response && response.error) {
        return { success: false, error: response.error };
      }
      await refreshUser();
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  /**
   * Redirects the browser to the server-side Google OAuth flow.
   * After Google authenticates the user, the server creates/finds the account,
   * sets the session cookie, and redirects back to the app.
   * The app then calls refreshUser() on mount to pick up the session.
   */
  const googleLogin = () => {
    window.location.href = `${API_BASE}/auth/google`;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, googleLogin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

import React, { useState, useEffect } from 'react';
import { Mail, Lock, User, ArrowRight, ShieldAlert, WifiOff, Zap } from 'lucide-react';
import bobLogo from '../../assets/pics/Bob.png';
import { useAuth } from '../contexts/AuthContext';

interface AuthScreenProps {
  onLoginSuccess: (name: string, email: string) => void;
}

export default function AuthScreen({ onLogout, onLoginSuccess }: { onLogout?: () => void } & AuthScreenProps) {
  const { login, register, googleLogin } = useAuth();
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  useEffect(() => {
    const forcedAuthTab = localStorage.getItem('bob_force_auth_tab');
    if (forcedAuthTab === 'signup') {
      setActiveTab('signup');
      localStorage.removeItem('bob_force_auth_tab');
    }

    // Show error if Google OAuth callback returned a failure
    const params = new URLSearchParams(window.location.search);
    if (params.get('auth_error') === 'google_failed') {
      setError('Google sign-in failed. Please try again or use email/password.');
      // Clean up the URL
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please fill in your username or email address.');
      return;
    }

    const inputVal = email.trim().toLowerCase();
    const passVal = password.trim();

    // Suffix default domain if no domain is supplied (e.g. for simple usernames)
    let finalEmail = inputVal;
    if (!finalEmail.includes('@')) {
      finalEmail = `${finalEmail}@university.edu`;
    }

    try {
      setError('');
      setIsLoading(true);

      if (activeTab === 'signup') {
        if (!name.trim()) {
          setError('Please enter your full name.');
          setIsLoading(false);
          return;
        }
        if (passVal.length < 6) {
          setError('Password must be at least 6 characters.');
          setIsLoading(false);
          return;
        }

        const result = await register({
          email: finalEmail,
          password: passVal,
          name: name.trim(),
          role: 'CLIENT',
        });

        if (!result.success) {
          setError(result.error || 'Registration failed. Please try again.');
          setIsLoading(false);
          return;
        }

        onLoginSuccess(name.trim(), finalEmail);
      } else {
        const result = await login(finalEmail, passVal);

        if (!result.success) {
          setError(result.error || 'Invalid email or password. Please try again.');
          setIsLoading(false);
          return;
        }

        // Get user info from the login response or current user
        const displayName = name.trim() || finalEmail.split('@')[0] || 'User';
        onLoginSuccess(displayName, finalEmail);
      }
    } catch (err: any) {
      console.error("Auth error:", err);
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 relative overflow-hidden bg-brand-bg py-12">
      
      {/* Absolute Decorative Background Circles */}
      <div className="absolute top-0 right-0 -z-10 opacity-10 pointer-events-none transform translate-x-1/4 -translate-y-1/4">
        <div className="w-[500px] h-[500px] bg-primary rounded-full blur-[120px]" />
      </div>
      <div className="absolute bottom-0 left-0 -z-10 opacity-10 pointer-events-none transform -translate-x-1/4 translate-y-1/4">
        <div className="w-[400px] h-[400px] bg-primary-dark rounded-full blur-[100px]" />
      </div>

      {/* Floating Logo Badge */}
      <header className="mb-6 flex flex-col items-center">
        <div className="mb-3 active:scale-95 transition-all">
          <img
            src={bobLogo}
            alt="Bob logo"
            className="w-24 h-24 object-cover rounded-3xl shadow-lg shadow-primary/20 border-2 border-white/20"
          />
        </div>
        <p className="text-sm font-semibold text-brand-secondary">The peer-to-peer platform for campus services</p>
      </header>

      {/* Primary Authentication Panel Container */}
      <div className="w-full max-w-md bg-white rounded-3xl p-6 md:p-8 border border-outline-variant/40 shadow-xl shadow-primary/5 transition-all duration-300">
        
        {/* Animated Segmented Selector Tabs */}
        <div className="bg-brand-bg p-1.5 rounded-2xl flex border border-outline-variant/20 mb-6">
          <button
            onClick={() => {
              setActiveTab('login');
              setError('');
            }}
            className={`flex-1 py-3 rounded-xl font-bold text-xs transition-all duration-200 ${
              activeTab === 'login'
                ? 'bg-white text-primary shadow-md shadow-primary/5'
                : 'text-brand-secondary hover:text-on-surface'
            }`}
          >
            Login
          </button>
          <button
            onClick={() => {
              setActiveTab('signup');
              setError('');
            }}
            className={`flex-1 py-3 rounded-xl font-bold text-xs transition-all duration-200 ${
              activeTab === 'signup'
                ? 'bg-white text-primary shadow-md shadow-primary/5'
                : 'text-brand-secondary hover:text-on-surface'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-brand-error text-xs rounded-xl font-bold border border-red-200 mb-4 animate-shake flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-brand-error" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {activeTab === 'signup' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-brand-secondary block ml-1" htmlFor="reg-name">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-secondary w-4 h-4" />
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-brand-bg rounded-xl border border-outline-variant/35 focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all text-xs font-semibold"
                  placeholder="John Doe"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-brand-secondary block ml-1" htmlFor="login-email">
              Username or Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-secondary w-4 h-4" />
              <input
                id="login-email"
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-brand-bg rounded-xl border border-outline-variant/35 focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all text-xs font-semibold"
                placeholder="bob@gmail.com"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center ml-1">
              <label className="text-xs font-bold text-brand-secondary block" htmlFor="login-pass">
                Password
              </label>
              {activeTab === 'login' && (
                <button
                  type="button"
                  onClick={() => setError('Password reset feature coming soon.')}
                  className="text-[11px] text-primary hover:underline font-bold"
                >
                  Forgot Password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-secondary w-4 h-4" />
              <input
                id="login-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-brand-bg rounded-xl border border-outline-variant/35 focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all text-xs font-semibold"
                placeholder={activeTab === 'signup' ? 'At least 8 characters' : '••••••••'}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3.5 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold text-sm shadow-md shadow-primary/10 transition-all flex items-center justify-center gap-1.5 active:scale-95 duration-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>{activeTab === 'login' ? 'Logging in...' : 'Creating account...'}</span>
              </>
            ) : (
              <>
                <span>{activeTab === 'login' ? 'Login' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Semantic Divider lines */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-outline-variant/35" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest text-brand-secondary">
            <span className="bg-white px-4">Or continue with</span>
          </div>
        </div>

        {/* Google Login Button */}
        <button
          type="button"
          onClick={() => {
            setIsGoogleLoading(true);
            googleLogin(); // redirects away; loading state is cosmetic
          }}
          disabled={isGoogleLoading}
          className="flex items-center justify-center gap-2.5 w-full py-3 border border-outline-variant/40 rounded-xl font-bold text-xs text-on-surface hover:bg-brand-bg transition-all active:scale-95 duration-100 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isGoogleLoading ? (
            <svg className="animate-spin h-4 w-4 text-brand-secondary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <svg className="w-4.5 h-4.5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.06l3.2-3.2c-2.03-1.9-4.69-3.07-7.41-3.07C7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
          )}
          <span>{isGoogleLoading ? 'Redirecting to Google...' : 'Continue with Google'}</span>
        </button>

        {/* Demo / Offline Mode bypass */}
        <div className="mt-4">
          <div className="relative mb-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-outline-variant/25" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest text-brand-secondary">
              <span className="bg-white px-4 flex items-center gap-1">
                <WifiOff className="w-3 h-3" /> Offline / No account
              </span>
            </div>
          </div>
          <button
            type="button"
            id="demo-mode-btn"
            onClick={() => {
              const demoName = 'Demo User';
              const demoEmail = 'demo@bob.local';
              localStorage.setItem('bob_demo_account', 'true');
              onLoginSuccess(demoName, demoEmail);
            }}
            className="flex items-center justify-center gap-2 w-full py-3 border border-dashed border-primary/40 rounded-xl font-bold text-xs text-primary hover:bg-primary/5 transition-all active:scale-95 duration-100"
          >
            <Zap className="w-4 h-4" />
            Continue in Demo Mode
          </button>
          <p className="text-[10px] text-brand-tertiary text-center mt-2">
            Explore the full app without an account. Data is stored locally only.
          </p>
        </div>

        {/* Sub-footer Agreement policy disclaimer */}
        <p className="text-[10px] text-brand-secondary text-center leading-normal mt-4">
          By authenticating, you agree to Bob's 
          <span className="text-primary cursor-pointer hover:underline mx-1">Terms of Service</span> 
          and 
          <span className="text-primary cursor-pointer hover:underline mx-1">Privacy Policy</span>.
        </p>
      </div>
    </div>
  );
}

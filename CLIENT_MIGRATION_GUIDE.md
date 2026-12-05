# Client-Side Migration Guide - Firebase to PostgreSQL

## Overview

The server migration is complete. This guide covers migrating the client-side React application from Firebase to the new REST API with session-based authentication.

## Files Created So Far

✅ `src/lib/api.ts` - API client utilities with all endpoints
✅ `src/contexts/AuthContext.tsx` - New auth context with session-based auth
✅ `src/lib/socket.ts` - Socket.io client utilities

## Files That Need Updates

### High Priority (Auth & Core)
1. `src/App.tsx` - Main app component (HEAVILY uses Firebase)
2. `src/components/AuthScreen.tsx` - Login/register screens
3. `src/lib/firebase.ts` - Firebase initialization (DELETE)
4. `src/lib/firebaseSync.ts` - Firestore sync utilities (DELETE)
5. `src/lib/fintech/firebaseAdmin.ts` - Firebase Admin (DELETE)

### Medium Priority (Data Fetching)
6. `src/components/ProfileScreen.tsx` - Profile management
7. `src/components/WalletScreen.tsx` - Wallet operations
8. `src/components/MarketScreen.tsx` - Listings
9. `src/components/GigsScreen.tsx` - Requests/tasks
10. `src/components/InboxScreen.tsx` - Messaging
11. `src/components/AdminScreen.tsx` - Admin panel

### Low Priority (Payment)
12. `src/components/CheckoutModal.tsx` - Payment flow
13. `src/components/PostRequestModal.tsx` - Request creation
14. `src/lib/fintech/wallet.ts` - Wallet utilities

### Can Delete
15. `src/dataconnect-generated/` - Firebase Data Connect (DELETE ENTIRE FOLDER)

## Step-by-Step Migration

### Step 1: Update package.json

Remove Firebase dependencies and add Socket.io client:

```bash
npm uninstall firebase
npm install socket.io-client
```

**Note:** `socket.io-client` is already in dependencies from the server install.

### Step 2: Update main.tsx or index.html

Add AuthProvider wrapper:

```tsx
// main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);
```

### Step 3: Update AuthScreen.tsx

Replace Firebase Auth with new auth context:

```tsx
import { useAuth } from '../contexts/AuthContext';

// Inside component
const { login, register } = useAuth();

// Replace Firebase login with:
const handleLogin = async (email: string, password: string) => {
  const result = await login(email, password);
  if (!result.success) {
    setError(result.error);
  }
};

// Replace Firebase register with:
const handleRegister = async (data) => {
  const result = await register(data);
  if (!result.success) {
    setError(result.error);
  }
};
```

### Step 4: Update App.tsx (The Big One)

This is the most complex file. Here's the strategy:

#### Phase 4a: Replace Auth State

**OLD (Firebase):**
```tsx
import { auth, signOut, onAuthStateChanged } from './lib/firebase';

const [isAuthenticated, setIsAuthenticated] = useState(false);
const [user, setUser] = useState<User>(INITIAL_USER);

useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
    // Firebase auth logic
  });
  return () => unsubscribe();
}, []);
```

**NEW (Session-based):**
```tsx
import { useAuth } from './contexts/AuthContext';

const { user, loading, logout } = useAuth();

// No useEffect needed - AuthContext handles it
```

#### Phase 4b: Replace Firestore Sync with API Calls

**OLD (Firestore real-time):**
```tsx
import { syncCollection, syncDocument } from './lib/firebaseSync';

useEffect(() => {
  const unsubListings = syncCollection<Listing>('listings', INITIAL_LISTINGS, setListings);
  return () => unsubListings();
}, []);
```

**NEW (REST API with polling or Socket.io):**
```tsx
import { bookingsApi } from '../lib/api';
import { onNewMessage } from '../lib/socket';

// For listings (fetch on mount, poll periodically)
useEffect(() => {
  const fetchListings = async () => {
    const response = await bookingsApi.getListings();
    if (response.data) {
      setListings(response.data.listings);
    }
  };

  fetchListings();
  const interval = setInterval(fetchListings, 30000); // Poll every 30s
  return () => clearInterval(interval);
}, []);

// For messaging (use Socket.io)
useEffect(() => {
  onNewMessage((message) => {
    // Handle new message
    setMessages(prev => [...prev, message]);
  });

  return () => offNewMessage(() => {});
}, []);
```

#### Phase 4c: Replace Firestore Write Operations

**OLD (Firestore):**
```tsx
import { saveDocument } from './lib/firebaseSync';

await saveDocument('requests', requestId, newRequest);
```

**NEW (REST API):**
```tsx
import { bookingsApi } from '../lib/api';

await bookingsApi.createRequest(requestData);
```

#### Phase 4d: Remove Session Management

**OLD (Custom session with Firestore):**
```tsx
const sessionId = `session_${Date.now()}`;
localStorage.setItem('bob_session_id', sessionId);
// ... Firestore session logic
```

**NEW (No custom session needed):**
```tsx
// Session is handled by HTTP cookies automatically
// Just use authApi.login() and authApi.logout()
```

### Step 5: Update ProfileScreen.tsx

**OLD:**
```tsx
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

await updateDoc(doc(db, 'user_profiles', userId), updates);
```

**NEW:**
```tsx
import { authApi } from '../lib/api';

await authApi.updateProfile(updates);
```

### Step 6: Update WalletScreen.tsx

**OLD:**
```tsx
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

// Get balance
const userSnap = await getDoc(doc(db, 'user_profiles', userId));
const balance = userSnap.data().walletBalance;

// Transfer
await updateDoc(doc(db, 'user_profiles', senderId), { walletBalance: newBalance });
```

**NEW:**
```tsx
import { walletApi } from '../lib/api';

// Get balance
const response = await walletApi.getBalance();
const balance = response.data.balance;

// Transfer
await walletApi.transfer(receiverId, amount);
```

### Step 7: Update InboxScreen.tsx

**OLD:**
```tsx
import { onSnapshot, collection, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';

const q = query(collection(db, 'messages'), where('conversationId', '==', convId));
const unsub = onSnapshot(q, (snapshot) => {
  const messages = snapshot.docs.map(doc => doc.data());
  setMessages(messages);
});
```

**NEW:**
```tsx
import { messagingApi } from '../lib/api';
import { onNewMessage, joinUserRoom } from '../lib/socket';

// Fetch initial messages
const response = await messagingApi.getConversation(conversationId);
setMessages(response.data.conversation.messages);

// Join Socket.io room for real-time updates
joinUserRoom(userId);

// Listen for new messages
onNewMessage((message) => {
  if (message.conversationId === conversationId) {
    setMessages(prev => [...prev, message]);
  }
});
```

### Step 8: Delete Firebase Files

```bash
# Delete these files/folders
rm src/lib/firebase.ts
rm src/lib/firebaseSync.ts
rm src/lib/fintech/firebaseAdmin.ts
rm -rf src/dataconnect-generated/
```

### Step 9: Update Environment Variables

Remove from `.env`:
```bash
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
VITE_FIREBASE_MEASUREMENT_ID
```

Add to `.env` (optional, for production):
```bash
VITE_API_URL=http://localhost:3000
```

### Step 10: Test

1. Start server: `npm run dev`
2. Test registration
3. Test login
4. Test wallet operations
5. Test messaging
6. Test all screens

## Key Differences to Remember

### Authentication
- **OLD:** Firebase Auth with tokens stored in localStorage
- **NEW:** Session-based auth with HTTP cookies (automatic)

### Data Fetching
- **OLD:** Firestore real-time listeners (`onSnapshot`)
- **NEW:** REST API calls with polling OR Socket.io for real-time

### Session Management
- **OLD:** Custom session ID stored in Firestore for single-device login
- **NEW:** HTTP session cookies (multiple devices allowed by default)

### Real-time Updates
- **OLD:** Firestore real-time database sync
- **NEW:** Socket.io events for messaging, polling for other data

## Recommended Approach

Given the complexity of `App.tsx`, I recommend:

1. **Create a new simplified App.tsx** with just the auth context and basic navigation
2. **Test authentication flow** first
3. **Migrate one screen at a time**:
   - Start with ProfileScreen (simplest)
   - Then WalletScreen
   - Then MarketScreen
   - Then GigsScreen
   - Then InboxScreen (requires Socket.io)
   - Finally AdminScreen
4. **Delete old Firebase code** as you go
5. **Test thoroughly** after each screen migration

## Alternative: Incremental Migration

If completely rewriting App.tsx is too risky, you can:

1. Keep the old App.tsx as `AppOld.tsx`
2. Create a new `AppNew.tsx` with the new architecture
3. Add a toggle in `main.tsx` to switch between them
4. Gradually move components from old to new
5. Delete old when complete

## Need Help?

If you get stuck on a specific component, let me know and I can help rewrite that specific file. The complexity is mainly in App.tsx - individual screens are much simpler to migrate.

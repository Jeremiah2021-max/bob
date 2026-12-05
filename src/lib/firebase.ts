/**
 * firebase.ts — REMOVED
 *
 * This project no longer uses Firebase. All auth, data, and storage is handled
 * by the Express + PostgreSQL + Prisma backend.
 *
 * This stub is kept only to satisfy any import that hasn't been updated yet.
 * Every export here is a no-op. Remove this file once all callers are gone.
 */

const API_BASE = (typeof import.meta !== 'undefined' ? (import.meta as any).env?.VITE_API_URL : undefined) || 'http://localhost:3000';

/** @deprecated Use fetch with credentials:'include' directly */
export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  return fetch(`${API_BASE}${url}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
}

// No-op stubs — nothing below is functional
export const auth = null;
export const db = null;
export const googleProvider = null;

export const collection = () => { throw new Error('Firebase removed'); };
export const doc = () => { throw new Error('Firebase removed'); };
export const getDocs = () => { throw new Error('Firebase removed'); };
export const getDoc = () => { throw new Error('Firebase removed'); };
export const setDoc = () => { throw new Error('Firebase removed'); };
export const addDoc = () => { throw new Error('Firebase removed'); };
export const updateDoc = () => { throw new Error('Firebase removed'); };
export const deleteDoc = () => { throw new Error('Firebase removed'); };
export const onSnapshot = () => () => {};
export const query = () => { throw new Error('Firebase removed'); };
export const orderBy = () => { throw new Error('Firebase removed'); };
export const where = () => { throw new Error('Firebase removed'); };
export const signInWithPopup = () => { throw new Error('Firebase removed'); };
export const signInWithRedirect = () => { throw new Error('Firebase removed'); };
export const getRedirectResult = () => { throw new Error('Firebase removed'); };
export const signOut = () => Promise.resolve();
export const onAuthStateChanged = (_auth: any, cb: any) => { cb(null); return () => {}; };
export const signInWithEmailAndPassword = () => { throw new Error('Firebase removed'); };
export const createUserWithEmailAndPassword = () => { throw new Error('Firebase removed'); };
export const updateProfile = () => { throw new Error('Firebase removed'); };
export async function getAuthToken(): Promise<string> { return ''; }

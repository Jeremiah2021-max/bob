/**
 * firebaseAdmin.ts — STUB
 *
 * This file previously initialised Firebase Admin SDK and exported a Firestore
 * instance.  The project now uses PostgreSQL via Prisma for all persistence.
 *
 * The exports below are retained so that any file that still imports from here
 * compiles without errors while the migration is completed.  They are no-ops
 * and should be removed once every caller has been updated.
 */

import { prisma } from '../db.js';

/** @deprecated Use prisma directly */
export const db = {
  collection: (_name: string) => {
    throw new Error(`[firebaseAdmin] Firestore is removed. Use Prisma. Collection: ${_name}`);
  },
  runTransaction: async (_fn: any) => {
    throw new Error('[firebaseAdmin] Firestore is removed. Use Prisma transactions.');
  },
};

/** @deprecated No-op replacement for Firestore FieldValue */
export const FieldValue = {
  serverTimestamp: () => new Date(),
  increment: (n: number) => n,
  arrayUnion: (...items: any[]) => items,
  arrayRemove: (...items: any[]) => items,
  delete: () => undefined,
};

export { prisma };

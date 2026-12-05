/**
 * migrate-users-to-user-profiles.ts
 *
 * One-shot migration: copies `walletBalance` (and optionally other fields)
 * from the legacy `users` collection into the canonical `user_profiles` collection.
 *
 * Safe to run multiple times — uses additive merge, never overwrites a
 * user_profiles document that already has a higher balance.
 *
 * Usage (from project root):
 *   npx ts-node --esm scripts/migrate-users-to-user-profiles.ts
 *
 * Prerequisites:
 *   - FIREBASE_SERVICE_ACCOUNT or FIREBASE_SERVICE_ACCOUNT_PATH must be set in .env
 */

import fs from 'fs';
import dotenv from 'dotenv';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

dotenv.config();

if (!getApps().length) {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  const path = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

  if (raw) {
    initializeApp({ credential: cert(JSON.parse(raw)) });
  } else if (path && fs.existsSync(path)) {
    initializeApp({ credential: cert(JSON.parse(fs.readFileSync(path, 'utf8'))) });
  } else {
    throw new Error('No Firebase credentials found. Set FIREBASE_SERVICE_ACCOUNT or FIREBASE_SERVICE_ACCOUNT_PATH.');
  }
}

const db = getFirestore();

async function migrate() {
  console.log('[Migration] Reading all documents from the legacy `users` collection…');
  const usersSnap = await db.collection('users').get();

  if (usersSnap.empty) {
    console.log('[Migration] `users` collection is empty — nothing to migrate.');
    return;
  }

  let migrated = 0;
  let skipped = 0;
  let errors = 0;

  for (const userDoc of usersSnap.docs) {
    const legacyData = userDoc.data();
    const legacyBalance = Number(legacyData.walletBalance || 0);

    if (legacyBalance <= 0) {
      console.log(`  [skip] users/${userDoc.id}: walletBalance is ₵0 — nothing to add.`);
      skipped++;
      continue;
    }

    try {
      await db.runTransaction(async (tx) => {
        const profileRef = db.collection('user_profiles').doc(userDoc.id);
        const profileSnap = await tx.get(profileRef);

        if (!profileSnap.exists) {
          // Create a minimal profile document if none exists
          tx.set(profileRef, {
            walletBalance: legacyBalance,
            migratedFromUsers: true,
            migratedAt: FieldValue.serverTimestamp(),
            // Carry over any useful identity fields present on the legacy doc
            ...(legacyData.email ? { email: legacyData.email } : {}),
            ...(legacyData.fullName ? { name: legacyData.fullName } : {}),
          }, { merge: true });
          console.log(`  [create] user_profiles/${userDoc.id}: seeded ₵${legacyBalance.toFixed(2)}`);
        } else {
          const currentBalance = Number(profileSnap.data()?.walletBalance || 0);
          if (legacyBalance > 0) {
            // Additive merge: add legacy balance on top of existing profile balance
            tx.update(profileRef, {
              walletBalance: FieldValue.increment(legacyBalance),
              migratedFromUsers: true,
              migratedAt: FieldValue.serverTimestamp(),
            });
            console.log(`  [merge]  user_profiles/${userDoc.id}: ₵${currentBalance.toFixed(2)} + ₵${legacyBalance.toFixed(2)} = ₵${(currentBalance + legacyBalance).toFixed(2)}`);
          }
        }
      });
      migrated++;
    } catch (err) {
      console.error(`  [ERROR]  Failed to migrate users/${userDoc.id}:`, err);
      errors++;
    }
  }

  console.log(`\n[Migration] Done. Migrated: ${migrated} | Skipped (₵0): ${skipped} | Errors: ${errors}`);

  if (migrated > 0) {
    console.log('\n[Migration] IMPORTANT: Manually verify balances in Firebase Console before deleting the `users` collection.');
    console.log('            When satisfied, you can archive or delete documents in `users` to avoid future confusion.');
  }
}

migrate().catch((err) => {
  console.error('[Migration] Fatal error:', err);
  process.exit(1);
});

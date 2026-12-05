/**
 * firebaseSync.ts — REMOVED
 *
 * Real-time Firestore sync has been replaced by REST API calls + Socket.io.
 * This stub keeps existing imports from breaking. Remove once all callers are gone.
 */

/** @deprecated No-op. Data is loaded via REST API in App.tsx. */
export function syncCollection<T extends { id: string }>(
  _collectionName: string,
  _initialData: T[],
  _setState: (data: T[]) => void,
  _onLoaded?: () => void
): () => void {
  return () => {};
}

/** @deprecated No-op. */
export function syncDocument<T>(
  _collectionName: string,
  _docId: string,
  _initialData: T,
  _setState: (data: T) => void
): () => void {
  return () => {};
}

/** @deprecated No-op. Use the REST API directly. */
export async function saveDocument(_collectionName: string, _docId: string, _data: any): Promise<void> {}

/** @deprecated No-op. */
export async function updateDocument(_collectionName: string, _docId: string, _data: any): Promise<void> {}

/** @deprecated No-op. */
export async function deleteDocument(_collectionName: string, _docId: string): Promise<void> {}

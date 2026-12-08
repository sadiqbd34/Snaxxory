import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDocFromServer,
  CollectionReference,
  DocumentReference,
  Firestore
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const primaryApp = getApps().find(a => a.name === '[DEFAULT]') || initializeApp(firebaseConfig);
export const db = getFirestore(primaryApp, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(primaryApp);

const secondaryApp =
  getApps().find(a => a.name === 'snaxxory-admin-approval') ||
  initializeApp(firebaseConfig, 'snaxxory-admin-approval');
export const secondaryAuth = getAuth(secondaryApp);
export const secondaryDb = getFirestore(secondaryApp, firebaseConfig.firestoreDatabaseId);

export const APP_ID = firebaseConfig.projectId || 'snaxxory-a09e8';

export const publicPath = (col: string, id?: string) =>
  id !== undefined
    ? `artifacts/${APP_ID}/public/data/${col}/${String(id)}`
    : `artifacts/${APP_ID}/public/data/${col}`;

export const privatePath = (col: string, id?: string) =>
  id !== undefined
    ? `artifacts/${APP_ID}/private/data/${col}/${String(id)}`
    : `artifacts/${APP_ID}/private/data/${col}`;

export const publicCol = (col: string, firestore: Firestore = db): CollectionReference =>
  collection(firestore, 'artifacts', APP_ID, 'public', 'data', col);

export const publicDoc = (col: string, id: string, firestore: Firestore = db): DocumentReference =>
  doc(firestore, 'artifacts', APP_ID, 'public', 'data', col, String(id));

export const privateCol = (col: string, firestore: Firestore = db): CollectionReference =>
  collection(firestore, 'artifacts', APP_ID, 'private', 'data', col);

export const privateDoc = (col: string, id: string, firestore: Firestore = db): DocumentReference =>
  doc(firestore, 'artifacts', APP_ID, 'private', 'data', col, String(id));

export function sanitizeFirestoreData<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value
      .filter(item => item !== undefined)
      .map(item => sanitizeFirestoreData(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = sanitizeFirestoreData(v);
      }
    }
    return out as T;
  }
  return value;
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

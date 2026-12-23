import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, initializeFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  { experimentalAutoDetectLongPolling: true },
  firebaseConfig.firestoreDatabaseId,
);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const BOOTSTRAPPED_ADMIN_EMAIL = 'pavankumarperumalla952@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  if (!firebaseConfig.projectId || !firebaseConfig.firestoreDatabaseId) {
    console.error('Please check your Firebase configuration.');
    return;
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code ?? '').toLowerCase()
          : '';
      const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();

      // Default-deny permission error confirms the Firestore backend is reachable.
      if (code === 'permission-denied' || message.includes('missing or insufficient permissions')) {
        return;
      }

      if (code === 'not-found' || code === 'invalid-argument') {
        console.error('Please check your Firebase configuration.');
        return;
      }

      const isOfflineOrUnavailable =
        code === 'unavailable' ||
        code === 'deadline-exceeded' ||
        message.includes('the client is offline') ||
        message.includes('could not reach cloud firestore');

      if (isOfflineOrUnavailable && attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 2500));
        continue;
      }

      if (isOfflineOrUnavailable) {
        console.warn(
          'Cloud Firestore is temporarily unreachable. The app will reconnect automatically when the network stabilizes.',
        );
        return;
      }
      return;
    }
  }
}

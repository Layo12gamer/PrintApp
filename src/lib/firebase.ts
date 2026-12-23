import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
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
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore offline or unreachable.');
    }
    return false;
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  const userRef = doc(db, 'users', user.uid);
  try {
    await setDoc(
      userRef,
      {
        uid: user.uid,
        displayName: (user.displayName || 'Usuario de Google').slice(0, 120),
        ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 1024) } : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
  return user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

export function subscribeToAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export interface ChangelogVoteCounts {
  upVotes: number;
  downVotes: number;
}

export type VoteChoice = -1 | 0 | 1;

export function subscribeChangelogVoteCounts(
  onData: (counts: Record<string, ChangelogVoteCounts>) => void,
  onError?: (err: Error) => void
): () => void {
  const colRef = collection(db, 'changelogItems');
  return onSnapshot(
    colRef,
    (snap) => {
      const next: Record<string, ChangelogVoteCounts> = {};
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        next[docSnap.id] = {
          upVotes: typeof d.upVotes === 'number' ? d.upVotes : 0,
          downVotes: typeof d.downVotes === 'number' ? d.downVotes : 0,
        };
      });
      onData(next);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function loadUserVotes(uid: string): Promise<Record<string, VoteChoice>> {
  const colRef = collection(db, 'users', uid, 'votes');
  try {
    const snap = await getDocs(colRef);
    const votes: Record<string, VoteChoice> = {};
    snap.forEach((docSnap) => {
      const v = docSnap.data().vote;
      if (v === 1 || v === -1 || v === 0) {
        votes[docSnap.id] = v;
      }
    });
    return votes;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/votes`);
  }
}

export async function castChangelogVote(
  itemId: string,
  desiredVote: 1 | -1
): Promise<{ nextVote: VoteChoice; counts: ChangelogVoteCounts }> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Inicia sesión con Google para votar.');
  }

  const itemRef = doc(db, 'changelogItems', itemId);
  const voteRef = doc(db, 'users', user.uid, 'votes', itemId);

  try {
    const [itemSnap, voteSnap] = await Promise.all([
      getDoc(itemRef),
      getDoc(voteRef),
    ]);

    const prevVote: VoteChoice =
      voteSnap.exists() && (voteSnap.data().vote === 1 || voteSnap.data().vote === -1)
        ? (voteSnap.data().vote as VoteChoice)
        : 0;
    const nextVote: VoteChoice = prevVote === desiredVote ? 0 : desiredVote;

    const currentUp =
      itemSnap.exists() && typeof itemSnap.data().upVotes === 'number'
        ? itemSnap.data().upVotes
        : 0;
    const currentDown =
      itemSnap.exists() && typeof itemSnap.data().downVotes === 'number'
        ? itemSnap.data().downVotes
        : 0;

    const upDelta = (nextVote === 1 ? 1 : 0) - (prevVote === 1 ? 1 : 0);
    const downDelta = (nextVote === -1 ? 1 : 0) - (prevVote === -1 ? 1 : 0);
    const nextUp = Math.max(0, currentUp + upDelta);
    const nextDown = Math.max(0, currentDown + downDelta);

    const batch = writeBatch(db);
    batch.set(voteRef, {
      uid: user.uid,
      itemId,
      vote: nextVote,
      updatedAt: serverTimestamp(),
    });
    batch.set(itemRef, {
      id: itemId,
      upVotes: nextUp,
      downVotes: nextDown,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      nextVote,
      counts: { upVotes: nextUp, downVotes: nextDown },
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `changelogItems/${itemId}`
    );
  }
}

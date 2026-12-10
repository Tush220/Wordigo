import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  deleteDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { ChildProfile, LearningProgress, PracticeSession } from '../types/wordigo';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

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

// Validate Firestore configuration on boot (runs once)
async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Wordigo is running in offline-first mode; cloud sync will resume when online.');
    }
  }
}
void testConnection();

export async function signInParentWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutParent(): Promise<void> {
  await signOut(auth);
}

function clampString(value: string, maxLen: number, fallback: string): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function clampList(arr: string[], maxItems: number): string[] {
  return Array.from(new Set(arr.filter((item) => typeof item === 'string' && item.length > 0)))
    .slice(0, maxItems)
    .map((item) => item.slice(0, 80));
}

export async function syncChildStateToCloud(
  user: User,
  profile: ChildProfile,
  progress: LearningProgress
): Promise<void> {
  if (!user.uid || !user.emailVerified) return;

  const userPath = `users/${user.uid}`;
  const progressPath = `users/${user.uid}/progress/summary`;

  try {
    const existingProfileSnap = await getDoc(doc(db, 'users', user.uid));
    const clampedAge = profile.childAge === 6 || profile.childAge === 7 || profile.childAge === 8 ? profile.childAge : 7;
    const clampedRate = Math.min(1.2, Math.max(0.7, Number(profile.speechRate) || 0.9));

    const profilePayload = {
      ownerId: user.uid,
      childAge: clampedAge,
      childAvatar: clampString(profile.childAvatar, 40, 'kiko'),
      explorerTitle: clampString(profile.explorerTitle, 60, 'Star Explorer'),
      mascotAccessory: clampString(profile.mascotAccessory, 40, 'teal-scarf'),
      parentalConsentAccepted: Boolean(profile.parentalConsentAccepted),
      speechRate: clampedRate,
      hinglishSupport: Boolean(profile.hinglishSupport),
      soundEffects: Boolean(profile.soundEffects),
      micEnabled: Boolean(profile.micEnabled),
      voicePreset: clampString(profile.voicePreset, 40, 'aanya-warm'),
      preferredVoiceURI: clampString(profile.preferredVoiceURI, 120, 'natural-indian'),
      updatedAt: serverTimestamp(),
      ...(existingProfileSnap.exists() ? {} : { createdAt: serverTimestamp() }),
    };

    await setDoc(doc(db, 'users', user.uid), profilePayload, { merge: existingProfileSnap.exists() });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  try {
    const progressPayload = {
      ownerId: user.uid,
      totalStars: Math.min(1000000, Math.max(0, Math.floor(progress.totalStars))),
      xp: Math.min(10000000, Math.max(0, Math.floor(progress.xp))),
      streakDays: Math.min(10000, Math.max(0, Math.floor(progress.streakDays))),
      lastPracticeDate: clampString(progress.lastPracticeDate, 32, new Date().toISOString().slice(0, 10)),
      lastDailyBonusClaimDate: (progress.lastDailyBonusClaimDate || '').slice(0, 32),
      completedLessonIds: clampList(progress.completedLessonIds, 100),
      masteredWordIds: clampList(progress.masteredWordIds, 100),
      unlockedAccessoryIds: clampList(progress.unlockedAccessoryIds, 30),
      unlockedBadgeIds: clampList(progress.unlockedBadgeIds, 30),
      totalMinutesPracticed: Math.min(1000000, Math.max(0, Math.floor(progress.totalMinutesPracticed))),
      speakingSessionsCount: Math.min(100000, Math.max(0, Math.floor(progress.speakingSessionsCount))),
      listeningSessionsCount: Math.min(100000, Math.max(0, Math.floor(progress.listeningSessionsCount))),
      gamesWonCount: Math.min(100000, Math.max(0, Math.floor(progress.gamesWonCount))),
      dailyMissionProgress: Math.min(20, Math.max(0, Math.floor(progress.dailyMissionProgress))),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'users', user.uid, 'progress', 'summary'), progressPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, progressPath);
  }
}

export async function logSessionToCloud(
  user: User,
  session: PracticeSession
): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  const safeId = session.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `sess_${Date.now()}`;
  const sessionPath = `users/${user.uid}/sessions/${safeId}`;
  try {
    await setDoc(doc(db, 'users', user.uid, 'sessions', safeId), {
      ownerId: user.uid,
      type: session.type,
      worldId: clampString(session.worldId, 64, 'everyday-words'),
      title: clampString(session.title, 100, 'Practice Session'),
      starsEarned: Math.min(50, Math.max(0, Math.floor(session.starsEarned))),
      accuracyScore: Math.min(100, Math.max(0, Math.floor(session.accuracyScore))),
      durationSeconds: Math.min(7200, Math.max(0, Math.floor(session.durationSeconds))),
      usedVoice: Boolean(session.usedVoice),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, sessionPath);
  }
}

export async function fetchChildStateFromCloud(user: User): Promise<{
  profile: Partial<ChildProfile> | null;
  progress: Partial<LearningProgress> | null;
  sessions: PracticeSession[];
}> {
  if (!user.uid) return { profile: null, progress: null, sessions: [] };

  let profile: Partial<ChildProfile> | null = null;
  let progress: Partial<LearningProgress> | null = null;
  const sessions: PracticeSession[] = [];

  try {
    const pSnap = await getDoc(doc(db, 'users', user.uid));
    if (pSnap.exists()) {
      const d = pSnap.data();
      profile = {
        childAge: d.childAge,
        childAvatar: d.childAvatar,
        explorerTitle: d.explorerTitle,
        mascotAccessory: d.mascotAccessory,
        parentalConsentAccepted: d.parentalConsentAccepted,
        speechRate: d.speechRate,
        hinglishSupport: d.hinglishSupport,
        soundEffects: d.soundEffects,
        micEnabled: d.micEnabled,
        voicePreset: d.voicePreset || 'aanya-warm',
        preferredVoiceURI: d.preferredVoiceURI || 'natural-indian',
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
  }

  try {
    const progSnap = await getDoc(doc(db, 'users', user.uid, 'progress', 'summary'));
    if (progSnap.exists()) {
      const d = progSnap.data();
      progress = {
        totalStars: d.totalStars,
        xp: d.xp,
        streakDays: d.streakDays,
        lastPracticeDate: d.lastPracticeDate,
        lastDailyBonusClaimDate: typeof d.lastDailyBonusClaimDate === 'string' ? d.lastDailyBonusClaimDate : '',
        completedLessonIds: Array.isArray(d.completedLessonIds) ? d.completedLessonIds : [],
        masteredWordIds: Array.isArray(d.masteredWordIds) ? d.masteredWordIds : [],
        unlockedAccessoryIds: Array.isArray(d.unlockedAccessoryIds) ? d.unlockedAccessoryIds : [],
        unlockedBadgeIds: Array.isArray(d.unlockedBadgeIds) ? d.unlockedBadgeIds : [],
        totalMinutesPracticed: d.totalMinutesPracticed,
        speakingSessionsCount: d.speakingSessionsCount,
        listeningSessionsCount: d.listeningSessionsCount,
        gamesWonCount: d.gamesWonCount,
        dailyMissionProgress: d.dailyMissionProgress,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${user.uid}/progress/summary`);
  }

  try {
    const q = query(
      collection(db, 'users', user.uid, 'sessions'),
      where('ownerId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      sessions.push({
        id: docSnap.id,
        type: d.type,
        worldId: d.worldId,
        title: d.title,
        starsEarned: d.starsEarned,
        accuracyScore: d.accuracyScore,
        durationSeconds: d.durationSeconds,
        usedVoice: Boolean(d.usedVoice),
        timestamp: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/sessions`);
  }

  return { profile, progress, sessions };
}

export async function clearCloudChildData(user: User): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'sessions'),
      where('ownerId', '==', user.uid),
      limit(50)
    );
    const snap = await getDocs(q);
    for (const docSnap of snap.docs) {
      await deleteDoc(docSnap.ref);
    }
    await deleteDoc(doc(db, 'users', user.uid, 'progress', 'summary'));
    await deleteDoc(doc(db, 'users', user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}`);
  }
}

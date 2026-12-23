import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BookmarkItem,
  FrameColorId,
  FrameStyle,
  MushafMode,
  NumeralStyle,
  ScrollSpeed,
  SpreadMode,
  StoppingPoint,
  ThemeId,
} from '../types/quran';

export type DeviceKind = 'tv' | 'phone' | 'tablet' | 'web';

export interface CloudPreferences {
  theme: ThemeId;
  mushafMode: MushafMode;
  numeralStyle: NumeralStyle;
  frameStyle: FrameStyle;
  frameColor: FrameColorId;
  fontSize: number;
  spreadMode: SpreadMode;
  scrollSpeed: ScrollSpeed;
  reciterId: string;
  tafsirEdition: string;
  autoAdhkarEnabled: boolean;
}

export interface CloudReadingState {
  uid: string;
  currentPage: number;
  lastDevice: DeviceKind;
  sessionId: string;
  clientUpdatedAt: number;
  hasStoppingPoint: boolean;
  stoppingPoint: StoppingPoint | null;
  stoppingDevice: DeviceKind;
  preferences: CloudPreferences;
}

export interface CloudAdhkarState {
  uid: string;
  categoryId: string;
  dhikrId: string;
  currentIndex: number;
  remainingCount: number;
  lastDevice: DeviceKind;
  sessionId: string;
  clientUpdatedAt: number;
}

const DEVICE_STORAGE_KEY = 'alnoor_device_kind_v1';
const SESSION_STORAGE_KEY = 'alnoor_sync_session_id_v1';

const VALID_DEVICES: DeviceKind[] = ['tv', 'phone', 'tablet', 'web'];
const VALID_MUSHAF_MODES: MushafMode[] = [
  'classic',
  'tajweed',
  'dar-marifah',
  'kuwait',
  'bahrain',
];

export function sanitizeId(raw: string, maxLen = 64): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, maxLen);
  return cleaned || 'item_1';
}

export function detectDefaultDeviceKind(): DeviceKind {
  if (typeof window === 'undefined') return 'web';
  const ua = navigator.userAgent.toLowerCase();
  if (
    /smart-tv|smarttv|googletv|android tv|appletv|tizen|webos|viera|bravia|hbbtv|aftb|afts|aftm|aftt|crkey/.test(
      ua
    )
  ) {
    return 'tv';
  }
  if (/iphone|ipod|android.*mobile|windows phone/.test(ua)) {
    return 'phone';
  }
  if (/ipad|tablet|playbook|silk/.test(ua)) {
    return 'tablet';
  }
  if (window.innerWidth >= 1200 && window.innerHeight >= 680 && !('ontouchstart' in window)) {
    return 'tv';
  }
  if (window.innerWidth <= 767) {
    return 'phone';
  }
  return 'web';
}

export function getSavedDeviceKind(): DeviceKind {
  try {
    const raw = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (raw && VALID_DEVICES.includes(raw as DeviceKind)) {
      return raw as DeviceKind;
    }
  } catch {
    // ignore storage restriction
  }
  return detectDefaultDeviceKind();
}

export function setSavedDeviceKind(kind: DeviceKind): void {
  try {
    localStorage.setItem(DEVICE_STORAGE_KEY, kind);
  } catch {
    // ignore storage restriction
  }
}

export function getDeviceLabelAr(kind?: string): string {
  switch (kind) {
    case 'tv':
      return 'التلفاز';
    case 'phone':
      return 'الهاتف';
    case 'tablet':
      return 'الجهاز اللوحي';
    default:
      return 'المتصفح';
  }
}

export function getOrCreateSyncSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_\-]{4,64}$/.test(existing)) {
      return existing;
    }
    const generated = sanitizeId(
      `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      48
    );
    sessionStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return sanitizeId(`s_${Date.now().toString(36)}`, 48);
  }
}

function clampInt(val: number, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function safeString(val: string | undefined | null, maxLen: number, fallback = ''): string {
  const s = (val ?? '').trim();
  if (!s) return fallback;
  return s.slice(0, maxLen);
}

export async function ensureSubscriberDocuments(
  user: User,
  deviceKind: DeviceKind
): Promise<void> {
  const uid = sanitizeId(user.uid, 128);
  const profilePath = `users/${uid}`;
  const profileRef = doc(db, 'users', uid);

  const displayName = safeString(user.displayName, 120, 'مشترك المصحف');
  const photoUrl = safeString(user.photoURL, 500, '');
  const safeDevice: DeviceKind = VALID_DEVICES.includes(deviceKind) ? deviceKind : 'web';

  try {
    const snap = await getDoc(profileRef);
    if (!snap.exists()) {
      await setDoc(profileRef, {
        uid,
        displayName,
        photoUrl,
        lastDevice: safeDevice,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data();
      if (
        existingData.displayName !== displayName ||
        existingData.photoUrl !== photoUrl ||
        existingData.lastDevice !== safeDevice
      ) {
        await updateDoc(profileRef, {
          displayName,
          photoUrl,
          lastDevice: safeDevice,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  const email = safeString(user.email, 254, '');
  if (email.length >= 3) {
    const privatePath = `users/${uid}/private/info`;
    const privateRef = doc(db, 'users', uid, 'private', 'info');
    try {
      const privSnap = await getDoc(privateRef);
      if (!privSnap.exists()) {
        await setDoc(privateRef, {
          uid,
          email,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (privSnap.data().email !== email) {
        await updateDoc(privateRef, {
          email,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }
  }
}

export async function saveReadingSyncToCloud(
  uid: string,
  state: {
    currentPage: number;
    lastDevice: DeviceKind;
    sessionId: string;
    clientUpdatedAt: number;
    stoppingPoint: StoppingPoint | null;
    preferences: CloudPreferences;
  },
  docAlreadyExists: boolean
): Promise<void> {
  const safeUid = sanitizeId(uid, 128);
  const path = `users/${safeUid}/sync/reading`;
  const ref = doc(db, 'users', safeUid, 'sync', 'reading');

  const safeDevice: DeviceKind = VALID_DEVICES.includes(state.lastDevice)
    ? state.lastDevice
    : 'web';
  const sp = state.stoppingPoint;
  const hasStoppingPoint = Boolean(sp && sp.page >= 1 && sp.page <= 605);
  const stoppingDevice: DeviceKind =
    sp?.device && VALID_DEVICES.includes(sp.device as DeviceKind)
      ? (sp.device as DeviceKind)
      : safeDevice;

  const mutablePayload = {
    currentPage: clampInt(state.currentPage, 1, 605, 1),
    lastDevice: safeDevice,
    sessionId: sanitizeId(state.sessionId, 64),
    clientUpdatedAt: Math.max(0, Math.round(state.clientUpdatedAt || Date.now())),
    hasStoppingPoint,
    stoppingSurahNumber: hasStoppingPoint && sp ? clampInt(sp.surahNumber, 0, 114, 1) : 0,
    stoppingSurahName: hasStoppingPoint && sp ? safeString(sp.surahName, 80, '') : '',
    stoppingAyahNumber: hasStoppingPoint && sp ? clampInt(sp.ayahNumberInSurah, 0, 286, 1) : 0,
    stoppingGlobalAyah: hasStoppingPoint && sp ? clampInt(sp.globalAyahNumber, 0, 6236, 1) : 0,
    stoppingPage: hasStoppingPoint && sp ? clampInt(sp.page, 0, 605, 1) : 0,
    stoppingPreview: hasStoppingPoint && sp ? safeString(sp.versePreview, 480, '') : '',
    stoppingDevice,
    stoppingUpdatedAt:
      hasStoppingPoint && sp ? Math.max(0, Math.round(sp.updatedAt || Date.now())) : 0,
    theme: safeString(state.preferences.theme, 30, 'parchment'),
    mushafMode: VALID_MUSHAF_MODES.includes(state.preferences.mushafMode)
      ? state.preferences.mushafMode
      : 'classic',
    numeralStyle: state.preferences.numeralStyle === 'english' ? 'english' : 'arabic',
    frameStyle: safeString(state.preferences.frameStyle, 30, 'ornate'),
    frameColor: safeString(state.preferences.frameColor, 30, 'emerald'),
    fontSize: clampInt(state.preferences.fontSize, 18, 48, 26),
    spreadMode: state.preferences.spreadMode === 2 ? 2 : 1,
    scrollSpeed: clampInt(state.preferences.scrollSpeed, 1, 10, 4),
    reciterId: safeString(state.preferences.reciterId, 60, 'ar.alafasy'),
    tafsirEdition: safeString(state.preferences.tafsirEdition, 60, 'ar.muyassar'),
    autoAdhkarEnabled: Boolean(state.preferences.autoAdhkarEnabled),
    updatedAt: serverTimestamp(),
  };

  try {
    if (!docAlreadyExists) {
      const existingSnap = await getDoc(ref);
      if (!existingSnap.exists()) {
        await setDoc(ref, {
          uid: safeUid,
          ...mutablePayload,
          createdAt: serverTimestamp(),
        });
        return;
      }
    }
    await updateDoc(ref, mutablePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeReadingSync(
  uid: string,
  onState: (cloudState: CloudReadingState | null) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid, 128);
  const path = `users/${safeUid}/sync/reading`;
  const ref = doc(db, 'users', safeUid, 'sync', 'reading');

  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onState(null);
        return;
      }
      const d = snap.data();
      const hasStopping = Boolean(d.hasStoppingPoint && Number(d.stoppingPage) >= 1);
      const stoppingPoint: StoppingPoint | null = hasStopping
        ? {
            surahNumber: clampInt(Number(d.stoppingSurahNumber), 1, 114, 1),
            surahName: safeString(String(d.stoppingSurahName || ''), 80, 'سورة'),
            ayahNumberInSurah: clampInt(Number(d.stoppingAyahNumber), 1, 286, 1),
            globalAyahNumber: clampInt(Number(d.stoppingGlobalAyah), 1, 6236, 1),
            page: clampInt(Number(d.stoppingPage), 1, 605, 1),
            versePreview: safeString(String(d.stoppingPreview || ''), 480, ''),
            updatedAt: Number(d.stoppingUpdatedAt) || Date.now(),
            device: VALID_DEVICES.includes(d.stoppingDevice)
              ? (d.stoppingDevice as DeviceKind)
              : 'web',
          }
        : null;

      onState({
        uid: safeUid,
        currentPage: clampInt(Number(d.currentPage), 1, 605, 1),
        lastDevice: VALID_DEVICES.includes(d.lastDevice) ? (d.lastDevice as DeviceKind) : 'web',
        sessionId: String(d.sessionId || ''),
        clientUpdatedAt: Number(d.clientUpdatedAt) || 0,
        hasStoppingPoint: hasStopping,
        stoppingPoint,
        stoppingDevice: VALID_DEVICES.includes(d.stoppingDevice)
          ? (d.stoppingDevice as DeviceKind)
          : 'web',
        preferences: {
          theme: safeString(String(d.theme || 'parchment'), 30, 'parchment') as ThemeId,
          mushafMode: VALID_MUSHAF_MODES.includes(d.mushafMode as MushafMode)
            ? (d.mushafMode as MushafMode)
            : 'classic',
          numeralStyle: d.numeralStyle === 'english' ? 'english' : 'arabic',
          frameStyle: safeString(String(d.frameStyle || 'ornate'), 30, 'ornate') as FrameStyle,
          frameColor: safeString(String(d.frameColor || 'emerald'), 30, 'emerald') as FrameColorId,
          fontSize: clampInt(Number(d.fontSize), 18, 48, 26),
          spreadMode: Number(d.spreadMode) === 2 ? 2 : 1,
          scrollSpeed: clampInt(Number(d.scrollSpeed), 1, 10, 4),
          reciterId: safeString(String(d.reciterId || 'ar.alafasy'), 60, 'ar.alafasy'),
          tafsirEdition: safeString(String(d.tafsirEdition || 'ar.muyassar'), 60, 'ar.muyassar'),
          autoAdhkarEnabled: Boolean(d.autoAdhkarEnabled),
        },
      });
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Error already logged cleanly
      }
    }
  );
}

export async function saveAdhkarSyncToCloud(
  uid: string,
  state: {
    categoryId: string;
    dhikrId: string;
    currentIndex: number;
    remainingCount: number;
    lastDevice: DeviceKind;
    sessionId: string;
    clientUpdatedAt: number;
  },
  docAlreadyExists: boolean
): Promise<void> {
  const safeUid = sanitizeId(uid, 128);
  const path = `users/${safeUid}/sync/adhkar`;
  const ref = doc(db, 'users', safeUid, 'sync', 'adhkar');

  const safeDevice: DeviceKind = VALID_DEVICES.includes(state.lastDevice)
    ? state.lastDevice
    : 'web';

  const mutablePayload = {
    categoryId: sanitizeId(state.categoryId, 40),
    dhikrId: sanitizeId(state.dhikrId, 40),
    currentIndex: clampInt(state.currentIndex, 0, 200, 0),
    remainingCount: clampInt(state.remainingCount, 0, 1000, 1),
    lastDevice: safeDevice,
    sessionId: sanitizeId(state.sessionId, 64),
    clientUpdatedAt: Math.max(0, Math.round(state.clientUpdatedAt || Date.now())),
    updatedAt: serverTimestamp(),
  };

  try {
    if (!docAlreadyExists) {
      const existingSnap = await getDoc(ref);
      if (!existingSnap.exists()) {
        await setDoc(ref, {
          uid: safeUid,
          ...mutablePayload,
          createdAt: serverTimestamp(),
        });
        return;
      }
    }
    await updateDoc(ref, mutablePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeAdhkarSync(
  uid: string,
  onState: (cloudState: CloudAdhkarState | null) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid, 128);
  const path = `users/${safeUid}/sync/adhkar`;
  const ref = doc(db, 'users', safeUid, 'sync', 'adhkar');

  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onState(null);
        return;
      }
      const d = snap.data();
      onState({
        uid: safeUid,
        categoryId: sanitizeId(String(d.categoryId || 'morning'), 40),
        dhikrId: sanitizeId(String(d.dhikrId || 'm-1'), 40),
        currentIndex: clampInt(Number(d.currentIndex), 0, 200, 0),
        remainingCount: clampInt(Number(d.remainingCount), 0, 1000, 1),
        lastDevice: VALID_DEVICES.includes(d.lastDevice) ? (d.lastDevice as DeviceKind) : 'web',
        sessionId: String(d.sessionId || ''),
        clientUpdatedAt: Number(d.clientUpdatedAt) || 0,
      });
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Error already logged cleanly
      }
    }
  );
}

export async function saveBookmarkToCloud(uid: string, bookmark: BookmarkItem): Promise<void> {
  const safeUid = sanitizeId(uid, 128);
  const safeId = sanitizeId(bookmark.id || `ayah_${bookmark.globalAyahNumber}`, 64);
  const path = `users/${safeUid}/bookmarks/${safeId}`;
  const ref = doc(db, 'users', safeUid, 'bookmarks', safeId);

  const payload = {
    uid: safeUid,
    id: safeId,
    surahNumber: clampInt(bookmark.surahNumber, 1, 114, 1),
    surahName: safeString(bookmark.surahName, 80, 'سورة'),
    ayahNumberInSurah: clampInt(bookmark.ayahNumberInSurah, 1, 286, 1),
    globalAyahNumber: clampInt(bookmark.globalAyahNumber, 1, 6236, 1),
    page: clampInt(bookmark.page, 1, 605, 1),
    versePreview: safeString(bookmark.versePreview, 480, 'آية كريمة'),
    savedAtMs: Math.max(0, Math.round(bookmark.updatedAt || Date.now())),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        surahNumber: payload.surahNumber,
        surahName: payload.surahName,
        ayahNumberInSurah: payload.ayahNumberInSurah,
        globalAyahNumber: payload.globalAyahNumber,
        page: payload.page,
        versePreview: payload.versePreview,
        savedAtMs: payload.savedAtMs,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBookmarkFromCloud(uid: string, bookmarkId: string): Promise<void> {
  const safeUid = sanitizeId(uid, 128);
  const safeId = sanitizeId(bookmarkId, 64);
  const path = `users/${safeUid}/bookmarks/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'bookmarks', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeBookmarks(
  uid: string,
  onBookmarks: (items: BookmarkItem[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid, 128);
  const path = `users/${safeUid}/bookmarks`;
  const q = query(
    collection(db, 'users', safeUid, 'bookmarks'),
    where('uid', '==', safeUid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snap) => {
      const items: BookmarkItem[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          surahNumber: clampInt(Number(d.surahNumber), 1, 114, 1),
          surahName: safeString(String(d.surahName || ''), 80, 'سورة'),
          ayahNumberInSurah: clampInt(Number(d.ayahNumberInSurah), 1, 286, 1),
          globalAyahNumber: clampInt(Number(d.globalAyahNumber), 1, 6236, 1),
          page: clampInt(Number(d.page), 1, 605, 1),
          versePreview: safeString(String(d.versePreview || ''), 480, ''),
          updatedAt: Number(d.savedAtMs) || Date.now(),
        };
      });
      items.sort((a, b) => b.updatedAt - a.updatedAt);
      onBookmarks(items);
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Error already logged
      }
    }
  );
}

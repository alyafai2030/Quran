import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  inMemoryPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_AUTH_SETTINGS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

function createResilientAuth(firebaseApp: FirebaseApp): Auth {
  try {
    return initializeAuth(firebaseApp, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
        inMemoryPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(firebaseApp);
  }
}

export const auth = createResilientAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isStandalonePwaOrMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  const ua = navigator.userAgent.toLowerCase();
  const isMobileOrTv =
    /iphone|ipad|ipod|android|mobile|smart-tv|smarttv|googletv|tizen|webos|aftb|afts|aftm/.test(
      ua
    );
  return Boolean(isStandalone || isMobileOrTv);
}

export function getFirebaseAuthErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof err.code === 'string') {
    return err.code;
  }
  const msg = err instanceof Error ? err.message : String(err || '');
  const match = msg.match(/auth\/[a-z0-9-]+/i);
  return match ? match[0] : '';
}

export function formatAuthErrorArabic(err: unknown): string {
  const code = getFirebaseAuthErrorCode(err);
  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية. يمكنك تجربة خيار «الدخول عبر إعادة التوجيه» بالأسفل.';
    case 'auth/popup-blocked':
      return 'المتصفح منع النافذة المنبثقة. اضغط على «الدخول عبر إعادة التوجيه» بالأسفل لإتمام تسجيل الدخول مباشرة.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'هذا المتصفح لا يدعم النوافذ المنبثقة أو قيّد التخزين. استخدم «الدخول عبر إعادة التوجيه» أو افتح التطبيق في متصفح Chrome أو Safari.';
    case 'auth/web-storage-unsupported':
      return 'المتصفح يعطّل ملفات الارتباط أو التخزين المحلي. يرجى تفعيل Cookies والتخزين في إعدادات المتصفح ثم المحاولة مجدداً.';
    case 'auth/unauthorized-domain':
      return `النطاق الحالي (${currentHost || 'غير معروف'}) غير مضاف في قائمة النطاقات المصرح بها في Firebase Auth. افتح التطبيق عبر الرابط الرسمي أو أضف النطاق في وحدة تحكم Firebase.`;
    case 'auth/network-request-failed':
      return 'تعذر الاتصال بخوادم تسجيل الدخول. تأكد من اتصال الإنترنت على الجهاز ثم حاول مرة أخرى.';
    case 'auth/iframe-redirect-blocked':
      return 'لا يمكن إتمام إعادة التوجيه داخل إطار المعاينة المضمن. افتح الرابط مباشرة في متصفح الهاتف أو التلفاز ثم سجّل الدخول.';
    case 'auth/user-disabled':
      return 'تم تعطيل هذا الحساب. يرجى تجربة حساب Google آخر.';
    case 'auth/internal-error':
      return 'حدث خطأ مؤقت من المتصفح أثناء المصادقة. جرّب «الدخول عبر إعادة التوجيه» أو أعد تحميل الصفحة.';
    default:
      return code
        ? `تعذر إتمام تسجيل الدخول (${code}). جرّب خيار «الدخول عبر إعادة التوجيه» بالأسفل أو افتح التطبيق في متصفح Chrome / Safari.`
        : 'تعذر تسجيل الدخول حالياً. جرّب خيار «الدخول عبر إعادة التوجيه» بالأسفل أو تأكد من الاتصال بالإنترنت.';
  }
}

export type SignInOutcome =
  | { status: 'signed_in'; user: User }
  | { status: 'redirecting' };

// Resolve any pending signInWithRedirect result immediately on app startup
let pendingRedirectPromise: Promise<{ user: User | null; error: unknown | null }> | null = null;

export function resolvePendingRedirectSignIn(): Promise<{
  user: User | null;
  error: unknown | null;
}> {
  if (!pendingRedirectPromise) {
    pendingRedirectPromise = getRedirectResult(auth, browserPopupRedirectResolver)
      .then((result) => ({ user: result?.user ?? null, error: null }))
      .catch((error) => {
        const code = getFirebaseAuthErrorCode(error);
        if (code === 'auth/no-auth-event' || code === 'auth/cancelled-popup-request') {
          return { user: null, error: null };
        }
        return { user: null, error };
      });
  }
  return pendingRedirectPromise;
}

void resolvePendingRedirectSignIn();

export async function signInWithGoogleAccount(
  mode: 'auto' | 'popup' | 'redirect' = 'auto'
): Promise<SignInOutcome> {
  const inIframe = isRunningInIframe();

  if (mode === 'redirect') {
    if (inIframe) {
      const err = new Error('auth/iframe-redirect-blocked');
      (err as Error & { code?: string }).code = 'auth/iframe-redirect-blocked';
      throw err;
    }
    await signInWithRedirect(auth, googleProvider, browserPopupRedirectResolver);
    return { status: 'redirecting' };
  }

  try {
    const result = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
    return { status: 'signed_in', user: result.user };
  } catch (err) {
    const code = getFirebaseAuthErrorCode(err);
    const shouldFallbackToRedirect =
      mode === 'auto' &&
      !inIframe &&
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/internal-error' ||
        (isStandalonePwaOrMobile() && code === 'auth/cancelled-popup-request'));

    if (shouldFallbackToRedirect) {
      await signInWithRedirect(auth, googleProvider, browserPopupRedirectResolver);
      return { status: 'redirecting' };
    }
    throw err;
  }
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

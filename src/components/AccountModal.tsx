import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  ExternalLink,
  Laptop,
  LogIn,
  LogOut,
  RefreshCw,
  Smartphone,
  Tablet,
  Tv,
  UserCircle2,
  X,
} from 'lucide-react';
import type { StoppingPoint } from '../types/quran';
import {
  getDeviceLabelAr,
  type CloudReadingState,
  type DeviceKind,
} from '../services/syncService';
import {
  FIREBASE_AUTH_SETTINGS_URL,
  formatAuthErrorArabic,
  getFirebaseAuthErrorCode,
  isRunningInIframe,
  type SignInOutcome,
} from '../firebase';
import { useNumeralFormat } from '../context/NumeralContext';

interface AccountModalProps {
  open: boolean;
  user: User | null;
  authReady: boolean;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  syncError: string | null;
  initialAuthError: string | null;
  deviceKind: DeviceKind;
  onChangeDeviceKind: (kind: DeviceKind) => void;
  currentPage: number;
  stoppingPoint: StoppingPoint | null;
  cloudState: CloudReadingState | null;
  onSignIn: (mode?: 'auto' | 'popup' | 'redirect') => Promise<SignInOutcome>;
  onSignOut: () => Promise<void>;
  onRetrySync: () => Promise<void>;
  onSaveCurrentNow: () => Promise<void>;
  onResumeCloudPosition: () => void;
  onClose: () => void;
}

const DEVICE_OPTIONS: Array<{ id: DeviceKind; label: string; icon: typeof Tv }> = [
  { id: 'tv', label: 'التلفاز', icon: Tv },
  { id: 'phone', label: 'الهاتف', icon: Smartphone },
  { id: 'tablet', label: 'لوحي', icon: Tablet },
  { id: 'web', label: 'كمبيوتر', icon: Laptop },
];

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  user,
  authReady,
  syncStatus,
  syncError,
  initialAuthError,
  deviceKind,
  onChangeDeviceKind,
  currentPage,
  stoppingPoint,
  cloudState,
  onSignIn,
  onSignOut,
  onRetrySync,
  onSaveCurrentNow,
  onResumeCloudPosition,
  onClose,
}) => {
  const { formatNum } = useNumeralFormat();
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedHost, setCopiedHost] = useState(false);

  useEffect(() => {
    if (open) {
      setErrorMsg(initialAuthError);
      setErrorCode(initialAuthError ? getFirebaseAuthErrorCode(initialAuthError) : '');
    }
  }, [open, initialAuthError]);

  if (!open) return null;

  const cloudStopping = cloudState?.stoppingPoint ?? stoppingPoint;
  const cloudPage = cloudStopping?.page ?? cloudState?.currentPage ?? null;
  const cloudSourceDevice = cloudStopping?.device ?? cloudState?.lastDevice;
  const inIframe = isRunningInIframe();
  const directUrl =
    typeof window !== 'undefined' ? window.location.href.split('#')[0] : '';

  const handleSignInClick = async (mode: 'auto' | 'redirect') => {
    setErrorMsg(null);
    setErrorCode('');
    setBusy(true);
    try {
      const outcome = await onSignIn(mode);
      if (outcome.status === 'redirecting') {
        return;
      }
    } catch (err) {
      setErrorCode(getFirebaseAuthErrorCode(err));
      setErrorMsg(formatAuthErrorArabic(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRetrySyncClick = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await onRetrySync();
    } catch {
      setErrorMsg('تعذر إعادة المزامنة مع السحابة حالياً.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNowClick = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await onSaveCurrentNow();
    } catch {
      setErrorMsg('تعذر حفظ الموضع في السحابة حالياً.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOutClick = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await onSignOut();
    } catch {
      setErrorMsg('تعذر تسجيل الخروج حالياً.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!directUrl) return;
    try {
      await navigator.clipboard.writeText(directUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const handleCopyHost = async () => {
    if (!currentHost) return;
    try {
      await navigator.clipboard.writeText(currentHost);
      setCopiedHost(true);
      window.setTimeout(() => setCopiedHost(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const formatTime = (ts?: number) => {
    if (!ts) return '';
    try {
      return new Intl.DateTimeFormat('ar-SA', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(ts));
    } catch {
      return '';
    }
  };

  const displayedError = errorMsg || (user && syncStatus === 'error' ? syncError : null);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="حساب المشترك والمزامنة"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        dir="rtl"
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl p-5 shadow-2xl space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--accent)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 pb-3"
          style={{ borderBottom: '1px solid var(--border-hairline)' }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">حساب المشترك والمزامنة</h2>
              <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                أكمل القراءة على الهاتف من نفس الموضع المحفوظ على التلفاز
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الحساب"
            className="tv-focusable p-2 rounded-lg cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Device Identifier Selector (TV / Phone / Tablet / PC) */}
        <div
          className="rounded-xl p-3 space-y-2"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            هذا الجهاز الحالي:
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {DEVICE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = deviceKind === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeDeviceKind(opt.id)}
                  className="tv-focusable flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                    color: active ? 'var(--accent-fg)' : 'var(--text-primary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <Icon className="w-4 h-4" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {displayedError && (
          <div
            className="rounded-xl p-3 text-xs font-medium space-y-2 leading-relaxed"
            style={{
              backgroundColor: 'rgba(220, 38, 38, 0.12)',
              color: '#dc2626',
              border: '1px solid rgba(220, 38, 38, 0.35)',
            }}
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{displayedError}</span>
            </div>
            {errorCode === 'auth/unauthorized-domain' && currentHost && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyHost}
                  className="tv-focusable inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer"
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#991b1b',
                    border: '1px solid rgba(220, 38, 38, 0.35)',
                  }}
                >
                  {copiedHost ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedHost ? 'تم نسخ النطاق' : `نسخ النطاق (${currentHost})`}</span>
                </button>
                <a
                  href={FIREBASE_AUTH_SETTINGS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tv-focusable inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold"
                  style={{
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                  }}
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>فتح إعدادات Firebase Auth</span>
                </a>
              </div>
            )}
            {user && syncStatus === 'error' && (
              <button
                type="button"
                disabled={busy}
                onClick={handleRetrySyncClick}
                className="tv-focusable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer"
                style={{
                  backgroundColor: '#dc2626',
                  color: '#ffffff',
                }}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                <span>إعادة محاولة المزامنة الآن</span>
              </button>
            )}
          </div>
        )}

        {!authReady ? (
          <div className="py-8 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
            جاري التحقق من حالة الحساب...
          </div>
        ) : !user ? (
          <div className="space-y-3">
            <div
              className="rounded-xl p-3.5 space-y-1.5 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                مزامنة فورية بين التلفاز والهاتف
              </p>
              <p>
                سجّل الدخول بنفس حساب Google على أجهزتك؛ سيتم حفظ آخر صفحة وآية توقفت عندها
                وعلاماتك المرجعية وموضع قراءة الأذكار فقط، بينما تبقى جميع الإعدادات خاصة بكل جهاز.
              </p>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => handleSignInClick('auto')}
              className="tv-focusable w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <LogIn className="w-4 h-4" />
              <span>{busy ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول بحساب Google'}</span>
            </button>

            {!inIframe && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSignInClick('redirect')}
                className="tv-focusable w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <ExternalLink className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                <span>الدخول عبر إعادة التوجيه (مناسب للهاتف والتلفاز)</span>
              </button>
            )}

            <div
              className="rounded-xl p-3 space-y-2 text-[11px] leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <p>
                {inIframe
                  ? 'إذا كنت داخل معاينة مضمنة أو متصفح داخلي لتطبيق، انسخ الرابط وافتحه في متصفح Chrome أو Safari على الهاتف أو متصفح التلفاز لإتمام الدخول:'
                  : 'ملاحظة للهاتف والتلفاز: إذا لم تظهر نافذة Google، استخدم زر «الدخول عبر إعادة التوجيه» أو افتح الرابط مباشرة في متصفح Chrome / Safari:'}
              </p>
              {directUrl && (
                <div className="flex items-center gap-2">
                  <code
                    dir="ltr"
                    className="flex-1 min-w-0 truncate px-2.5 py-1.5 rounded-lg text-[10px] font-mono"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    {directUrl}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="tv-focusable inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    {copiedUrl ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedUrl ? 'تم النسخ' : 'نسخ'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* Signed-in Subscriber Card */}
            <div
              className="rounded-xl p-3.5 flex items-center justify-between gap-3"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'المشترك'}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    <UserCircle2 className="w-6 h-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">
                    {user.displayName || 'مشترك المصحف'}
                  </p>
                  <p className="text-[11px] truncate" dir="ltr" style={{ color: 'var(--text-secondary)' }}>
                    {user.email}
                  </p>
                </div>
              </div>

              <span
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold shrink-0"
                style={{
                  backgroundColor:
                    syncStatus === 'error' ? 'rgba(220,38,38,0.12)' : 'var(--accent-soft)',
                  color: syncStatus === 'error' ? '#dc2626' : 'var(--accent)',
                }}
              >
                {syncStatus === 'syncing' ? (
                  <RefreshCw className="w-3 h-3 animate-spin" />
                ) : syncStatus === 'error' ? (
                  <AlertCircle className="w-3 h-3" />
                ) : (
                  <CheckCircle2 className="w-3 h-3" />
                )}
                <span>
                  {syncStatus === 'syncing'
                    ? 'جاري الحفظ'
                    : syncStatus === 'error'
                    ? 'تعذر المزامنة'
                    : 'متصل ومتزامن'}
                </span>
              </span>
            </div>

            {/* Saved Cloud Position Card */}
            <div
              className="rounded-xl p-3.5 space-y-2.5"
              style={{
                backgroundColor: 'var(--accent-soft)',
                border: '1px solid var(--accent)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--accent)' }}>
                  <BookmarkCheck className="w-4 h-4" />
                  <span>آخر موضع محفوظ في الحساب</span>
                </span>
                {cloudSourceDevice && (
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    من {getDeviceLabelAr(cloudSourceDevice)}
                  </span>
                )}
              </div>

              {cloudStopping ? (
                <div className="space-y-1">
                  <p className="text-xs font-bold">
                    {cloudStopping.surahName} · الآية {formatNum(cloudStopping.ayahNumberInSurah)} · صفحة{' '}
                    {formatNum(cloudStopping.page)}
                  </p>
                  {cloudStopping.versePreview && (
                    <p className="font-quran text-base truncate" style={{ color: 'var(--text-secondary)' }}>
                      {cloudStopping.versePreview}
                    </p>
                  )}
                  <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    آخر تحديث: {formatTime(cloudStopping.updatedAt)}
                  </p>
                </div>
              ) : cloudPage ? (
                <p className="text-xs font-semibold">
                  الصفحة {formatNum(cloudPage)} من المصحف الشريف
                </p>
              ) : (
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  الصفحة الحالية: {formatNum(currentPage)}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveNowClick}
                  className="tv-focusable py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  حفظ موضع الشاشة الآن (ص {formatNum(currentPage)})
                </button>

                {cloudPage && (
                  <button
                    type="button"
                    onClick={() => {
                      onResumeCloudPosition();
                      onClose();
                    }}
                    className="tv-focusable py-2 px-3 rounded-xl text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-fg)',
                    }}
                  >
                    إكمال القراءة من هنا
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleSignOutClick}
              className="tv-focusable w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

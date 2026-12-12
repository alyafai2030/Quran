import React, { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Download,
  Maximize2,
  Minimize2,
  Monitor,
  Smartphone,
  Tv,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import type { DevicePlatform } from '../hooks/usePWAInstall';

interface TVInstallModalProps {
  open: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  isFullscreen: boolean;
  platform: DevicePlatform;
  onInstall: () => Promise<boolean>;
  onToggleFullscreen: () => Promise<boolean>;
  accountUserLabel: string | null;
  onOpenAccount: () => void;
  onClose: () => void;
}

type GuideTab = 'android-tv' | 'smart-tv' | 'mobile' | 'remote';

export const TVInstallModal: React.FC<TVInstallModalProps> = ({
  open,
  isInstallable,
  isInstalled,
  isFullscreen,
  platform,
  onInstall,
  onToggleFullscreen,
  accountUserLabel,
  onOpenAccount,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<GuideTab>(
    platform === 'ios' || platform === 'android' ? 'mobile' : 'android-tv'
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const appUrl =
    typeof window !== 'undefined' ? window.location.href.split('#')[0] : '';

  useEffect(() => {
    if (!open || !appUrl) return;
    let cancelled = false;
    QRCode.toDataURL(appUrl, {
      width: 176,
      margin: 1,
      color: {
        dark: '#071611',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [open, appUrl]);

  if (!open) return null;

  const handleCopyUrl = async () => {
    if (!appUrl) return;
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تثبيت التطبيق على التلفاز والأجهزة"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-4 pb-4 mb-5"
          style={{ borderBottom: '1px solid var(--border-hairline)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold">تثبيت التطبيق على التلفاز والأجهزة</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                تشغيل كتطبيق مستقل بدون شريط متصفح مع حفظ الصفحات للقراءة دون اتصال
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التثبيت"
            className="tv-focusable p-2.5 rounded-lg cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Direct Install + Fullscreen Action Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          {isInstalled ? (
            <div
              className="rounded-xl p-4 flex items-center gap-3"
              style={{
                backgroundColor: 'var(--accent-soft)',
                border: '1px solid var(--accent)',
              }}
            >
              <Check className="w-5 h-5 shrink-0" style={{ color: 'var(--accent)' }} />
              <div>
                <p className="text-sm font-bold">التطبيق مثبّت ويعمل كبرنامج مستقل</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  يتم حفظ الصفحات التي تقرأها تلقائياً للعمل دون إنترنت
                </p>
              </div>
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={async () => {
                const ok = await onInstall();
                if (ok) onClose();
              }}
              className="tv-focusable rounded-xl p-4 flex items-center justify-center gap-2.5 text-sm font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <Download className="w-5 h-5 shrink-0" />
              <span>تثبيت التطبيق الآن على هذا الجهاز</span>
            </button>
          ) : (
            <div
              className="rounded-xl p-4 flex items-center gap-3"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Download className="w-5 h-5 shrink-0" style={{ color: 'var(--accent)' }} />
              <div>
                <p className="text-sm font-semibold">جاهز للتثبيت على التلفاز والهاتف</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  اتبع الخطوات أدناه لفتح الرابط وتثبيته على شاشتك
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="tv-focusable rounded-xl p-4 flex items-center justify-center gap-2.5 text-sm font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-5 h-5 shrink-0" style={{ color: 'var(--accent)' }} />
                <span>إنهاء وضع ملء الشاشة</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-5 h-5 shrink-0" style={{ color: 'var(--accent)' }} />
                <span>تشغيل بملء شاشة التلفاز</span>
              </>
            )}
          </button>
        </div>

        {/* Shareable App URL + QR Code for TV */}
        <div
          className="rounded-xl p-4 mb-6 flex flex-col sm:flex-row items-center gap-5"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          {qrDataUrl && (
            <div className="bg-white p-2.5 rounded-xl shrink-0">
              <img
                src={qrDataUrl}
                alt="رمز الاستجابة السريعة لفتح المصحف على التلفاز"
                className="w-32 h-32 block"
                referrerPolicy="no-referrer"
              />
            </div>
          )}

          <div className="flex-1 min-w-0 w-full text-right space-y-2.5">
            <p className="text-sm font-bold">رابط التطبيق المباشر للتلفاز</p>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              افتح هذا الرابط في متصفح التلفاز (أو امسح الرمز بهاتفك لنسخه وإرساله إلى التلفاز):
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <code
                dir="ltr"
                className="flex-1 min-w-0 truncate px-3 py-2 rounded-lg text-xs font-mono"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                {appUrl}
              </code>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="tv-focusable inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-fg)',
                }}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'تم النسخ' : 'نسخ الرابط'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Cross-Device Cloud Account Sync Strip */}
        <div
          className="rounded-xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--accent-soft)',
            border: '1px solid var(--accent)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Cloud className="w-5 h-5 shrink-0" style={{ color: 'var(--accent)' }} />
            <div className="min-w-0">
              <p className="text-xs font-bold">مزامنة القراءة بين التلفاز والهاتف</p>
              <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {accountUserLabel
                  ? `متصل بالحساب: ${accountUserLabel}`
                  : 'سجّل الدخول بحسابك على التلفاز والهاتف لإكمال القراءة من نفس الموضع'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAccount();
            }}
            className="tv-focusable px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-fg)',
            }}
          >
            {accountUserLabel ? 'إدارة الحساب' : 'تسجيل الدخول للمزامنة'}
          </button>
        </div>

        {/* Platform Guide Tabs */}
        <div
          className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl mb-4"
          style={{ backgroundColor: 'var(--bg-elevated)' }}
        >
          {[
            { id: 'android-tv' as const, label: 'Google TV / Android TV', icon: Tv },
            { id: 'smart-tv' as const, label: 'Samsung / LG TV', icon: Monitor },
            { id: 'mobile' as const, label: 'الهاتف والآيفون', icon: Smartphone },
            { id: 'remote' as const, label: 'أزرار ريموت التلفاز', icon: Tv },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="tv-focusable inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap flex-1 justify-center cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Guide Content */}
        <div
          className="rounded-xl p-5 text-sm leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          {activeTab === 'android-tv' && (
            <ol className="space-y-3 list-decimal list-inside">
              <li>
                من متجر Google Play على التلفاز، ثبّت أي متصفح خفيف يدعم التطبيقات مثل{' '}
                <strong>TV Bro</strong> أو <strong>BrowseHere</strong> أو <strong>Google Chrome</strong>.
              </li>
              <li>
                افتح المتصفح وأدخل رابط التطبيق المنسوخ أعلاه (أو أرسل الرابط من هاتفك عبر تطبيق{' '}
                <strong>Google TV</strong> / <strong>Send Files to TV</strong>).
              </li>
              <li>
                من قائمة خيارات المتصفح اختر <strong>«إضافة إلى الشاشة الرئيسية»</strong> أو{' '}
                <strong>«تثبيت التطبيق (Install App)»</strong> ليظهر المصحف بأيقونته مباشرة على واجهة التلفاز.
              </li>
              <li>
                بمجرد الفتح، سيحفظ التطبيق الصفحات التي تتصفحها تلقائياً للعمل بسلاسة حتى عند ضعف الاتصال.
              </li>
            </ol>
          )}

          {activeTab === 'smart-tv' && (
            <ol className="space-y-3 list-decimal list-inside">
              <li>
                افتح تطبيق <strong>المتصفح (Internet / Web Browser)</strong> المدمج في تلفاز{' '}
                <strong>Samsung</strong> أو <strong>LG</strong>.
              </li>
              <li>أدخل رابط التطبيق أعلاه في شريط العنوان.</li>
              <li>
                احفظ الصفحة في <strong>المفضلة / الشاشة الرئيسية</strong> لفتح المصحف بضغطة واحدة مستقبلاً.
              </li>
              <li>
                اضغط زر <strong>«تشغيل بملء شاشة التلفاز»</strong> (أو حرف <kbd className="px-1.5 py-0.5 rounded border text-xs">F</kbd>) لإخفاء أشرطة المتصفح والاستمتاع بالمصحف كاملاً.
              </li>
            </ol>
          )}

          {activeTab === 'mobile' && (
            <ol className="space-y-3 list-decimal list-inside">
              <li>
                <strong>على أجهزة Android (Chrome):</strong> اضغط على زر <strong>«تثبيت التطبيق الآن»</strong>{' '}
                في الأعلى، أو من قائمة المتصفح اختر <strong>«تثبيت التطبيق»</strong>.
              </li>
              <li>
                <strong>على أجهزة iPhone و iPad (Safari):</strong> اضغط على زر{' '}
                <strong>المشاركة (Share)</strong> أسفل الشاشة ثم اختر{' '}
                <strong>«إضافة إلى الشاشة الرئيسية» (Add to Home Screen)</strong>.
              </li>
              <li>
                بعد التثبيت يمكنك عرض المصحف على التلفاز لاسلكياً في أي وقت عبر <strong>AirPlay</strong> أو{' '}
                <strong>Google Cast</strong>.
              </li>
            </ol>
          )}

          {activeTab === 'remote' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs md:text-sm">
              {[
                { key: 'OK / Enter', desc: 'فتح تفسير الآية المحددة أو إيقاف التمرير' },
                { key: '↑ / ↓', desc: 'التنقل بين الآيات داخل الصفحة' },
                { key: 'PageUp / PageDown', desc: 'تقليب صفحات المصحف (التالية / السابقة)' },
                { key: 'Play / Pause', desc: 'تشغيل أو إيقاف التلاوة الصوتية' },
                { key: 'زر الميكروفون / M', desc: 'إصدار الأوامر الصوتية باللغة العربية' },
                { key: 'F', desc: 'تشغيل أو إيقاف وضع ملء الشاشة' },
                { key: 'T / S / B', desc: 'التفسير (T) · البحث (S) · حفظ التوقف (B)' },
                { key: 'Back / Esc', desc: 'الرجوع وإغلاق النوافذ المنبثقة' },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>{item.desc}</span>
                  <kbd
                    dir="ltr"
                    className="px-2 py-1 rounded text-xs font-mono font-semibold shrink-0"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--accent)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

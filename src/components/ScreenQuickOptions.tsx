import React from 'react';
import {
  BookOpen,
  BookmarkCheck,
  ChevronsDown,
  Cloud,
  Columns2,
  Download,
  FileText,
  Maximize2,
  Minimize2,
  Minus,
  Palette,
  Pause,
  Play,
  Plus,
  X,
} from 'lucide-react';
import type {
  FrameColorId,
  FrameStyle,
  MushafMode,
  NumeralStyle,
  ScrollSpeed,
  SpreadMode,
  ThemeId,
} from '../types/quran';
import {
  FRAME_COLOR_OPTIONS,
  FRAME_STYLE_OPTIONS,
  getScrollSpeedInfo,
  SCROLL_SPEED_PRESETS,
  THEME_OPTIONS,
} from '../data/quranConfig';
import { useNumeralFormat } from '../context/NumeralContext';

interface ScreenQuickOptionsProps {
  open: boolean;
  mushafMode: MushafMode;
  onToggleMushafMode: () => void;
  numeralStyle: NumeralStyle;
  onToggleNumeralStyle: () => void;
  frameStyle: FrameStyle;
  onChangeFrameStyle: (style: FrameStyle) => void;
  frameColor: FrameColorId;
  onChangeFrameColor: (color: FrameColorId) => void;
  autoScroll: boolean;
  scrollSpeed: ScrollSpeed;
  fontSize: number;
  spreadMode: SpreadMode;
  theme: ThemeId;
  tafsirOpen: boolean;
  isAudioPlaying: boolean;
  isFullscreen: boolean;
  isInstalled: boolean;
  onToggleAutoScroll: () => void;
  onChangeScrollSpeed: (speed: ScrollSpeed) => void;
  onChangeFontSize: (delta: number) => void;
  onToggleSpread: () => void;
  onChangeTheme: (theme: ThemeId) => void;
  onToggleTafsir: () => void;
  onTogglePlay: () => void;
  onSaveStop: () => void;
  onToggleFullscreen: () => void;
  onOpenInstall: () => void;
  accountUserLabel: string | null;
  onOpenAccount: () => void;
  onClose: () => void;
}

export const ScreenQuickOptions: React.FC<ScreenQuickOptionsProps> = ({
  open,
  mushafMode,
  onToggleMushafMode,
  numeralStyle,
  onToggleNumeralStyle,
  frameStyle,
  onChangeFrameStyle,
  frameColor,
  onChangeFrameColor,
  autoScroll,
  scrollSpeed,
  fontSize,
  spreadMode,
  theme,
  tafsirOpen,
  isAudioPlaying,
  isFullscreen,
  isInstalled,
  onToggleAutoScroll,
  onChangeScrollSpeed,
  onChangeFontSize,
  onToggleSpread,
  onChangeTheme,
  onToggleTafsir,
  onTogglePlay,
  onSaveStop,
  onToggleFullscreen,
  onOpenInstall,
  accountUserLabel,
  onOpenAccount,
  onClose,
}) => {
  const { formatNum } = useNumeralFormat();

  if (!open) return null;

  const speedInfo = getScrollSpeedInfo(scrollSpeed);

  return (
    <div
      data-screen-ui="true"
      role="dialog"
      aria-label="خيارات الشاشة والقراءة السريعة"
      className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[min(95vw,720px)] max-h-[80vh] overflow-y-auto rounded-2xl p-5 shadow-2xl backdrop-blur-md"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--accent)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between gap-3 pb-3 mb-4"
        style={{ borderBottom: '1px solid var(--border-hairline)' }}
      >
        <div>
          <h3 className="text-base font-bold">خيارات القراءة السريعة</h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            التمرير التلقائي، مصحف التجويد، لون البرواز، وخلفية الشاشة
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق خيارات الشاشة"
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

      {/* Auto-Scroll Primary Card */}
      <div
        className="rounded-xl p-4 mb-4 space-y-3"
        data-autoscroll-control="true"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">التمرير التلقائي المستمر (بدون صوت)</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              ينتقل تلقائياً للصفحات التالية حتى تضغط على أي مكان في الشاشة
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onToggleAutoScroll();
              if (!autoScroll) onClose();
            }}
            className="tv-focusable inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-semibold whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: autoScroll ? '#dc2626' : 'var(--accent)',
              color: autoScroll ? '#ffffff' : 'var(--accent-fg)',
            }}
          >
            <ChevronsDown className="w-4 h-4" />
            <span>{autoScroll ? 'إيقاف التمرير' : 'بدء التمرير التلقائي'}</span>
          </button>
        </div>

        {/* Fine Speed Controls */}
        <div className="pt-2" style={{ borderTop: '1px solid var(--border-hairline)' }}>
          <div className="flex items-center justify-between gap-2 mb-2 text-xs">
            <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
              سرعة التمرير التلقائي
            </span>
            <span className="font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
              {speedInfo.label} ({formatNum(speedInfo.clamped)} / {formatNum(10)} · نحو{' '}
              {formatNum(speedInfo.approxSecondsPerPage)} ثانية للصفحة)
            </span>
          </div>

          <div className="flex items-center gap-3 mb-2.5">
            <button
              type="button"
              onClick={() => onChangeScrollSpeed(Math.max(1, speedInfo.clamped - 1))}
              aria-label="إبطاء التمرير"
              className="tv-focusable p-2 rounded-lg cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={speedInfo.clamped}
              onChange={(e) => onChangeScrollSpeed(Number(e.target.value))}
              aria-label="تحديد سرعة التمرير التلقائي"
              className="flex-1 accent-[var(--accent)] cursor-pointer"
            />

            <button
              type="button"
              onClick={() => onChangeScrollSpeed(Math.min(10, speedInfo.clamped + 1))}
              aria-label="تسريع التمرير"
              className="tv-focusable p-2 rounded-lg cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SCROLL_SPEED_PRESETS.map((preset) => {
              const active = speedInfo.clamped === preset.speed;
              return (
                <button
                  key={preset.speed}
                  type="button"
                  onClick={() => onChangeScrollSpeed(preset.speed)}
                  className="tv-focusable px-2.5 py-1.5 rounded-lg text-xs font-medium flex-1 whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                    color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mushaf Mode + Frame Style & Color Quick Row */}
      <div
        className="rounded-xl p-3.5 mb-4 flex flex-wrap items-center justify-between gap-3"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleMushafMode}
            className="tv-focusable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor:
                mushafMode !== 'classic' ? 'var(--accent)' : 'var(--bg-surface)',
              color:
                mushafMode !== 'classic' ? 'var(--accent-fg)' : 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>
              {mushafMode === 'dar-marifah'
                ? 'تجويد دار المعرفة'
                : mushafMode === 'tajweed'
                ? 'مصحف التجويد الملون'
                : 'المصحف العادي'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleNumeralStyle}
            className="tv-focusable px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            {numeralStyle === 'arabic' ? 'الأرقام: ١٢٣' : 'الأرقام: 123'}
          </button>

          {FRAME_STYLE_OPTIONS.map((fs) => (
            <button
              key={fs.id}
              type="button"
              onClick={() => onChangeFrameStyle(fs.id)}
              className="tv-focusable px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              style={{
                backgroundColor:
                  frameStyle === fs.id ? 'var(--accent-soft)' : 'var(--bg-surface)',
                color: frameStyle === fs.id ? 'var(--accent)' : 'var(--text-secondary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              {fs.name}
            </button>
          ))}
        </div>

        {frameStyle === 'classic' && (
          <div className="flex items-center gap-1.5" aria-label="لون البرواز">
            <span className="text-xs ml-1" style={{ color: 'var(--text-secondary)' }}>
              البرواز:
            </span>
            {FRAME_COLOR_OPTIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onChangeFrameColor(c.id)}
                title={c.name}
                aria-label={`برواز ${c.name}`}
                className="tv-focusable w-5 h-5 rounded-full cursor-pointer"
                style={{
                  backgroundColor: c.hex,
                  border:
                    frameColor === c.id
                      ? '2.5px solid var(--text-primary)'
                      : '1px solid rgba(128,128,128,0.4)',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Quick Reading & Listening Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center rounded-lg overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <button
              type="button"
              onClick={() => onChangeFontSize(-2)}
              aria-label="تصغير الخط"
              className="tv-focusable p-2 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs tabular-nums">الخط {formatNum(fontSize)}</span>
            <button
              type="button"
              onClick={() => onChangeFontSize(2)}
              aria-label="تكبير الخط"
              className="tv-focusable p-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleSpread}
            className="tv-focusable inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            {spreadMode === 2 ? <Columns2 className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
            <span>{spreadMode === 2 ? 'صفحتين' : 'صفحة واحدة'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleTafsir();
              onClose();
            }}
            className="tv-focusable inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: tafsirOpen ? 'var(--accent-soft)' : 'var(--bg-elevated)',
              color: tafsirOpen ? 'var(--accent)' : 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>التفسير</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSaveStop();
              onClose();
            }}
            className="tv-focusable inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>حفظ التوقف</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="tv-focusable inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: isAudioPlaying ? 'var(--accent)' : 'var(--bg-elevated)',
              color: isAudioPlaying ? 'var(--accent-fg)' : 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            {isAudioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isAudioPlaying ? 'إيقاف الصوت' : 'استماع'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleFullscreen();
              onClose();
            }}
            className="tv-focusable inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: isFullscreen ? 'var(--accent-soft)' : 'var(--bg-elevated)',
              color: isFullscreen ? 'var(--accent)' : 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenAccount();
              onClose();
            }}
            className="tv-focusable inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: accountUserLabel ? 'var(--accent-soft)' : 'var(--bg-elevated)',
              color: accountUserLabel ? 'var(--accent)' : 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>{accountUserLabel ? 'حسابي (متصل)' : 'حساب المشترك'}</span>
          </button>

          {!isInstalled && (
            <button
              type="button"
              onClick={() => {
                onOpenInstall();
                onClose();
              }}
              className="tv-focusable inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>تثبيت التطبيق</span>
            </button>
          )}
        </div>

        {/* Theme Swatches */}
        <div className="flex items-center gap-1.5">
          {THEME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeTheme(opt.id)}
              title={opt.name}
              aria-label={`خلفية ${opt.name}`}
              className="tv-focusable w-5 h-5 rounded-full cursor-pointer"
              style={{
                backgroundColor: opt.swatchBg,
                border:
                  theme === opt.id
                    ? '2.5px solid var(--accent)'
                    : '1px solid rgba(128,128,128,0.45)',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

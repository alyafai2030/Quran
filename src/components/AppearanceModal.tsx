import React, { useEffect, useState } from 'react';
import {
  BookHeart,
  BookOpen,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronsDown,
  Cloud,
  Columns2,
  FileText,
  Frame,
  Headphones,
  List,
  Maximize2,
  Mic,
  Minimize2,
  Minus,
  Palette,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Tv,
  Type,
  X,
} from 'lucide-react';
import type {
  BookmarkColorId,
  BookmarkShapeId,
  FrameColorId,
  FrameStyle,
  MushafMode,
  NumeralStyle,
  ScrollSpeed,
  SpreadMode,
  ThemeId,
} from '../types/quran';
import {
  BOOKMARK_COLOR_OPTIONS,
  BOOKMARK_SHAPE_OPTIONS,
  FRAME_COLOR_OPTIONS,
  FRAME_STYLE_OPTIONS,
  getBookmarkColorHex,
  getScrollSpeedInfo,
  MUSHAF_MODE_OPTIONS,
  RECITER_OPTIONS,
  SCROLL_SPEED_PRESETS,
  TAFSIR_OPTIONS,
  THEME_OPTIONS,
} from '../data/quranConfig';
import { useNumeralFormat } from '../context/NumeralContext';
import { BookmarkMarkerIcon } from './BookmarkMarkerIcon';

type SettingsSectionId = 'tools' | 'appearance' | 'reading' | 'audio';

interface AppearanceModalProps {
  open: boolean;
  mushafMode: MushafMode;
  onChangeMushafMode: (mode: MushafMode) => void;
  numeralStyle: NumeralStyle;
  onChangeNumeralStyle: (style: NumeralStyle) => void;
  frameStyle: FrameStyle;
  onChangeFrameStyle: (style: FrameStyle) => void;
  frameColor: FrameColorId;
  onChangeFrameColor: (color: FrameColorId) => void;
  bookmarkShape: BookmarkShapeId;
  onChangeBookmarkShape: (shape: BookmarkShapeId) => void;
  bookmarkColor: BookmarkColorId;
  onChangeBookmarkColor: (color: BookmarkColorId) => void;
  theme: ThemeId;
  onChangeTheme: (t: ThemeId) => void;
  fontSize: number;
  onChangeFontSize: (delta: number) => void;
  spreadMode: SpreadMode;
  onChangeSpreadMode: (mode: SpreadMode) => void;
  autoScroll: boolean;
  onToggleAutoScroll: () => void;
  scrollSpeed: ScrollSpeed;
  onChangeScrollSpeed: (speed: ScrollSpeed) => void;
  reciterId: string;
  onChangeReciter: (id: string) => void;
  tafsirEdition: string;
  onChangeTafsirEdition: (id: string) => void;
  tafsirOpen: boolean;
  onToggleTafsir: () => void;
  isAudioPlaying: boolean;
  onTogglePlay: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isInstalled: boolean;
  bookmarksCount: number;
  onOpenNav: () => void;
  onOpenSearch: () => void;
  onOpenBookmarks: () => void;
  onOpenAdhkar: () => void;
  onOpenVoice: () => void;
  onOpenInstall: () => void;
  accountUserLabel: string | null;
  onOpenAccount: () => void;
  onClose: () => void;
}

const SETTINGS_MENU_ITEMS: Array<{
  id: SettingsSectionId;
  numberLabel: string;
  title: string;
  icon: typeof SlidersHorizontal;
}> = [
  {
    id: 'tools',
    numberLabel: '١',
    title: 'التنقل والأدوات',
    icon: SlidersHorizontal,
  },
  {
    id: 'appearance',
    numberLabel: '٢',
    title: 'المظهر والبرواز',
    icon: Palette,
  },
  {
    id: 'reading',
    numberLabel: '٣',
    title: 'القراءة والتمرير',
    icon: Type,
  },
  {
    id: 'audio',
    numberLabel: '٤',
    title: 'التلاوة والتفسير',
    icon: Headphones,
  },
];

export const AppearanceModal: React.FC<AppearanceModalProps> = ({
  open,
  mushafMode,
  onChangeMushafMode,
  numeralStyle,
  onChangeNumeralStyle,
  frameStyle,
  onChangeFrameStyle,
  frameColor,
  onChangeFrameColor,
  bookmarkShape,
  onChangeBookmarkShape,
  bookmarkColor,
  onChangeBookmarkColor,
  theme,
  onChangeTheme,
  fontSize,
  onChangeFontSize,
  spreadMode,
  onChangeSpreadMode,
  autoScroll,
  onToggleAutoScroll,
  scrollSpeed,
  onChangeScrollSpeed,
  reciterId,
  onChangeReciter,
  tafsirEdition,
  onChangeTafsirEdition,
  tafsirOpen,
  onToggleTafsir,
  isAudioPlaying,
  onTogglePlay,
  isFullscreen,
  onToggleFullscreen,
  isInstalled,
  bookmarksCount,
  onOpenNav,
  onOpenSearch,
  onOpenBookmarks,
  onOpenAdhkar,
  onOpenVoice,
  onOpenInstall,
  accountUserLabel,
  onOpenAccount,
  onClose,
}) => {
  const [expandedSection, setExpandedSection] = useState<SettingsSectionId | null>(null);
  const { formatNum } = useNumeralFormat();

  useEffect(() => {
    if (open) {
      setExpandedSection(null);
    }
  }, [open]);

  if (!open) return null;

  const speedInfo = getScrollSpeedInfo(scrollSpeed);

  const toggleSection = (id: SettingsSectionId) => {
    setExpandedSection((prev) => (prev === id ? null : id));
  };

  const renderSectionBody = (id: SettingsSectionId) => {
    if (id === 'tools') {
      return (
        <div className="space-y-1.5 pt-1.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenNav();
            }}
            className="tv-focusable w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer text-right"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <List className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>فهرس السور والأجزاء</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSearch();
            }}
            className="tv-focusable w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer text-right"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>البحث السريع والذكي</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBookmarks();
            }}
            className="tv-focusable w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer text-right"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <span className="flex items-center gap-2.5">
              <BookmarkCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>العلامات المرجعية</span>
            </span>
            {bookmarksCount > 0 && (
              <span
                className="text-[11px] font-bold tabular-nums"
                style={{ color: 'var(--accent)' }}
              >
                {formatNum(bookmarksCount)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAdhkar();
            }}
            className="tv-focusable w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer text-right"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <BookHeart className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>أذكار المسلم</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenVoice();
            }}
            className="tv-focusable w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer text-right"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <Mic className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>الأوامر الصوتية</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleTafsir();
              onClose();
            }}
            className="tv-focusable w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer text-right"
            style={{
              backgroundColor: tafsirOpen ? 'var(--accent-soft)' : 'var(--bg-surface)',
              color: tafsirOpen ? 'var(--accent)' : 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <span className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>التفسير المصاحب</span>
            </span>
            <span className="text-[10px]">{tafsirOpen ? 'مفعل' : 'متوقف'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenInstall();
            }}
            className="tv-focusable w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer text-right"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <Tv className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>{isInstalled ? 'وضع التلفاز' : 'تثبيت على التلفاز'}</span>
          </button>
        </div>
      );
    }

    if (id === 'appearance') {
      return (
        <div className="space-y-3 pt-1.5">
          <p className="text-[10px] leading-relaxed opacity-75" style={{ color: 'var(--text-secondary)' }}>
            تُحفظ جميع الإعدادات لهذا الجهاز فقط، وتتم مزامنة موضع القراءة والعلامات والأذكار فقط.
          </p>
          {/* Mushaf Type */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              نوع المصحف:
            </p>
            {MUSHAF_MODE_OPTIONS.map((m) => {
              const active = mushafMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMushafMode(m.id)}
                  className="tv-focusable w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer text-right"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    color: active ? 'var(--accent)' : 'var(--text-primary)',
                    border: active
                      ? '1px solid var(--accent)'
                      : '1px solid var(--border-hairline)',
                  }}
                >
                  <span>{m.label}</span>
                  {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Numerals */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              شكل الأرقام:
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onChangeNumeralStyle('arabic')}
                className="tv-focusable py-1.5 px-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor:
                    numeralStyle === 'arabic' ? 'var(--accent)' : 'var(--bg-surface)',
                  color:
                    numeralStyle === 'arabic'
                      ? 'var(--accent-fg)'
                      : 'var(--text-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                عربية (١ ٢ ٣)
              </button>
              <button
                type="button"
                onClick={() => onChangeNumeralStyle('english')}
                className="tv-focusable py-1.5 px-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor:
                    numeralStyle === 'english' ? 'var(--accent)' : 'var(--bg-surface)',
                  color:
                    numeralStyle === 'english'
                      ? 'var(--accent-fg)'
                      : 'var(--text-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                إنجليزية (1 2 3)
              </button>
            </div>
          </div>

          {/* Themes */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              لون خلفية المصحف:
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {THEME_OPTIONS.map((opt) => {
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTheme(opt.id)}
                    className="tv-focusable flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-medium cursor-pointer text-right"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: active
                        ? '1.5px solid var(--accent)'
                        : '1px solid var(--border-hairline)',
                    }}
                  >
                    <span
                      className="w-4 h-4 rounded shrink-0"
                      style={{
                        backgroundColor: opt.swatchBg,
                        border: '1px solid rgba(128,128,128,0.35)',
                      }}
                    />
                    <span className="truncate">{opt.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Frame Styles */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold flex items-center gap-1 flex-wrap" style={{ color: 'var(--text-secondary)' }}>
              <Frame className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span>البرواز حول الصفحات:</span>
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {FRAME_STYLE_OPTIONS.map((opt) => {
                const active = frameStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeFrameStyle(opt.id)}
                    className="tv-focusable flex items-center gap-1.5 px-2 py-1.5 rounded-xl text-[11px] font-medium cursor-pointer text-right"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                      color: active ? 'var(--accent-fg)' : 'var(--text-primary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    {opt.previewImage ? (
                      <img
                        src={`${import.meta.env.BASE_URL}${opt.previewImage}`}
                        alt={opt.name}
                        className="w-5 h-6 object-cover rounded shrink-0 bg-white"
                      />
                    ) : (
                      <Frame className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    )}
                    <span className="truncate">{opt.name}</span>
                  </button>
                );
              })}
            </div>

            {frameStyle === 'classic' && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {FRAME_COLOR_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onChangeFrameColor(c.id)}
                    title={c.name}
                    aria-label={c.name}
                    className="tv-focusable w-5 h-5 rounded-full cursor-pointer"
                    style={{
                      backgroundColor: c.hex,
                      border:
                        frameColor === c.id
                          ? '2px solid var(--text-primary)'
                          : '1px solid rgba(128,128,128,0.4)',
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Bookmark (Fasilah) Default Shape & Color */}
          <div className="space-y-2 pt-1" style={{ borderTop: '1px solid var(--border-hairline)' }}>
            <p className="text-[11px] font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
              <BookmarkMarkerIcon
                shape={bookmarkShape}
                hex={getBookmarkColorHex(bookmarkColor)}
                size={14}
              />
              <span>شكل ولون العلامة المرجعية (الفاصلة):</span>
            </p>
            <div className="grid grid-cols-5 gap-1">
              {BOOKMARK_SHAPE_OPTIONS.map((opt) => {
                const active = bookmarkShape === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeBookmarkShape(opt.id)}
                    className="tv-focusable flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl text-[10px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      color: active ? 'var(--accent)' : 'var(--text-primary)',
                      border: active
                        ? '1.5px solid var(--accent)'
                        : '1px solid var(--border-hairline)',
                    }}
                  >
                    <BookmarkMarkerIcon
                      shape={opt.id}
                      hex={getBookmarkColorHex(bookmarkColor)}
                      size={16}
                    />
                    <span>{opt.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-1.5 pt-0.5">
              {BOOKMARK_COLOR_OPTIONS.map((c) => {
                const active = bookmarkColor === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onChangeBookmarkColor(c.id)}
                    title={c.name}
                    aria-label={`لون الفاصلة ${c.name}`}
                    className="tv-focusable flex-1 flex items-center justify-center py-1.5 rounded-xl cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      border: active
                        ? `1.5px solid ${c.hex}`
                        : '1px solid var(--border-hairline)',
                    }}
                  >
                    <BookmarkMarkerIcon
                      shape={bookmarkShape}
                      hex={c.hex}
                      size={16}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    if (id === 'reading') {
      return (
        <div className="space-y-3 pt-1.5">
          {/* Font Size */}
          <div
            className="rounded-xl p-2.5 space-y-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <p className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              حجم خط الآيات:
            </p>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onChangeFontSize(-2)}
                aria-label="تصغير الخط"
                className="tv-focusable p-2 rounded-lg cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-bold tabular-nums">{formatNum(fontSize)} px</span>
              <button
                type="button"
                onClick={() => onChangeFontSize(2)}
                aria-label="تكبير الخط"
                className="tv-focusable p-2 rounded-lg cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Spread + Fullscreen */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onChangeSpreadMode(1)}
              className="tv-focusable flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[11px] font-medium cursor-pointer"
              style={{
                backgroundColor: spreadMode === 1 ? 'var(--accent)' : 'var(--bg-surface)',
                color: spreadMode === 1 ? 'var(--accent-fg)' : 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>صفحة</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSpreadMode(2)}
              className="tv-focusable flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[11px] font-medium cursor-pointer"
              style={{
                backgroundColor: spreadMode === 2 ? 'var(--accent)' : 'var(--bg-surface)',
                color: spreadMode === 2 ? 'var(--accent-fg)' : 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>صفحتين</span>
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="tv-focusable flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[11px] font-medium cursor-pointer"
              style={{
                backgroundColor: isFullscreen ? 'var(--accent-soft)' : 'var(--bg-surface)',
                color: isFullscreen ? 'var(--accent)' : 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span>{isFullscreen ? 'تصغير' : 'ملء'}</span>
            </button>
          </div>

          {/* Auto-Scroll */}
          <div
            className="rounded-xl p-2.5 space-y-2.5"
            data-autoscroll-control="true"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                onToggleAutoScroll();
                if (!autoScroll) onClose();
              }}
              className="tv-focusable w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: autoScroll ? '#dc2626' : 'var(--accent)',
                color: autoScroll ? '#ffffff' : 'var(--accent-fg)',
              }}
            >
              <ChevronsDown className="w-4 h-4" />
              <span>{autoScroll ? 'إيقاف التمرير التلقائي' : 'بدء التمرير التلقائي'}</span>
            </button>

            <div className="flex items-center justify-between text-[11px]">
              <span style={{ color: 'var(--text-secondary)' }}>سرعة التمرير:</span>
              <span className="font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
                {speedInfo.label} ({formatNum(speedInfo.clamped)}/{formatNum(10)})
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeScrollSpeed(Math.max(1, speedInfo.clamped - 1))}
                aria-label="إبطاء التمرير"
                className="tv-focusable p-1.5 rounded-lg cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <Minus className="w-3 h-3" />
              </button>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={speedInfo.clamped}
                onChange={(e) => onChangeScrollSpeed(Number(e.target.value))}
                aria-label="سرعة التمرير التلقائي"
                className="flex-1 accent-[var(--accent)] cursor-pointer"
              />
              <button
                type="button"
                onClick={() => onChangeScrollSpeed(Math.min(10, speedInfo.clamped + 1))}
                aria-label="تسريع التمرير"
                className="tv-focusable p-1.5 rounded-lg cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1">
              {SCROLL_SPEED_PRESETS.map((preset) => (
                <button
                  key={preset.speed}
                  type="button"
                  onClick={() => onChangeScrollSpeed(preset.speed)}
                  className="tv-focusable px-2 py-1 rounded-lg text-[10px] font-medium cursor-pointer flex-1 whitespace-nowrap"
                  style={{
                    backgroundColor:
                      speedInfo.clamped === preset.speed
                        ? 'var(--accent)'
                        : 'var(--bg-elevated)',
                    color:
                      speedInfo.clamped === preset.speed
                        ? 'var(--accent-fg)'
                        : 'var(--text-secondary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // Audio & Tafsir
    return (
      <div className="space-y-2.5 pt-1.5">
        <button
          type="button"
          onClick={onTogglePlay}
          className="tv-focusable w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          style={{
            backgroundColor: isAudioPlaying ? '#dc2626' : 'var(--accent)',
            color: isAudioPlaying ? '#ffffff' : 'var(--accent-fg)',
          }}
        >
          {isAudioPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5" />
              <span>إيقاف التشغيل</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              <span>استماع للتلاوة</span>
            </>
          )}
        </button>

        <div className="space-y-1">
          <label
            htmlFor="pref-reciter"
            className="block text-[11px] font-semibold"
            style={{ color: 'var(--text-secondary)' }}
          >
            القارئ الافتراضي:
          </label>
          <select
            id="pref-reciter"
            value={reciterId}
            onChange={(e) => onChangeReciter(e.target.value)}
            className="tv-focusable w-full px-2.5 py-2 rounded-xl text-xs"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            {RECITER_OPTIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.style})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="pref-tafsir"
            className="block text-[11px] font-semibold"
            style={{ color: 'var(--text-secondary)' }}
          >
            كتاب التفسير المعتمد:
          </label>
          <select
            id="pref-tafsir"
            value={tafsirEdition}
            onChange={(e) => onChangeTafsirEdition(e.target.value)}
            className="tv-focusable w-full px-2.5 py-2 rounded-xl text-xs"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            {TAFSIR_OPTIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الإعدادات"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-3"
      onClick={onClose}
    >
      {/* Compact Fixed-Size Dropdown-Style Settings Panel */}
      <div
        dir="rtl"
        className="w-[300px] sm:w-[310px] max-w-[calc(100vw-24px)] h-[min(470px,calc(100vh-28px))] flex flex-col rounded-2xl p-3 shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--accent)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Header matching popup menu */}
        <div
          className="flex items-center justify-between gap-2 pb-2 mb-2 text-xs shrink-0"
          style={{ borderBottom: '1px solid var(--border-hairline)' }}
        >
          <span className="flex items-center gap-2 font-bold" style={{ color: 'var(--accent)' }}>
            <Settings className="w-4 h-4 shrink-0" />
            <span>الإعدادات</span>
          </span>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="p-1 rounded cursor-pointer shrink-0"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Fixed-height scrollable accordion list (never resizes outer window) */}
        <div className="flex-1 overflow-y-auto space-y-1.5 pl-0.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAccount();
            }}
            className="tv-focusable w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer text-right"
            style={{
              backgroundColor: accountUserLabel ? 'var(--accent-soft)' : 'var(--bg-elevated)',
              color: accountUserLabel ? 'var(--accent)' : 'var(--text-primary)',
              border: accountUserLabel
                ? '1px solid var(--accent)'
                : '1px solid var(--border-hairline)',
            }}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Cloud className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span className="truncate">
                {accountUserLabel ? `حسابي: ${accountUserLabel}` : 'حساب المشترك والمزامنة'}
              </span>
            </span>
            <span className="text-[10px] shrink-0">
              {accountUserLabel ? 'متصل' : 'دخول'}
            </span>
          </button>

          {SETTINGS_MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isOpen = expandedSection === item.id;
            return (
              <div
                key={item.id}
                className="rounded-xl overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: isOpen
                    ? '1px solid var(--accent)'
                    : '1px solid var(--border-hairline)',
                }}
              >
                <button
                  type="button"
                  onClick={() => toggleSection(item.id)}
                  aria-expanded={isOpen}
                  className="tv-focusable w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold cursor-pointer text-right"
                  style={{
                    backgroundColor: isOpen ? 'var(--accent)' : 'transparent',
                    color: isOpen ? 'var(--accent-fg)' : 'var(--text-primary)',
                  }}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {item.numberLabel}- {item.title}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div
                    className="px-2.5 pb-2.5"
                    style={{ borderTop: '1px solid var(--border-hairline)' }}
                  >
                    {renderSectionBody(item.id)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

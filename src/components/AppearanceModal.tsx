import React, { useState } from 'react';
import {
  BookOpen,
  BookmarkCheck,
  Check,
  ChevronsDown,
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
import {
  ImageMushafFrame,
  type ImageFrameVariant,
  MushafOrnateFrame,
} from './MushafOrnateFrame';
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
  RECITER_OPTIONS,
  SCROLL_SPEED_PRESETS,
  TAFSIR_OPTIONS,
  THEME_OPTIONS,
} from '../data/quranConfig';
import { useNumeralFormat } from '../context/NumeralContext';

type SettingsTab = 'all' | 'tools' | 'appearance' | 'reading' | 'audio';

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
  onSaveStop: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isInstalled: boolean;
  bookmarksCount: number;
  onOpenNav: () => void;
  onOpenSearch: () => void;
  onOpenBookmarks: () => void;
  onOpenVoice: () => void;
  onOpenInstall: () => void;
  onClose: () => void;
}

const SETTINGS_TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'all', label: 'جميع الإعدادات' },
  { id: 'tools', label: 'التنقل والأدوات' },
  { id: 'appearance', label: 'المظهر والبرواز' },
  { id: 'reading', label: 'القراءة والتمرير' },
  { id: 'audio', label: 'التلاوة والتفسير' },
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
  onSaveStop,
  isFullscreen,
  onToggleFullscreen,
  isInstalled,
  bookmarksCount,
  onOpenNav,
  onOpenSearch,
  onOpenBookmarks,
  onOpenVoice,
  onOpenInstall,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('all');
  const { formatNum } = useNumeralFormat();

  if (!open) return null;

  const speedInfo = getScrollSpeedInfo(scrollSpeed);
  const currentThemeOpt = THEME_OPTIONS.find((t) => t.id === theme) || THEME_OPTIONS[0];
  const currentFrameHex =
    FRAME_COLOR_OPTIONS.find((c) => c.id === frameColor)?.hex || '#c59b27';

  const showTools = activeTab === 'all' || activeTab === 'tools';
  const showAppearance = activeTab === 'all' || activeTab === 'appearance';
  const showReading = activeTab === 'all' || activeTab === 'reading';
  const showAudio = activeTab === 'all' || activeTab === 'audio';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الإعدادات الشاملة للمصحف"
      className="fixed inset-0 z-50 flex items-start md:items-center justify-center bg-black/65 backdrop-blur-sm p-3 md:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header & Category Navigation */}
        <div
          className="px-5 md:px-7 pt-5 pb-4 shrink-0"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border-hairline)',
          }}
        >
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <Settings className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg md:text-xl font-bold">الإعدادات الشاملة</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  تخصيص المظهر، الخط، التلاوة، التفسير، وأدوات التنقل في مكان واحد
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الإعدادات"
              className="tv-focusable p-2.5 rounded-xl cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {SETTINGS_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className="tv-focusable px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: isActive ? 'var(--accent)' : 'var(--bg-elevated)',
                    color: isActive ? 'var(--accent-fg)' : 'var(--text-secondary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-5 md:p-7 space-y-8">
          {/* 1. Quick Navigation & Smart Tools */}
          {showTools && (
            <section aria-label="التنقل والأدوات">
              <div className="flex items-center gap-2 mb-3.5">
                <SlidersHorizontal className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <h3 className="text-sm font-bold">التنقل والأدوات السريعة</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenNav();
                  }}
                  className="tv-focusable flex items-center gap-3 p-3.5 rounded-xl text-right cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <span
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <List className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">فهرس السور والأجزاء</p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      {formatNum(114)} سورة و{formatNum(30)} جزءاً
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSearch();
                  }}
                  className="tv-focusable flex items-center gap-3 p-3.5 rounded-xl text-right cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <span
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <Search className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">البحث السريع والذكي</p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      آية، كلمة، أو رقم صفحة
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBookmarks();
                  }}
                  className="tv-focusable flex items-center gap-3 p-3.5 rounded-xl text-right cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <span
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <BookmarkCheck className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">الحفظ والعلامات</p>
                      {bookmarksCount > 0 && (
                        <span
                          className="px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums"
                          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                        >
                          {formatNum(bookmarksCount)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      موضع التوقف والعلامات
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenVoice();
                  }}
                  className="tv-focusable flex items-center gap-3 p-3.5 rounded-xl text-right cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <span
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <Mic className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">الأوامر الصوتية</p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      تحكم صوتي كامل للتلفاز
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleTafsir();
                    onClose();
                  }}
                  className="tv-focusable flex items-center gap-3 p-3.5 rounded-xl text-right cursor-pointer"
                  style={{
                    backgroundColor: tafsirOpen ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                    border: tafsirOpen
                      ? '1.5px solid var(--accent)'
                      : '1px solid var(--border-hairline)',
                  }}
                >
                  <span
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">التفسير المصاحب</p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      {tafsirOpen ? 'مفعل حالياً — اضغط للإغلاق' : 'اضغط لعرض التفسير'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenInstall();
                  }}
                  className="tv-focusable flex items-center gap-3 p-3.5 rounded-xl text-right cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <span
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <Tv className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      {isInstalled ? 'وضع التلفاز' : 'تثبيت على التلفاز'}
                    </p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      تثبيت التطبيق والعمل دون اتصال
                    </p>
                  </div>
                </button>
              </div>
            </section>
          )}

          {/* 2. Mushaf Appearance, Live Preview, Colors & Frame */}
          {showAppearance && (
            <section aria-label="المظهر والبرواز والألوان" className="space-y-5">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <h3 className="text-sm font-bold">واجهة المصحف والألوان والبرواز</h3>
              </div>

              {/* Live Preview Box */}
              <div
                className={`relative overflow-hidden text-center transition-colors ${
                  frameStyle === 'ornate' ||
                  frameStyle === 'mosaic-border' ||
                  frameStyle === 'navy-scroll' ||
                  frameStyle === 'classic-vector'
                    ? 'rounded-[2px] px-8 py-7'
                    : 'rounded-xl px-5 py-4'
                }`}
                style={{
                  backgroundColor:
                    mushafMode === 'dar-marifah' && !currentThemeOpt.isDark
                      ? '#fcf7e8'
                      : currentThemeOpt.swatchBg,
                  color:
                    mushafMode === 'dar-marifah' && !currentThemeOpt.isDark
                      ? '#1c1917'
                      : currentThemeOpt.swatchText,
                  border:
                    frameStyle === 'ornate' ||
                    frameStyle === 'mosaic-border' ||
                    frameStyle === 'navy-scroll' ||
                    frameStyle === 'classic-vector'
                      ? 'none'
                      : mushafMode === 'dar-marifah'
                      ? frameStyle === 'none'
                        ? '1px solid var(--border-hairline)'
                        : '4px solid #c59b27'
                      : frameStyle === 'none'
                      ? '1px solid var(--border-hairline)'
                      : `3px double ${currentFrameHex}`,
                  boxShadow:
                    frameStyle === 'ornate' ||
                    frameStyle === 'mosaic-border' ||
                    frameStyle === 'navy-scroll' ||
                    frameStyle === 'classic-vector'
                      ? undefined
                      : mushafMode === 'dar-marifah' && frameStyle !== 'none'
                      ? 'inset 0 0 0 2.5px #1d4ed8, inset 0 0 0 5px #9f1239, inset 0 0 0 7px #15803d'
                      : undefined,
                }}
              >
                {frameStyle === 'ornate' && (
                  <MushafOrnateFrame isDarkTheme={currentThemeOpt.isDark} compact />
                )}
                {(frameStyle === 'mosaic-border' ||
                  frameStyle === 'navy-scroll' ||
                  frameStyle === 'classic-vector') && (
                  <ImageMushafFrame
                    variant={frameStyle as ImageFrameVariant}
                    isDarkTheme={currentThemeOpt.isDark}
                    compact
                  />
                )}
                <p
                  className="font-quran leading-loose"
                  style={{
                    fontSize: `${Math.min(fontSize, 36)}px`,
                  }}
                >
                  {mushafMode === 'dar-marifah' ? (
                    <>
                      بِسْمِ <span style={{ color: '#6b7280' }}>ٱ</span>للَّهِ{' '}
                      <span style={{ color: '#6b7280' }}>ٱل</span>رَّحْمَ
                      <span style={{ color: '#d97706' }}>ٰ</span>نِ{' '}
                      <span style={{ color: '#6b7280' }}>ٱل</span>رَّحِ
                      <span style={{ color: '#ea580c' }}>ي</span>مِ{' '}
                      <span
                        className="inline-flex items-center justify-center rounded-full text-[0.55em] font-ui font-bold px-1.5 py-0.5 align-middle"
                        style={{
                          backgroundColor: '#1d4ed8',
                          color: '#ffffff',
                          border: '1.5px solid #c59b27',
                        }}
                      >
                        {formatNum(1)}
                      </span>
                    </>
                  ) : (
                    <>بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ﴿{formatNum(1)}﴾</>
                  )}
                </p>
                <p className="text-[11px] opacity-75 mt-1">
                  {mushafMode === 'dar-marifah'
                    ? 'المصحف الملون المجود (دار المعرفة) · ٣ ألوان رئيسية · صفحة '
                    : mushafMode === 'tajweed'
                    ? 'المصحف الملون (مصحف التجويد) · صفحة '
                    : 'خط مصحف المدينة النبوية (مجمع الملك فهد) · صفحة '}
                  {formatNum(55)}
                </p>
              </div>

              {/* Mushaf Type: Madinah Mushaf vs Colored Tajweed vs Dar Al-Marifah */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => onChangeMushafMode('classic')}
                  className="tv-focusable flex items-center justify-between gap-3 p-4 rounded-xl text-right cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border:
                      mushafMode === 'classic'
                        ? '2px solid var(--accent)'
                        : '1px solid var(--border-hairline)',
                  }}
                >
                  <div>
                    <p className="text-sm font-semibold">مصحف المدينة النبوية (التنسيق الأصلي)</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      تنسيق ١٥ سطراً وخط مجمع الملك فهد الأصلي بالمدينة المنورة
                    </p>
                  </div>
                  {mushafMode === 'classic' && (
                    <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onChangeMushafMode('tajweed')}
                  className="tv-focusable flex items-center justify-between gap-3 p-4 rounded-xl text-right cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border:
                      mushafMode === 'tajweed'
                        ? '2px solid var(--accent)'
                        : '1px solid var(--border-hairline)',
                  }}
                >
                  <div>
                    <p className="text-sm font-semibold">المصحف الملون (مصحف التجويد)</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      تلوين أحكام التجويد (المدود، الغنة، القلقلة، الإخفاء)
                    </p>
                  </div>
                  {mushafMode === 'tajweed' && (
                    <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onChangeMushafMode('dar-marifah')}
                  className="tv-focusable flex items-center justify-between gap-3 p-4 rounded-xl text-right cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border:
                      mushafMode === 'dar-marifah'
                        ? '2px solid var(--accent)'
                        : '1px solid var(--border-hairline)',
                  }}
                >
                  <div>
                    <p className="text-sm font-semibold">المصحف الملون المجود (دار المعرفة)</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      بالرسم العثماني والإطار المزخرف المذهب والألوان الثلاثة (٢٨ حكماً تجويدياً)
                    </p>
                  </div>
                  {mushafMode === 'dar-marifah' && (
                    <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                  )}
                </button>
              </div>

              {/* Numeral Style: Arabic vs English */}
              <div>
                <p className="text-xs font-semibold mb-2.5" style={{ color: 'var(--text-secondary)' }}>
                  نوع الأرقام في الصفحات والآيات:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onChangeNumeralStyle('arabic')}
                    className="tv-focusable flex items-center justify-between gap-3 p-3.5 rounded-xl text-right cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      border:
                        numeralStyle === 'arabic'
                          ? '2px solid var(--accent)'
                          : '1px solid var(--border-hairline)',
                    }}
                  >
                    <div>
                      <p className="text-sm font-semibold">الأرقام العربية (١ ٢ ٣)</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        عرض أرقام الصفحات والآيات مثل ٥٥ و ﴿١﴾
                      </p>
                    </div>
                    {numeralStyle === 'arabic' && (
                      <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeNumeralStyle('english')}
                    className="tv-focusable flex items-center justify-between gap-3 p-3.5 rounded-xl text-right cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      border:
                        numeralStyle === 'english'
                          ? '2px solid var(--accent)'
                          : '1px solid var(--border-hairline)',
                    }}
                  >
                    <div>
                      <p className="text-sm font-semibold">الأرقام الإنجليزية (1 2 3)</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        عرض أرقام الصفحات والآيات مثل 55 و ﴿1﴾
                      </p>
                    </div>
                    {numeralStyle === 'english' && (
                      <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                    )}
                  </button>
                </div>
              </div>

              {/* Theme Swatches */}
              <div>
                <p className="text-xs font-semibold mb-2.5" style={{ color: 'var(--text-secondary)' }}>
                  لون خلفية المصحف:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {THEME_OPTIONS.map((opt) => {
                    const active = theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeTheme(opt.id)}
                        className="tv-focusable flex items-center justify-between gap-2.5 p-3 rounded-xl text-right cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: active
                            ? '2px solid var(--accent)'
                            : '1px solid var(--border-hairline)',
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-8 h-8 rounded-lg flex items-center justify-center font-quran text-base font-bold shrink-0"
                            style={{
                              backgroundColor: opt.swatchBg,
                              color: opt.swatchText,
                              border: '1px solid rgba(128,128,128,0.28)',
                            }}
                          >
                            ق
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{opt.name}</p>
                            <p
                              className="text-[11px] truncate"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {opt.subtitle}
                            </p>
                          </div>
                        </div>
                        {active && (
                          <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Frame Style & Colors */}
              <div
                className="rounded-xl p-4 space-y-4"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div className="flex items-center gap-2">
                  <Frame className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  <p className="text-xs font-semibold">البرواز حول الصفحات وألوانه</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {FRAME_STYLE_OPTIONS.map((opt) => {
                    const active = frameStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeFrameStyle(opt.id)}
                        className="tv-focusable flex items-center gap-2.5 p-2.5 rounded-xl text-xs font-medium cursor-pointer text-right"
                        style={{
                          backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                          color: active ? 'var(--accent-fg)' : 'var(--text-primary)',
                          border: active
                            ? '2px solid var(--accent)'
                            : '1px solid var(--border-hairline)',
                        }}
                      >
                        {opt.previewImage ? (
                          <img
                            src={`${import.meta.env.BASE_URL}${opt.previewImage}`}
                            alt={opt.name}
                            className="w-8 h-10 object-cover rounded shrink-0 bg-white"
                          />
                        ) : (
                          <span
                            className="w-8 h-10 rounded shrink-0 flex items-center justify-center"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              border:
                                opt.id === 'ornate'
                                  ? '2px solid #0c2a63'
                                  : opt.id === 'classic'
                                  ? `3px double ${currentFrameHex}`
                                  : '1px dashed var(--border-hairline)',
                            }}
                          >
                            <Frame className="w-3.5 h-3.5 opacity-70" />
                          </span>
                        )}
                        <span className="leading-snug">{opt.name}</span>
                      </button>
                    );
                  })}
                </div>

                {frameStyle === 'classic' && (
                  <div>
                    <p
                      className="text-xs font-medium mb-2.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      لون البرواز:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {FRAME_COLOR_OPTIONS.map((c) => {
                        const active = frameColor === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => onChangeFrameColor(c.id)}
                            className="tv-focusable inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              border: active
                                ? `2px solid ${c.hex}`
                                : '1px solid var(--border-hairline)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full shrink-0"
                              style={{ backgroundColor: c.hex }}
                            />
                            <span>{c.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 3. Reading Layout, Font Size, Auto-Scroll & Fullscreen */}
          {showReading && (
            <section aria-label="إعدادات القراءة والتمرير" className="space-y-4">
              <div className="flex items-center gap-2">
                <Type className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <h3 className="text-sm font-bold">الخط وتخطيط الصفحة والتمرير التلقائي</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Font Size */}
                <div
                  className="rounded-xl p-4"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <p className="text-xs font-semibold mb-3" style={{ color: 'var(--text-secondary)' }}>
                    حجم خط الآيات
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onChangeFontSize(-2)}
                      className="tv-focusable px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <Minus className="w-3.5 h-3.5" />
                      <span>تصغير</span>
                    </button>
                    <span className="text-base font-bold tabular-nums">
                      {formatNum(fontSize)} px
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeFontSize(2)}
                      className="tv-focusable px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>تكبير</span>
                    </button>
                  </div>
                </div>

                {/* Page Spread + Fullscreen */}
                <div
                  className="rounded-xl p-4 space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    نمط عرض الصفحات والشاشة
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeSpreadMode(1)}
                      className="tv-focusable flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-medium cursor-pointer"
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
                      className="tv-focusable flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-medium cursor-pointer"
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
                      className="tv-focusable flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-medium cursor-pointer"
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
                      <span>{isFullscreen ? 'تصغير' : 'ملء الشاشة'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Auto-Scroll Control */}
              <div
                className="rounded-xl p-4 space-y-3"
                data-autoscroll-control="true"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">التمرير التلقائي المستمر</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      السرعة الحالية: {speedInfo.label} ({formatNum(speedInfo.clamped)}/{formatNum(10)} · ~
                      {formatNum(speedInfo.approxSecondsPerPage)} ث/صفحة)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleAutoScroll();
                      if (!autoScroll) onClose();
                    }}
                    className="tv-focusable inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: autoScroll ? '#dc2626' : 'var(--accent)',
                      color: autoScroll ? '#ffffff' : 'var(--accent-fg)',
                    }}
                  >
                    <ChevronsDown className="w-4 h-4" />
                    <span>{autoScroll ? 'إيقاف التمرير' : 'بدء التمرير التلقائي'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-3">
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
                    aria-label="شريط سرعة التمرير التلقائي"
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
                  {SCROLL_SPEED_PRESETS.map((preset) => (
                    <button
                      key={preset.speed}
                      type="button"
                      onClick={() => onChangeScrollSpeed(preset.speed)}
                      className="tv-focusable px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer flex-1 whitespace-nowrap"
                      style={{
                        backgroundColor:
                          speedInfo.clamped === preset.speed ? 'var(--accent)' : 'var(--bg-surface)',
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
            </section>
          )}

          {/* 4. Reciter & Tafsir Edition */}
          {showAudio && (
            <section aria-label="إعدادات التلاوة والتفسير" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Headphones className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  <h3 className="text-sm font-bold">التلاوة الصوتية وكتاب التفسير</h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSaveStop();
                      onClose();
                    }}
                    className="tv-focusable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    <span>حفظ موضع التوقف</span>
                  </button>
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    className="tv-focusable inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: isAudioPlaying ? '#dc2626' : 'var(--accent)',
                      color: isAudioPlaying ? '#ffffff' : 'var(--accent-fg)',
                    }}
                  >
                    {isAudioPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>إيقاف التلاوة</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>استماع للتلاوة</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  className="rounded-xl p-4"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <label htmlFor="pref-reciter" className="block text-xs font-semibold mb-2.5">
                    القارئ الافتراضي
                  </label>
                  <select
                    id="pref-reciter"
                    value={reciterId}
                    onChange={(e) => onChangeReciter(e.target.value)}
                    className="tv-focusable w-full px-3 py-2.5 rounded-xl text-sm"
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

                <div
                  className="rounded-xl p-4"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <label htmlFor="pref-tafsir" className="block text-xs font-semibold mb-2.5">
                    كتاب التفسير المعتمد
                  </label>
                  <select
                    id="pref-tafsir"
                    value={tafsirEdition}
                    onChange={(e) => onChangeTafsirEdition(e.target.value)}
                    className="tv-focusable w-full px-3 py-2.5 rounded-xl text-sm"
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
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

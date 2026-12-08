import React from 'react';
import {
  BookOpen,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  ChevronsDown,
  Columns2,
  FileText,
  Minus,
  Palette,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import type {
  AyahItem,
  MushafMode,
  ScrollSpeed,
  SpreadMode,
  ThemeId,
} from '../types/quran';
import {
  getScrollSpeedInfo,
  RECITER_OPTIONS,
  THEME_OPTIONS,
  toArabicDigits,
} from '../data/quranConfig';

interface AudioControlBarProps {
  currentPage: number;
  mushafMode: MushafMode;
  onToggleMushafMode: () => void;
  theme: ThemeId;
  onChangeTheme: (t: ThemeId) => void;
  spreadMode: SpreadMode;
  onToggleSpread: () => void;
  fontSize: number;
  onChangeFontSize: (delta: number) => void;
  autoScroll: boolean;
  scrollSpeed: ScrollSpeed;
  onToggleAutoScroll: () => void;
  onChangeScrollSpeed: (speed: ScrollSpeed) => void;
  tafsirOpen: boolean;
  onToggleTafsir: () => void;
  isAudioPlaying: boolean;
  playingAyah: AyahItem | null;
  reciterId: string;
  onChangeReciter: (id: string) => void;
  onTogglePlay: () => void;
  onNextAyah: () => void;
  onPrevAyah: () => void;
  onNextPage: () => void;
  onPrevPage: () => void;
  onSaveCurrentStop: () => void;
}

export const AudioControlBar: React.FC<AudioControlBarProps> = ({
  currentPage,
  mushafMode,
  onToggleMushafMode,
  theme,
  onChangeTheme,
  spreadMode,
  onToggleSpread,
  fontSize,
  onChangeFontSize,
  autoScroll,
  scrollSpeed,
  onToggleAutoScroll,
  onChangeScrollSpeed,
  tafsirOpen,
  onToggleTafsir,
  isAudioPlaying,
  playingAyah,
  reciterId,
  onChangeReciter,
  onTogglePlay,
  onNextAyah,
  onPrevAyah,
  onNextPage,
  onPrevPage,
  onSaveCurrentStop,
}) => {
  const speedInfo = getScrollSpeedInfo(scrollSpeed);

  return (
    <section
      aria-label="شريط القراءة والتحكم"
      data-screen-ui="true"
      className="sticky bottom-3 z-30 mx-auto w-full max-w-[1440px] px-4 md:px-6"
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 shadow-lg backdrop-blur-md"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        {/* Primary Zone: Reading & Visual Comfort Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Page Turn Controls (RTL: Right = Prev Page, Left = Next Page) */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onPrevPage}
              disabled={currentPage <= 1}
              aria-label="الصفحة السابقة"
              className="tv-focusable inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-40"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <ChevronRight className="w-4 h-4" />
              <span>السابقة</span>
            </button>

            <span
              className="px-2 text-xs tabular-nums font-semibold whitespace-nowrap"
              style={{ color: 'var(--text-secondary)' }}
            >
              {toArabicDigits(currentPage)}
              {spreadMode === 2 && currentPage < 605
                ? ` - ${toArabicDigits(currentPage + 1)}`
                : ''}
            </span>

            <button
              type="button"
              onClick={onNextPage}
              disabled={currentPage >= 605}
              aria-label="الصفحة التالية"
              className="tv-focusable inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-40"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <span>التالية</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Toggle Classic Mushaf vs Colored Tajweed Mushaf */}
          <button
            type="button"
            onClick={onToggleMushafMode}
            className="tv-focusable inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor:
                mushafMode !== 'classic' ? 'var(--accent)' : 'var(--bg-elevated)',
              color:
                mushafMode !== 'classic' ? 'var(--accent-fg)' : 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>
              {mushafMode === 'dar-marifah'
                ? 'دار المعرفة'
                : mushafMode === 'tajweed'
                  ? 'مصحف التجويد'
                  : 'المصحف العادي'}
            </span>
          </button>

          {/* Font Size Stepper */}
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
              style={{ color: 'var(--text-primary)' }}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span
              className="px-2 text-xs tabular-nums font-medium select-none"
              style={{ color: 'var(--text-secondary)' }}
            >
              الخط {toArabicDigits(fontSize)}
            </span>
            <button
              type="button"
              onClick={() => onChangeFontSize(2)}
              aria-label="تكبير الخط"
              className="tv-focusable p-2 cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Eye-Comfort Background Color Swatches */}
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
            }}
            aria-label="تغيير لون الخلفية سريعاً"
          >
            {THEME_OPTIONS.map((opt) => {
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTheme(opt.id)}
                  title={opt.name}
                  aria-label={`خلفية ${opt.name}`}
                  className="tv-focusable w-5 h-5 rounded-full cursor-pointer transition-transform"
                  style={{
                    backgroundColor: opt.swatchBg,
                    border: active
                      ? '2.5px solid var(--accent)'
                      : '1px solid rgba(128,128,128,0.45)',
                    transform: active ? 'scale(1.15)' : 'scale(1)',
                  }}
                />
              );
            })}
          </div>

          {/* 1-Page / 2-Page Spread */}
          <button
            type="button"
            onClick={onToggleSpread}
            className="tv-focusable inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: spreadMode === 2 ? 'var(--accent-soft)' : 'var(--bg-elevated)',
              color: spreadMode === 2 ? 'var(--accent)' : 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            {spreadMode === 2 ? (
              <>
                <Columns2 className="w-3.5 h-3.5" />
                <span>صفحتين</span>
              </>
            ) : (
              <>
                <FileText className="w-3.5 h-3.5" />
                <span>صفحة واحدة</span>
              </>
            )}
          </button>

          {/* Silent Auto Scroll + Speed Controls */}
          <div
            className="inline-flex items-center gap-1 rounded-lg p-0.5"
            data-autoscroll-control="true"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <button
              type="button"
              onClick={onToggleAutoScroll}
              className="tv-focusable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: autoScroll ? 'var(--accent)' : 'transparent',
                color: autoScroll ? 'var(--accent-fg)' : 'var(--text-primary)',
              }}
            >
              <ChevronsDown className="w-3.5 h-3.5" />
              <span>{autoScroll ? 'إيقاف التمرير' : 'تمرير تلقائي'}</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeScrollSpeed(Math.max(1, speedInfo.clamped - 1))}
              aria-label="تقليل سرعة التمرير"
              className="tv-focusable p-1.5 rounded cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Minus className="w-3 h-3" />
            </button>
            <span
              className="px-1 text-xs tabular-nums font-medium whitespace-nowrap select-none"
              style={{ color: autoScroll ? 'var(--accent)' : 'var(--text-secondary)' }}
              title={`الوقت التقريبي للصفحة: ${speedInfo.approxSecondsPerPage} ثانية`}
            >
              {toArabicDigits(speedInfo.clamped)}/١٠
            </span>
            <button
              type="button"
              onClick={() => onChangeScrollSpeed(Math.min(10, speedInfo.clamped + 1))}
              aria-label="زيادة سرعة التمرير"
              className="tv-focusable p-1.5 rounded cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          {/* Tafsir Toggle */}
          <button
            type="button"
            onClick={onToggleTafsir}
            className="tv-focusable inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: tafsirOpen ? 'var(--accent-soft)' : 'var(--bg-elevated)',
              color: tafsirOpen ? 'var(--accent)' : 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>التفسير</span>
          </button>

          {/* Save Stopping Point */}
          <button
            type="button"
            onClick={onSaveCurrentStop}
            aria-label="حفظ نقطة التوقف الحالية"
            className="tv-focusable inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">حفظ التوقف</span>
          </button>
        </div>

        {/* Companion Zone: Optional Live Listening */}
        <div
          className="flex items-center gap-2 pr-2"
          style={{ borderRight: '1px solid var(--border-hairline)' }}
        >
          <button
            type="button"
            onClick={onPrevAyah}
            aria-label="الآية السابقة"
            className="tv-focusable p-2 rounded-lg cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isAudioPlaying ? 'إيقاف التلاوة مؤقتاً' : 'استماع للتلاوة'}
            className="tv-focusable inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: isAudioPlaying ? 'var(--accent)' : 'var(--bg-elevated)',
              color: isAudioPlaying ? 'var(--accent-fg)' : 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            {isAudioPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>إيقاف</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>استماع</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNextAyah}
            aria-label="الآية التالية"
            className="tv-focusable p-2 rounded-lg cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <select
            aria-label="اختيار القارئ"
            value={reciterId}
            onChange={(e) => onChangeReciter(e.target.value)}
            className="tv-focusable rounded-lg px-2.5 py-2 text-xs font-medium cursor-pointer max-w-[155px]"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            {RECITER_OPTIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          {isAudioPlaying && playingAyah && (
            <span
              className="hidden 2xl:inline-block text-xs tabular-nums truncate max-w-[150px]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {playingAyah.surah.name} · {toArabicDigits(playingAyah.numberInSurah)}
            </span>
          )}
        </div>
      </div>
    </section>
  );
};

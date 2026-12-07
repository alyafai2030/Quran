import React from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
} from 'lucide-react';
import type { AyahItem, StoppingPoint } from '../types/quran';
import { TAFSIR_OPTIONS } from '../data/quranConfig';
import { useNumeralFormat } from '../context/NumeralContext';

interface TafsirPanelProps {
  open: boolean;
  ayah: AyahItem | null;
  tafsirEdition: string;
  onChangeTafsirEdition: (edition: string) => void;
  isPlayingThisAyah: boolean;
  isAudioPlaying: boolean;
  stoppingPoint: StoppingPoint | null;
  isBookmarked: boolean;
  onPlayAyah: (ayah: AyahItem) => void;
  onPauseAudio: () => void;
  onSaveStoppingPoint: (ayah: AyahItem) => void;
  onToggleBookmark: (ayah: AyahItem) => void;
  onPrevAyah: () => void;
  onNextAyah: () => void;
  onClose: () => void;
}

export const TafsirPanel: React.FC<TafsirPanelProps> = ({
  open,
  ayah,
  tafsirEdition,
  onChangeTafsirEdition,
  isPlayingThisAyah,
  isAudioPlaying,
  stoppingPoint,
  isBookmarked,
  onPlayAyah,
  onPauseAudio,
  onSaveStoppingPoint,
  onToggleBookmark,
  onPrevAyah,
  onNextAyah,
  onClose,
}) => {
  const { formatNum } = useNumeralFormat();

  if (!open || !ayah) return null;

  const isSavedStop = stoppingPoint?.globalAyahNumber === ayah.number;

  return (
    <div
      data-screen-ui="true"
      role="dialog"
      aria-modal="true"
      aria-label="التفسير وعلوم الآية"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 md:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl p-5 md:p-6 shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-4 pb-4 mb-4 shrink-0"
          style={{ borderBottom: '1px solid var(--border-hairline)' }}
        >
          <div>
            <h3 className="text-base md:text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              التفسير وعلوم الآية
            </h3>
            <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {ayah.surah.name} · الآية {formatNum(ayah.numberInSurah)} · صفحة{' '}
              {formatNum(ayah.page)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق التفسير"
            className="tv-focusable p-2 rounded-lg cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto space-y-4 pl-1">
          {/* Selected Ayah Excerpt */}
          <div
            className="rounded-xl p-4"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <p
              className="font-quran text-2xl md:text-[26px] leading-loose text-right"
              style={{ color: 'var(--text-primary)' }}
            >
              {ayah.text}{' '}
              <span style={{ color: 'var(--accent)' }}>
                ﴿{formatNum(ayah.numberInSurah)}﴾
              </span>
            </p>
          </div>

          {/* Action Buttons Row */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                isPlayingThisAyah && isAudioPlaying ? onPauseAudio() : onPlayAyah(ayah)
              }
              className="tv-focusable inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              {isPlayingThisAyah && isAudioPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>إيقاف التلاوة</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>استماع للآية</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onSaveStoppingPoint(ayah)}
              className="tv-focusable inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: isSavedStop ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                color: isSavedStop ? 'var(--accent)' : 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              <span>{isSavedStop ? 'نقطة التوقف الحالية' : 'حفظ نقطة التوقف'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(ayah)}
              className="tv-focusable inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: isBookmarked ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                color: isBookmarked ? 'var(--accent)' : 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{isBookmarked ? 'محفوظة' : 'إضافة علامة'}</span>
            </button>
          </div>

          {/* Tafsir Source Selector */}
          <div>
            <p
              className="block text-xs font-medium mb-2"
              style={{ color: 'var(--text-secondary)' }}
            >
              كتاب التفسير
            </p>
            <div className="flex flex-wrap gap-1.5">
              {TAFSIR_OPTIONS.map((opt) => {
                const active = tafsirEdition === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTafsirEdition(opt.id)}
                    className="tv-focusable px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'var(--bg-elevated)',
                      color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    {opt.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tafsir Body Text */}
          <div
            className="rounded-xl p-4 md:p-5"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <p
              className="text-base md:text-lg leading-loose"
              style={{ color: 'var(--text-primary)' }}
            >
              {ayah.tafsir || 'جاري تحميل التفسير...'}
            </p>
          </div>
        </div>

        {/* Next / Prev Ayah Stepper */}
        <div
          className="flex items-center justify-between gap-3 pt-4 mt-4 shrink-0"
          style={{ borderTop: '1px solid var(--border-hairline)' }}
        >
          <button
            type="button"
            onClick={onPrevAyah}
            className="tv-focusable inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <ChevronRight className="w-4 h-4" />
            <span>الآية السابقة</span>
          </button>

          <button
            type="button"
            onClick={onNextAyah}
            className="tv-focusable inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <span>الآية التالية</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type {
  AyahItem,
  FrameColorId,
  FrameStyle,
  MushafMode,
  MushafPageData,
  StoppingPoint,
} from '../types/quran';
import { FRAME_COLOR_OPTIONS, splitBismillah } from '../data/quranConfig';
import { useNumeralFormat } from '../context/NumeralContext';
import { useMadinahPageFont } from '../data/madinahFontLoader';
import {
  DAR_MARIFAH_LEGEND_ITEMS,
  DAR_MARIFAH_RULES,
  normalizeUthmaniGlyphs,
  parseTajweedText,
  TAJWEED_LEGEND_ITEMS,
  TAJWEED_RULES,
} from '../data/tajweedParser';

interface MushafPageViewProps {
  pageData: MushafPageData | null;
  loading: boolean;
  error: string | null;
  fontSize: number;
  mushafMode: MushafMode;
  isDarkTheme: boolean;
  frameStyle: FrameStyle;
  frameColor: FrameColorId;
  highlightedAyahNumber: number | null;
  playingAyahNumber: number | null;
  stoppingPoint: StoppingPoint | null;
  bookmarkedNumbers: Set<number>;
  onOpenAyahMenu: (ayah: AyahItem, clientX: number, clientY: number) => void;
  onPlayFromAyah: (ayah: AyahItem) => void;
  onRetry: () => void;
  continuousMode?: boolean;
  isFirstContinuous?: boolean;
  isLastContinuous?: boolean;
  onPrevPage?: () => void;
  onNextPage?: () => void;
  hasPrevPage?: boolean;
  hasNextPage?: boolean;
}

const CornerOrnament: React.FC<{ color: string; positionClass: string; rotateDeg: number }> = ({
  color,
  positionClass,
  rotateDeg,
}) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 48 48"
    className={`pointer-events-none absolute w-9 h-9 md:w-11 md:h-11 ${positionClass}`}
    style={{ transform: `rotate(${rotateDeg}deg)`, color }}
    fill="none"
  >
    <path
      d="M4 4 H24 C15 4 10 9 10 18 V4 M4 4 V24 C4 15 9 10 18 10 H4"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <path
      d="M8 8 L16 16 M14 4 L22 12 M4 14 L12 22"
      stroke="currentColor"
      strokeWidth="1"
      strokeOpacity="0.65"
    />
    <circle cx="10" cy="10" r="2.2" fill="currentColor" fillOpacity="0.85" />
    <path
      d="M26 4 H40 M4 26 V40"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeOpacity="0.55"
    />
  </svg>
);

const SurahHeaderCartouche: React.FC<{
  surahName: string;
  revelationType: string;
  ayahsCountLabel: string;
  fontSize: number;
  frameStyle: FrameStyle;
  frameHex: string;
  isDarMarifah?: boolean;
}> = ({
  surahName,
  revelationType,
  ayahsCountLabel,
  fontSize,
  frameStyle,
  frameHex,
  isDarMarifah = false,
}) => (
  <div
    className="relative flex flex-col items-center justify-center py-2 px-5 my-1.5 rounded-lg text-center select-none"
    style={{
      backgroundColor: isDarMarifah ? '#eef4ea' : 'var(--bg-surface)',
      backgroundImage: isDarMarifah
        ? 'linear-gradient(90deg, rgba(21,128,61,0.12) 0%, rgba(197,155,39,0.18) 50%, rgba(21,128,61,0.12) 100%)'
        : undefined,
      border: isDarMarifah
        ? '1.5px solid #c59b27'
        : frameStyle === 'none'
        ? '1px solid var(--border-hairline)'
        : `1.5px solid ${frameHex}99`,
      boxShadow: isDarMarifah
        ? 'inset 0 0 0 2px #fcf7e8, inset 0 0 0 3.5px #15803d'
        : frameStyle === 'ornate'
        ? `inset 0 0 0 2px var(--bg-elevated), inset 0 0 0 3.5px ${frameHex}55`
        : undefined,
    }}
  >
    <div className="flex items-center gap-3 w-full justify-center">
      <span
        className="hidden sm:block h-px flex-1 max-w-[110px]"
        style={{
          backgroundColor: isDarMarifah
            ? '#c59b27'
            : frameStyle === 'none'
            ? 'var(--border-hairline)'
            : `${frameHex}66`,
        }}
      />
      <h2
        className="font-quran font-bold tracking-normal leading-snug"
        style={{
          fontSize: `${Math.max(20, Math.min(28, fontSize * 0.86))}px`,
          color: isDarMarifah
            ? '#14532d'
            : frameStyle === 'none'
            ? 'var(--accent)'
            : frameHex,
        }}
      >
        {surahName}
      </h2>
      <span
        className="hidden sm:block h-px flex-1 max-w-[110px]"
        style={{
          backgroundColor: isDarMarifah
            ? '#c59b27'
            : frameStyle === 'none'
            ? 'var(--border-hairline)'
            : `${frameHex}66`,
        }}
      />
    </div>
    <p
      className="font-ui text-[11px] leading-tight mt-0.5"
      style={{ color: isDarMarifah ? '#3f6212' : 'var(--text-secondary)' }}
    >
      {revelationType === 'Meccan' ? 'مكية' : 'مدنية'}
      <span className="mx-1.5" aria-hidden="true">
        ·
      </span>
      <span className="tabular-nums">{ayahsCountLabel} آية</span>
    </p>
  </div>
);

const AyahRosetteFallback: React.FC<{
  label: string;
  color: string;
  highlight: boolean;
  hasSajda?: boolean;
  isDarMarifah?: boolean;
}> = ({ label, color, highlight, hasSajda, isDarMarifah = false }) => (
  <span
    className="relative inline-flex items-center justify-center align-middle mx-1 select-none"
    style={{
      width: '1.38em',
      height: '1.38em',
      fontSize: '0.68em',
      verticalAlign: 'middle',
      color: isDarMarifah ? '#ffffff' : color,
    }}
  >
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      className="absolute inset-0 w-full h-full pointer-events-none"
      fill="none"
    >
      {isDarMarifah ? (
        <>
          <circle
            cx="20"
            cy="20"
            r="16"
            fill={highlight ? '#991b1b' : '#1d4ed8'}
            stroke="#c59b27"
            strokeWidth="2.2"
          />
          <circle
            cx="20"
            cy="20"
            r="12.5"
            stroke="#fde68a"
            strokeWidth="0.9"
            strokeOpacity="0.9"
          />
        </>
      ) : (
        <>
          <circle
            cx="20"
            cy="20"
            r="15.5"
            stroke="currentColor"
            strokeWidth="1.6"
            fill={highlight ? 'var(--accent-soft)' : 'none'}
          />
          <circle
            cx="20"
            cy="20"
            r="12"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeOpacity="0.65"
          />
        </>
      )}
    </svg>
    <span className="relative z-10 font-ui font-bold leading-none tabular-nums pt-[0.06em]">
      {label}
      {hasSajda ? '۩' : ''}
    </span>
  </span>
);

export const MushafPageView: React.FC<MushafPageViewProps> = ({
  pageData,
  loading,
  error,
  fontSize,
  mushafMode,
  isDarkTheme,
  frameStyle,
  frameColor,
  highlightedAyahNumber,
  playingAyahNumber,
  stoppingPoint,
  bookmarkedNumbers,
  onOpenAyahMenu,
  onPlayFromAyah,
  onRetry,
  continuousMode = false,
  isFirstContinuous = true,
  isLastContinuous = true,
  onPrevPage,
  onNextPage,
  hasPrevPage = false,
  hasNextPage = false,
}) => {
  const { formatNum } = useNumeralFormat();
  const { ready: qcfFontReady, fontFamily: qcfFontFamily } = useMadinahPageFont(
    pageData?.page
  );

  const frameHex =
    FRAME_COLOR_OPTIONS.find((c) => c.id === frameColor)?.hex || '#15803d';

  const ayahByNumber = useMemo(() => {
    const map = new Map<number, AyahItem>();
    for (const a of pageData?.ayahs || []) {
      map.set(a.number, a);
    }
    return map;
  }, [pageData?.ayahs]);

  if (loading && !pageData) {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-[620px] rounded-xl p-8"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div
          className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin mb-4"
          style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
        />
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          جاري تحميل الصفحة المباركة...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-[540px] rounded-xl p-8 text-center"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <p className="text-base font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
          تعذر تحميل هذه الصفحة
        </p>
        <p className="text-sm mb-5 max-w-md" style={{ color: 'var(--text-secondary)' }}>
          {error}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="tv-focusable px-5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-fg)',
          }}
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  if (!pageData || pageData.ayahs.length === 0) {
    return null;
  }

  const firstAyah = pageData.ayahs[0];
  const uniqueSurahs = Array.from(
    new Map(pageData.ayahs.map((a) => [a.surah.number, a.surah])).values()
  );
  const headerSurahNames = uniqueSurahs.map((s) => s.name).join(' — ');
  const isOpeningPage = pageData.page === 1 || pageData.page === 2;
  const isDarMarifah = mushafMode === 'dar-marifah';
  const activeRules = isDarMarifah ? DAR_MARIFAH_RULES : TAJWEED_RULES;
  const activeLegendItems = isDarMarifah ? DAR_MARIFAH_LEGEND_ITEMS : TAJWEED_LEGEND_ITEMS;

  const outerFrameStyle: React.CSSProperties = isDarMarifah
    ? isOpeningPage
      ? {
          backgroundColor: isDarkTheme ? 'var(--bg-elevated)' : '#fcf7e8',
          color: isDarkTheme ? 'var(--text-primary)' : '#1c1917',
          border: '6px solid #c59b27',
          boxShadow: isDarkTheme
            ? 'inset 0 0 0 5px #1d4ed8, inset 0 0 0 9px #9f1239, inset 0 0 0 13px #15803d, inset 0 0 0 16px #c59b27'
            : 'inset 0 0 0 5px #1d4ed8, inset 0 0 0 9px #9f1239, inset 0 0 0 13px #15803d, inset 0 0 0 17px #fcf7e8, inset 0 0 0 19px #c59b27',
        }
      : {
          backgroundColor: isDarkTheme ? 'var(--bg-elevated)' : '#fcf7e8',
          color: isDarkTheme ? 'var(--text-primary)' : '#1c1917',
          border: '4px solid #c59b27',
          boxShadow: isDarkTheme
            ? 'inset 0 0 0 3px #1d4ed8, inset 0 0 0 6px #15803d, inset 0 0 0 8px #c59b27'
            : 'inset 0 0 0 3px #1d4ed8, inset 0 0 0 6px #9f1239, inset 0 0 0 9px #fcf7e8, inset 0 0 0 11px #c59b27',
        }
    : frameStyle === 'none'
    ? {
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-hairline)',
      }
    : isOpeningPage
    ? {
        backgroundColor: 'var(--bg-elevated)',
        border: `3px solid ${frameHex}`,
        boxShadow: `inset 0 0 0 6px var(--bg-elevated), inset 0 0 0 8px ${frameHex}, inset 0 0 0 12px var(--bg-surface), inset 0 0 0 13.5px ${frameHex}88`,
      }
    : {
        backgroundColor: 'var(--bg-elevated)',
        border: `2px solid ${frameHex}`,
        boxShadow: `inset 0 0 0 4px var(--bg-elevated), inset 0 0 0 5.5px ${frameHex}88`,
      };

  const radiusClass = continuousMode
    ? `${isFirstContinuous ? 'rounded-t-xl' : 'rounded-t-none'} ${
        isLastContinuous ? 'rounded-b-xl' : 'rounded-b-none'
      }`
    : 'rounded-xl';

  const overlapClass =
    continuousMode && !isFirstContinuous
      ? frameStyle === 'none'
        ? '-mt-px'
        : '-mt-[2px]'
      : '';

  const useMadinahLines =
    mushafMode === 'classic' &&
    Array.isArray(pageData.madinahLines) &&
    pageData.madinahLines.length > 0;

  return (
    <article
      data-mushaf-page={pageData.page}
      aria-label={`صفحة ${pageData.page}`}
      className={`relative flex flex-col justify-between transition-colors ${radiusClass} ${overlapClass} ${
        continuousMode
          ? frameStyle === 'none' && !isDarMarifah
            ? `${isFirstContinuous ? 'pt-5' : 'pt-4'} ${isLastContinuous ? 'pb-5' : 'pb-3'} px-5 md:px-9 min-h-0`
            : `${isFirstContinuous ? 'pt-7' : 'pt-5'} ${isLastContinuous ? 'pb-7' : 'pb-4'} px-7 md:px-11 min-h-0`
          : (isOpeningPage && (frameStyle !== 'none' || isDarMarifah))
          ? 'min-h-[640px] px-9 py-9 md:px-16 md:py-12'
          : frameStyle === 'none' && !isDarMarifah
          ? 'min-h-[640px] px-5 py-5 md:px-9 md:py-7'
          : 'min-h-[640px] px-7 py-7 md:px-11 md:py-9'
      }`}
      style={outerFrameStyle}
    >
      {/* Ornate Islamic Geometric Corner Ornaments */}
      {(frameStyle === 'ornate' || isDarMarifah) && (
        <>
          {(!continuousMode || isFirstContinuous) && (
            <>
              <CornerOrnament
                color={isDarMarifah ? '#c59b27' : frameHex}
                positionClass={isDarMarifah ? 'top-4 right-4' : 'top-2 right-2'}
                rotateDeg={90}
              />
              <CornerOrnament
                color={isDarMarifah ? '#c59b27' : frameHex}
                positionClass={isDarMarifah ? 'top-4 left-4' : 'top-2 left-2'}
                rotateDeg={0}
              />
            </>
          )}
          {(!continuousMode || isLastContinuous) && (
            <>
              <CornerOrnament
                color={isDarMarifah ? '#c59b27' : frameHex}
                positionClass={isDarMarifah ? 'bottom-4 right-4' : 'bottom-2 right-2'}
                rotateDeg={180}
              />
              <CornerOrnament
                color={isDarMarifah ? '#c59b27' : frameHex}
                positionClass={isDarMarifah ? 'bottom-4 left-4' : 'bottom-2 left-2'}
                rotateDeg={270}
              />
            </>
          )}
        </>
      )}

      {/* Top Madinah Mushaf Header Bar: Surah Name on Right · Juz on Left */}
      {(!continuousMode || isFirstContinuous) && (
        <header
          className="flex items-center justify-between gap-4 pb-2.5 mb-3 text-xs md:text-sm"
          style={{
            borderBottom:
              frameStyle === 'none'
                ? '1px solid var(--border-hairline)'
                : `1px solid ${frameHex}55`,
            color: 'var(--text-secondary)',
          }}
        >
          <span
            className="font-quran text-base md:text-lg font-bold truncate px-2.5 py-0.5 rounded"
            style={{
              color: 'var(--text-primary)',
              border:
                frameStyle === 'none'
                  ? '1px solid var(--border-hairline)'
                  : `1px solid ${frameHex}55`,
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            {headerSurahNames}
          </span>

          <span
            className="font-quran text-base md:text-lg font-bold shrink-0 px-2.5 py-0.5 rounded tabular-nums"
            style={{
              color: 'var(--text-primary)',
              border:
                frameStyle === 'none'
                  ? '1px solid var(--border-hairline)'
                  : `1px solid ${frameHex}55`,
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            الجزء {formatNum(firstAyah.juz)}
          </span>
        </header>
      )}

      {/* Mushaf Body: Authentic 15-Line Madinah Layout (QCF V1) or Tajweed/Offline Fallback */}
      {useMadinahLines && pageData.madinahLines ? (
        <div
          dir="rtl"
          className={`flex-1 flex flex-col ${
            isOpeningPage ? 'justify-center gap-y-2' : 'justify-between gap-y-1'
          }`}
          style={{
            fontFamily: qcfFontReady
              ? `"${qcfFontFamily}", "UthmanicHafs", serif`
              : '"UthmanicHafs", serif',
            fontSize: `${fontSize}px`,
            lineHeight: qcfFontReady ? 1.85 : 2.1,
          }}
        >
          {pageData.madinahLines.map((line) => {
            const firstWord = line.words[0];
            const startsNewSurah = Boolean(
              firstWord && firstWord.numberInSurah === 1 && firstWord.position === 1
            );
            const startingAyah = startsNewSurah
              ? ayahByNumber.get(firstWord.ayahGlobalNumber)
              : undefined;
            const showBismillah = Boolean(
              startingAyah &&
                startingAyah.surah.number !== 1 &&
                startingAyah.surah.number !== 9
            );

            const isCenteredLine =
              isOpeningPage || line.isSurahLastLine || line.words.length <= 2;

            return (
              <React.Fragment key={line.lineNumber}>
                {startsNewSurah && startingAyah && (
                  <div className="my-1">
                    <SurahHeaderCartouche
                      surahName={startingAyah.surah.name}
                      revelationType={startingAyah.surah.revelationType}
                      ayahsCountLabel={formatNum(startingAyah.surah.numberOfAyahs)}
                      fontSize={fontSize}
                      frameStyle={frameStyle}
                      frameHex={frameHex}
                    />
                    {showBismillah && (
                      <p
                        className="font-quran text-center my-1.5 select-none"
                        style={{
                          fontSize: `${Math.max(20, fontSize * 0.88)}px`,
                          lineHeight: 1.8,
                          color: 'var(--text-primary)',
                        }}
                      >
                        بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                      </p>
                    )}
                  </div>
                )}

                <div
                  className={`flex flex-nowrap items-baseline w-full ${
                    isCenteredLine ? 'justify-center gap-x-[0.22em]' : 'justify-between'
                  }`}
                >
                  {line.words.map((word) => {
                    const ayah = ayahByNumber.get(word.ayahGlobalNumber);
                    const isPlaying = playingAyahNumber === word.ayahGlobalNumber;
                    const isHighlighted = highlightedAyahNumber === word.ayahGlobalNumber;
                    const isStoppingPoint =
                      stoppingPoint?.globalAyahNumber === word.ayahGlobalNumber;
                    const isBookmarked = bookmarkedNumbers.has(word.ayahGlobalNumber);
                    const isEndGlyph = word.charType === 'end';

                    const glyphText = qcfFontReady
                      ? word.codeV1
                      : isEndGlyph
                      ? `﴿${formatNum(word.numberInSurah)}﴾`
                      : word.textUthmani;

                    return (
                      <span
                        key={word.id}
                        role="button"
                        tabIndex={word.position === 1 ? 0 : -1}
                        data-ayah-global={word.ayahGlobalNumber}
                        data-tv-ayah={word.position === 1 ? 'true' : undefined}
                        aria-label={
                          ayah
                            ? `${ayah.surah.name} الآية ${ayah.numberInSurah}`
                            : undefined
                        }
                        onClick={(e) => {
                          if (!ayah) return;
                          e.stopPropagation();
                          onOpenAyahMenu(ayah, e.clientX, e.clientY);
                        }}
                        onDoubleClick={(e) => {
                          if (!ayah) return;
                          e.stopPropagation();
                          onPlayFromAyah(ayah);
                        }}
                        onKeyDown={(e) => {
                          if (!ayah) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            const rect = e.currentTarget.getBoundingClientRect();
                            onOpenAyahMenu(
                              ayah,
                              rect.left + rect.width / 2,
                              rect.bottom
                            );
                          }
                        }}
                        className={`tv-focusable inline-block whitespace-nowrap cursor-pointer rounded transition-colors ${
                          isEndGlyph ? 'px-0.5' : 'px-[1px]'
                        }`}
                        style={{
                          backgroundColor:
                            isPlaying || isHighlighted
                              ? 'var(--accent-soft)'
                              : isEndGlyph && (isStoppingPoint || isBookmarked)
                              ? 'var(--accent-soft)'
                              : 'transparent',
                          color: isPlaying
                            ? 'var(--accent)'
                            : isEndGlyph &&
                              (isStoppingPoint || isBookmarked || isHighlighted)
                            ? 'var(--accent)'
                            : 'var(--text-primary)',
                        }}
                      >
                        {glyphText}
                      </span>
                    );
                  })}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      ) : (
        <div
          dir="rtl"
          className={`flex-1 font-quran ${
            isDarMarifah && isOpeningPage
              ? 'text-center flex flex-col justify-center leading-loose'
              : 'mushaf-justified'
          }`}
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: fontSize >= 38 ? 2.25 : 2.15,
          }}
        >
          {pageData.ayahs.map((ayah) => {
            const isFirstAyahOfSurah = ayah.numberInSurah === 1;
            const { hasBismillahHeader, cleanText } = splitBismillah(
              ayah.text,
              ayah.surah.number,
              ayah.numberInSurah
            );

            const isPlaying = playingAyahNumber === ayah.number;
            const isHighlighted = highlightedAyahNumber === ayah.number;
            const isStoppingPoint = stoppingPoint?.globalAyahNumber === ayah.number;
            const isBookmarked = bookmarkedNumbers.has(ayah.number);

            const useTajweed =
              (mushafMode === 'tajweed' || mushafMode === 'dar-marifah') &&
              Boolean(ayah.tajweedText);
            const tajweedSegments = useTajweed
              ? parseTajweedText(ayah.tajweedText || '')
              : null;

            return (
              <React.Fragment key={ayah.number}>
                {isFirstAyahOfSurah && (
                  <div className="my-3 first:mt-0 select-none text-center">
                    <SurahHeaderCartouche
                      surahName={ayah.surah.name}
                      revelationType={ayah.surah.revelationType}
                      ayahsCountLabel={formatNum(ayah.surah.numberOfAyahs)}
                      fontSize={fontSize}
                      frameStyle={frameStyle}
                      frameHex={frameHex}
                      isDarMarifah={isDarMarifah}
                    />
                    {hasBismillahHeader && (
                      <p
                        className="font-quran text-center my-2.5"
                        style={{
                          fontSize: `${Math.max(20, fontSize * 0.88)}px`,
                          color: isDarMarifah && !isDarkTheme ? '#1c1917' : 'var(--text-primary)',
                        }}
                      >
                        بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                      </p>
                    )}
                  </div>
                )}

                <span
                  role="button"
                  tabIndex={0}
                  data-ayah-global={ayah.number}
                  data-tv-ayah="true"
                  aria-label={`${ayah.surah.name} الآية ${ayah.numberInSurah}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenAyahMenu(ayah, e.clientX, e.clientY);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onPlayFromAyah(ayah);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      const rect = e.currentTarget.getBoundingClientRect();
                      onOpenAyahMenu(ayah, rect.left + rect.width / 2, rect.bottom);
                    }
                  }}
                  className="tv-focusable inline rounded cursor-pointer transition-colors"
                  style={{
                    backgroundColor:
                      isPlaying || isHighlighted ? 'var(--accent-soft)' : 'transparent',
                    color: isPlaying
                      ? 'var(--accent)'
                      : isDarMarifah && !isDarkTheme
                      ? '#1c1917'
                      : 'var(--text-primary)',
                  }}
                >
                  {tajweedSegments
                    ? tajweedSegments.map((seg, idx) => {
                        const ruleInfo = seg.rule ? activeRules[seg.rule] : null;
                        const segColor = ruleInfo
                          ? isDarkTheme
                            ? ruleInfo.darkColor
                            : ruleInfo.lightColor
                          : undefined;
                        return (
                          <span
                            key={idx}
                            title={ruleInfo?.label}
                            style={segColor ? { color: segColor } : undefined}
                          >
                            {seg.text}
                          </span>
                        );
                      })
                    : normalizeUthmaniGlyphs(cleanText)}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenAyahMenu(ayah, e.clientX, e.clientY);
                    }}
                    title="خيارات الآية"
                    aria-label={`خيارات الآية ${ayah.numberInSurah}`}
                    className="tv-focusable inline cursor-pointer align-middle focus:outline-none"
                  >
                    <AyahRosetteFallback
                      label={formatNum(ayah.numberInSurah)}
                      color={
                        isStoppingPoint || isPlaying || isHighlighted || isBookmarked
                          ? 'var(--accent)'
                          : frameStyle !== 'none'
                          ? frameHex
                          : 'var(--text-secondary)'
                      }
                      highlight={isStoppingPoint || isBookmarked}
                      hasSajda={ayah.sajda}
                      isDarMarifah={isDarMarifah}
                    />
                  </button>
                </span>{' '}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Optional Tajweed Legend when Colored Tajweed or Dar Al-Marifah mode is active */}
      {(mushafMode === 'tajweed' || mushafMode === 'dar-marifah') &&
        (!continuousMode || isLastContinuous) && (
          <div
            aria-label="دليل ألوان التجويد"
            className={`mt-5 pt-3 grid gap-x-3 gap-y-1.5 text-[11px] font-ui ${
              isDarMarifah ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
            }`}
            style={{
              borderTop: isDarMarifah
                ? '1px solid #c59b2766'
                : frameStyle === 'none'
                ? '1px solid var(--border-hairline)'
                : `1px solid ${frameHex}55`,
            }}
          >
            {activeLegendItems.map((item) => (
              <span
                key={item.code}
                className="inline-flex items-center gap-1.5"
                style={{ color: isDarMarifah && !isDarkTheme ? '#57534e' : 'var(--text-secondary)' }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: isDarkTheme ? item.darkColor : item.lightColor,
                  }}
                />
                <span className="truncate">{item.title}</span>
              </span>
            ))}
          </div>
        )}

      {/* Bottom Madinah Mushaf Page Number Footer */}
      <footer
        className={`flex items-center gap-4 text-xs ${
          continuousMode ? 'pt-3 mt-3 justify-center' : 'justify-between pt-3 mt-4'
        }`}
        style={{
          borderTop:
            frameStyle === 'none'
              ? '1px solid var(--border-hairline)'
              : `1px solid ${frameHex}44`,
          color: 'var(--text-muted)',
        }}
      >
        {continuousMode ? (
          <span
            className="font-quran tabular-nums text-base md:text-lg font-bold"
            style={{ color: 'var(--text-primary)' }}
          >
            {formatNum(pageData.page)}
          </span>
        ) : (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPrevPage?.();
              }}
              disabled={!hasPrevPage || !onPrevPage}
              className="tv-focusable inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-30"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <ChevronRight className="w-3.5 h-3.5" />
              <span>السابقة</span>
            </button>

            <span
              className="font-quran tabular-nums text-base md:text-lg font-bold px-3"
              style={{ color: 'var(--text-primary)' }}
            >
              {formatNum(pageData.page)}
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNextPage?.();
              }}
              disabled={!hasNextPage || !onNextPage}
              className="tv-focusable inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-30"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <span>التالية</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </footer>
    </article>
  );
};

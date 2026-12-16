import React, { useMemo } from 'react';
import type {
  AyahItem,
  BookmarkColorId,
  BookmarkItem,
  BookmarkShapeId,
  FrameColorId,
  FrameStyle,
  MushafMode,
  MushafPageData,
  StoppingPoint,
} from '../types/quran';
import {
  FRAME_COLOR_OPTIONS,
  getBookmarkColorHex,
  getJuzForPage,
  splitBismillah,
} from '../data/quranConfig';
import { useNumeralFormat } from '../context/NumeralContext';
import { useMadinahPageFont } from '../data/madinahFontLoader';
import {
  DAR_MARIFAH_RULES,
  normalizeUthmaniGlyphs,
  parseTajweedText,
  TAJWEED_RULES,
} from '../data/tajweedParser';
import {
  ImageMushafFrame,
  type ImageFrameVariant,
  MushafOrnateFrame,
} from './MushafOrnateFrame';
import { OpeningMushafPage } from './OpeningMushafPage';
import { KhatmQuranDuaSection } from './KhatmQuranDuaSection';
import { BookmarkMarkerIcon } from './BookmarkMarkerIcon';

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
  bookmarkedByAyah?: Map<number, BookmarkItem>;
  defaultBookmarkShape?: BookmarkShapeId;
  defaultBookmarkColor?: BookmarkColorId;
  onOpenAyahMenu: (
    ayah: AyahItem,
    clientX: number,
    clientY: number,
    autoSaveOnNumber?: boolean
  ) => void;
  onPlayFromAyah: (ayah: AyahItem) => void;
  onRetry: () => void;
  continuousMode?: boolean;
  isFirstContinuous?: boolean;
  isLastContinuous?: boolean;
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
  editionAccentHex?: string;
  editionTintBg?: string;
}> = ({
  surahName,
  revelationType,
  ayahsCountLabel,
  fontSize,
  frameStyle,
  frameHex,
  isDarMarifah = false,
  editionAccentHex,
  editionTintBg,
}) => {
  const customAccent = isDarMarifah ? '#14532d' : editionAccentHex;
  return (
    <div
      className="relative flex flex-col items-center justify-center py-2 px-5 my-1.5 rounded-lg text-center select-none"
      style={{
        backgroundColor: isDarMarifah
          ? '#eef4ea'
          : editionTintBg || 'var(--bg-surface)',
        backgroundImage: isDarMarifah
          ? 'linear-gradient(90deg, rgba(21,128,61,0.12) 0%, rgba(197,155,39,0.18) 50%, rgba(21,128,61,0.12) 100%)'
          : editionAccentHex
          ? `linear-gradient(90deg, ${editionAccentHex}18 0%, rgba(197,155,39,0.16) 50%, ${editionAccentHex}18 100%)`
          : undefined,
        border:
          isDarMarifah || editionAccentHex
            ? '1.5px solid #c59b27'
            : frameStyle === 'none'
            ? '1px solid var(--border-hairline)'
            : `1.5px solid ${frameHex}99`,
        boxShadow: isDarMarifah
          ? 'inset 0 0 0 2px #fcf7e8, inset 0 0 0 3.5px #15803d'
          : editionAccentHex
          ? `inset 0 0 0 2px var(--bg-elevated), inset 0 0 0 3.5px ${editionAccentHex}`
          : frameStyle === 'ornate'
          ? `inset 0 0 0 2px var(--bg-elevated), inset 0 0 0 3.5px ${frameHex}55`
          : undefined,
      }}
    >
      <div className="flex items-center gap-3 w-full justify-center">
        <span
          className="hidden sm:block h-px flex-1 max-w-[110px]"
          style={{
            backgroundColor:
              isDarMarifah || editionAccentHex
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
            color: customAccent
              ? customAccent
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
            backgroundColor:
              isDarMarifah || editionAccentHex
                ? '#c59b27'
                : frameStyle === 'none'
                ? 'var(--border-hairline)'
                : `${frameHex}66`,
          }}
        />
      </div>
      <p
        className="font-ui text-[11px] leading-tight mt-0.5"
        style={{
          color: isDarMarifah
            ? '#3f6212'
            : editionAccentHex
            ? editionAccentHex
            : 'var(--text-secondary)',
        }}
      >
        {revelationType === 'Meccan' ? 'مكية' : 'مدنية'}
        <span className="mx-1.5" aria-hidden="true">
          ·
        </span>
        <span className="tabular-nums">{ayahsCountLabel} آية</span>
      </p>
    </div>
  );
};

const AyahRosetteFallback: React.FC<{
  label: string;
  color: string;
  highlight: boolean;
  hasSajda?: boolean;
  isDarMarifah?: boolean;
}> = ({ label, color, highlight, hasSajda, isDarMarifah = false }) => {
  const charCount = label.length + (hasSajda ? 1 : 0);
  const digitFontSize =
    charCount >= 4
      ? '0.31em'
      : charCount === 3
      ? '0.37em'
      : charCount === 2
      ? '0.46em'
      : '0.56em';

  return (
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
      <span
        className="relative z-10 font-ui font-bold leading-none tabular-nums tracking-tight whitespace-nowrap pt-[0.04em]"
        style={{ fontSize: digitFontSize }}
      >
        {label}
        {hasSajda ? '۩' : ''}
      </span>
    </span>
  );
};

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
  bookmarkedByAyah,
  defaultBookmarkShape = 'ribbon',
  defaultBookmarkColor = 'red',
  onOpenAyahMenu,
  onPlayFromAyah,
  onRetry,
  continuousMode = false,
  isFirstContinuous = true,
  isLastContinuous = true,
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

  const isKhatmPage = pageData?.page === 605;
  if (!pageData || (!isKhatmPage && pageData.ayahs.length === 0)) {
    return null;
  }

  const firstAyah = pageData.ayahs[0];
  const uniqueSurahs = Array.from(
    new Map(pageData.ayahs.map((a) => [a.surah.number, a.surah])).values()
  );
  const headerSurahNames = isKhatmPage
    ? 'دعاء ختم القرآن الكريم'
    : uniqueSurahs.map((s) => s.name).join(' — ');
  const isOpeningPage = pageData.page === 1 || pageData.page === 2;
  if (isOpeningPage) {
    return (
      <OpeningMushafPage
        pageData={pageData}
        mushafMode={mushafMode}
        isDarkTheme={isDarkTheme}
        highlightedAyahNumber={highlightedAyahNumber}
        playingAyahNumber={playingAyahNumber}
        stoppingPoint={stoppingPoint}
        bookmarkedNumbers={bookmarkedNumbers}
        bookmarkedByAyah={bookmarkedByAyah}
        defaultBookmarkShape={defaultBookmarkShape}
        defaultBookmarkColor={defaultBookmarkColor}
        onOpenAyahMenu={onOpenAyahMenu}
        onPlayFromAyah={onPlayFromAyah}
        continuousMode={continuousMode}
        isFirstContinuous={isFirstContinuous}
        isLastContinuous={isLastContinuous}
      />
    );
  }
  const isDarMarifah = mushafMode === 'dar-marifah';
  const isKuwait = mushafMode === 'kuwait';
  const isBahrain = mushafMode === 'bahrain';
  const editionAccentHex = isKuwait
    ? isDarkTheme
      ? '#34d399'
      : '#0d5c43'
    : isBahrain
    ? isDarkTheme
      ? '#f87171'
      : '#8b1e2b'
    : undefined;
  const editionTintBg = !isDarkTheme
    ? isKuwait
      ? '#eef6f1'
      : isBahrain
      ? '#faeff1'
      : undefined
    : undefined;
  const editionPaperBg = !isDarkTheme
    ? isKuwait
      ? '#fcf9ee'
      : isBahrain
      ? '#fdf6eb'
      : isDarMarifah
      ? '#fcf7e8'
      : undefined
    : undefined;
  const activeRules = isDarMarifah ? DAR_MARIFAH_RULES : TAJWEED_RULES;

  const useOrnateMushafFrame = frameStyle === 'ornate';
  const isImageFrame =
    frameStyle === 'mosaic-border' ||
    frameStyle === 'navy-scroll' ||
    frameStyle === 'classic-vector';
  const hasRichFrame = useOrnateMushafFrame || isImageFrame;
  const effectiveAccentHex = editionAccentHex || frameHex;

  const outerFrameStyle: React.CSSProperties = hasRichFrame
    ? {
        backgroundColor: editionPaperBg || 'var(--bg-elevated)',
        color: isDarMarifah && !isDarkTheme ? '#1c1917' : 'var(--text-primary)',
        boxShadow: isDarkTheme
          ? '0 10px 28px rgba(0, 0, 0, 0.38)'
          : '0 8px 24px rgba(12, 42, 99, 0.08)',
      }
    : isDarMarifah
    ? frameStyle === 'none'
      ? {
          backgroundColor: isDarkTheme ? 'var(--bg-elevated)' : '#fcf7e8',
          color: isDarkTheme ? 'var(--text-primary)' : '#1c1917',
          border: '1px solid var(--border-hairline)',
        }
      : isOpeningPage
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
        backgroundColor: editionPaperBg || 'var(--bg-elevated)',
        border: '1px solid var(--border-hairline)',
      }
    : isOpeningPage
    ? {
        backgroundColor: editionPaperBg || 'var(--bg-elevated)',
        border: `3px solid ${effectiveAccentHex}`,
        boxShadow: `inset 0 0 0 6px var(--bg-elevated), inset 0 0 0 8px ${effectiveAccentHex}, inset 0 0 0 12px var(--bg-surface), inset 0 0 0 13.5px ${effectiveAccentHex}88`,
      }
    : {
        backgroundColor: editionPaperBg || 'var(--bg-elevated)',
        border: `2px solid ${effectiveAccentHex}`,
        boxShadow: `inset 0 0 0 4px var(--bg-elevated), inset 0 0 0 5.5px ${effectiveAccentHex}88`,
      };

  const radiusClass = hasRichFrame
    ? 'rounded-[2px]'
    : continuousMode
    ? `${isFirstContinuous ? 'rounded-t-xl' : 'rounded-t-none'} ${
        isLastContinuous ? 'rounded-b-xl' : 'rounded-b-none'
      }`
    : 'rounded-xl';

  const overlapClass =
    continuousMode && !isFirstContinuous
      ? hasRichFrame
        ? 'mt-0'
        : frameStyle === 'none'
        ? '-mt-px'
        : '-mt-[2px]'
      : '';

  const useMadinahLines =
    (mushafMode === 'classic' || mushafMode === 'kuwait' || mushafMode === 'bahrain') &&
    Array.isArray(pageData.madinahLines) &&
    pageData.madinahLines.length > 0;

  return (
    <article
      data-mushaf-page={pageData.page}
      aria-label={`صفحة ${pageData.page}`}
      className={`relative flex flex-col justify-between transition-colors ${
        hasRichFrame ? 'overflow-hidden' : ''
      } ${radiusClass} ${overlapClass} ${
        continuousMode
          ? hasRichFrame
            ? `${isFirstContinuous ? 'pt-10' : 'pt-5'} ${isLastContinuous ? 'pb-10' : 'pb-4'} px-9 md:px-12 min-h-0`
            : frameStyle === 'none' && !isDarMarifah
            ? `${isFirstContinuous ? 'pt-5' : 'pt-4'} ${isLastContinuous ? 'pb-5' : 'pb-3'} px-5 md:px-9 min-h-0`
            : `${isFirstContinuous ? 'pt-7' : 'pt-5'} ${isLastContinuous ? 'pb-7' : 'pb-4'} px-7 md:px-11 min-h-0`
          : hasRichFrame
          ? isOpeningPage
            ? 'min-h-[640px] px-10 py-11 md:px-14 md:py-12'
            : 'min-h-[640px] px-9 py-10 md:px-12 md:py-11'
          : (isOpeningPage && (frameStyle !== 'none' || isDarMarifah))
          ? 'min-h-[640px] px-9 py-9 md:px-16 md:py-12'
          : frameStyle === 'none' && !isDarMarifah
          ? 'min-h-[640px] px-5 py-5 md:px-9 md:py-7'
          : 'min-h-[640px] px-7 py-7 md:px-11 md:py-9'
      }`}
      style={outerFrameStyle}
    >
      {/* Geometric Islamic Page Border (matches Pinterest reference when frameStyle === 'ornate') */}
      {useOrnateMushafFrame && (
        <MushafOrnateFrame
          isDarkTheme={isDarkTheme}
          showTop={!continuousMode || isFirstContinuous}
          showBottom={!continuousMode || isLastContinuous}
        />
      )}

      {/* User-downloaded Islamic Image Border Variants */}
      {isImageFrame && (
        <ImageMushafFrame
          variant={frameStyle as ImageFrameVariant}
          isDarkTheme={isDarkTheme}
          showTop={!continuousMode || isFirstContinuous}
          showBottom={!continuousMode || isLastContinuous}
        />
      )}

      {/* Corner Ornaments for Classic Dar Al-Ma'rifah double border */}
      {!hasRichFrame && isDarMarifah && frameStyle === 'classic' && (
        <>
          {(!continuousMode || isFirstContinuous) && (
            <>
              <CornerOrnament
                color="#c59b27"
                positionClass="top-4 right-4"
                rotateDeg={90}
              />
              <CornerOrnament
                color="#c59b27"
                positionClass="top-4 left-4"
                rotateDeg={0}
              />
            </>
          )}
          {(!continuousMode || isLastContinuous) && (
            <>
              <CornerOrnament
                color="#c59b27"
                positionClass="bottom-4 right-4"
                rotateDeg={180}
              />
              <CornerOrnament
                color="#c59b27"
                positionClass="bottom-4 left-4"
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
              color: editionAccentHex || 'var(--text-primary)',
              border:
                frameStyle === 'none' && !editionAccentHex
                  ? '1px solid var(--border-hairline)'
                  : `1px solid ${effectiveAccentHex}55`,
              backgroundColor: editionTintBg || 'var(--bg-surface)',
            }}
          >
            {isKhatmPage
              ? `صفحة ${formatNum(605)}`
              : `الجزء ${formatNum(getJuzForPage(pageData.page))}`}
          </span>
        </header>
      )}

      {/* Mushaf Body: Standalone Page 605 (Khatm Dua), 15-Line Madinah Layout, or Tajweed Fallback */}
      {isKhatmPage ? (
        <div className="flex-1 flex flex-col justify-center">
          <KhatmQuranDuaSection
            fontSize={fontSize}
            frameStyle={frameStyle}
            frameHex={frameHex}
            isDarMarifah={isDarMarifah}
            isDarkTheme={isDarkTheme}
          />
        </div>
      ) : useMadinahLines && pageData.madinahLines ? (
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
                      frameHex={effectiveAccentHex}
                      editionAccentHex={editionAccentHex}
                      editionTintBg={editionTintBg}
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
                    const bookmarkEntry = bookmarkedByAyah?.get(word.ayahGlobalNumber);
                    const isBookmarked =
                      Boolean(bookmarkEntry) || bookmarkedNumbers.has(word.ayahGlobalNumber);
                    const isEndGlyph = word.charType === 'end';
                    const bookmarkHex = isBookmarked
                      ? getBookmarkColorHex(bookmarkEntry?.color || defaultBookmarkColor)
                      : undefined;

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
                          onOpenAyahMenu(ayah, e.clientX, e.clientY, isEndGlyph);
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
                              rect.bottom,
                              isEndGlyph
                            );
                          }
                        }}
                        className={`tv-focusable relative inline-block whitespace-nowrap cursor-pointer rounded transition-colors ${
                          isEndGlyph ? 'px-0.5' : 'px-[1px]'
                        }`}
                        style={{
                          backgroundColor:
                            isPlaying || isHighlighted
                              ? 'var(--accent-soft)'
                              : isEndGlyph && isBookmarked && bookmarkHex
                              ? `${bookmarkHex}22`
                              : isEndGlyph && isStoppingPoint
                              ? 'var(--accent-soft)'
                              : 'transparent',
                          color: isPlaying
                            ? 'var(--accent)'
                            : isEndGlyph && isBookmarked && bookmarkHex
                            ? bookmarkHex
                            : isEndGlyph && (isStoppingPoint || isHighlighted)
                            ? 'var(--accent)'
                            : isEndGlyph && editionAccentHex
                            ? editionAccentHex
                            : 'var(--text-primary)',
                        }}
                      >
                        {glyphText}
                        {isEndGlyph && isBookmarked && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 drop-shadow-sm"
                          >
                            <BookmarkMarkerIcon
                              shape={bookmarkEntry?.shape || defaultBookmarkShape}
                              hex={bookmarkHex}
                              size={13}
                            />
                          </span>
                        )}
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
            const bookmarkEntry = bookmarkedByAyah?.get(ayah.number);
            const isBookmarked = Boolean(bookmarkEntry) || bookmarkedNumbers.has(ayah.number);
            const bookmarkHex = isBookmarked
              ? getBookmarkColorHex(bookmarkEntry?.color || defaultBookmarkColor)
              : undefined;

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
                      frameHex={effectiveAccentHex}
                      isDarMarifah={isDarMarifah}
                      editionAccentHex={editionAccentHex}
                      editionTintBg={editionTintBg}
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
                      onOpenAyahMenu(ayah, e.clientX, e.clientY, true);
                    }}
                    title="خيارات الآية"
                    aria-label={`خيارات الآية ${ayah.numberInSurah}`}
                    className="tv-focusable relative inline-flex items-center cursor-pointer align-middle focus:outline-none"
                  >
                    <AyahRosetteFallback
                      label={formatNum(ayah.numberInSurah)}
                      color={
                        isBookmarked && bookmarkHex
                          ? bookmarkHex
                          : isStoppingPoint || isPlaying || isHighlighted
                          ? 'var(--accent)'
                          : editionAccentHex
                          ? editionAccentHex
                          : frameStyle !== 'none'
                          ? frameHex
                          : 'var(--text-secondary)'
                      }
                      highlight={isStoppingPoint || isBookmarked}
                      hasSajda={ayah.sajda}
                      isDarMarifah={isDarMarifah}
                    />
                    {isBookmarked && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-10 drop-shadow-sm"
                      >
                        <BookmarkMarkerIcon
                          shape={bookmarkEntry?.shape || defaultBookmarkShape}
                          hex={bookmarkHex}
                          size={13}
                        />
                      </span>
                    )}
                  </button>
                </span>{' '}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Bottom Centered Mushaf Page Number Footer */}
      <footer
        className="flex items-center justify-center pt-3 mt-4 text-xs"
        style={{
          borderTop:
            frameStyle === 'none'
              ? '1px solid var(--border-hairline)'
              : `1px solid ${frameHex}44`,
          color: 'var(--text-muted)',
        }}
      >
        <span
          className="font-quran tabular-nums text-base md:text-lg font-bold"
          style={{ color: 'var(--text-primary)' }}
        >
          {formatNum(pageData.page)}
        </span>
      </footer>
    </article>
  );
};

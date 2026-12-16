import React, { useMemo } from 'react';
import type {
  AyahItem,
  BookmarkColorId,
  BookmarkItem,
  BookmarkShapeId,
  MushafMode,
  MushafPageData,
  StoppingPoint,
} from '../types/quran';
import { getBookmarkColorHex, splitBismillah } from '../data/quranConfig';
import { useNumeralFormat } from '../context/NumeralContext';
import {
  DAR_MARIFAH_RULES,
  normalizeUthmaniGlyphs,
  parseTajweedText,
  TAJWEED_RULES,
  type TajweedSegment,
} from '../data/tajweedParser';
import { BookmarkMarkerIcon } from './BookmarkMarkerIcon';

interface OpeningMushafPageProps {
  pageData: MushafPageData;
  mushafMode: MushafMode;
  isDarkTheme: boolean;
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
  continuousMode?: boolean;
  isFirstContinuous?: boolean;
  isLastContinuous?: boolean;
}

interface LineSlice {
  ayahNumberInSurah: number;
  start: number;
  end: number;
  includeRosette: boolean;
}

const PAGE_ONE_LINES: LineSlice[][] = [
  [{ ayahNumberInSurah: 1, start: 0, end: Infinity, includeRosette: true }],
  [{ ayahNumberInSurah: 2, start: 0, end: Infinity, includeRosette: true }],
  [
    { ayahNumberInSurah: 3, start: 0, end: Infinity, includeRosette: true },
    { ayahNumberInSurah: 4, start: 0, end: Infinity, includeRosette: true },
  ],
  [
    { ayahNumberInSurah: 5, start: 0, end: Infinity, includeRosette: true },
    { ayahNumberInSurah: 6, start: 0, end: 1, includeRosette: false },
  ],
  [
    { ayahNumberInSurah: 6, start: 1, end: Infinity, includeRosette: true },
    { ayahNumberInSurah: 7, start: 0, end: 3, includeRosette: false },
  ],
  [{ ayahNumberInSurah: 7, start: 3, end: 7, includeRosette: false }],
  [{ ayahNumberInSurah: 7, start: 7, end: Infinity, includeRosette: true }],
];

const PAGE_TWO_LINES: LineSlice[][] = [
  [
    { ayahNumberInSurah: 1, start: 0, end: Infinity, includeRosette: true },
    { ayahNumberInSurah: 2, start: 0, end: 6, includeRosette: false },
  ],
  [
    { ayahNumberInSurah: 2, start: 6, end: Infinity, includeRosette: true },
    { ayahNumberInSurah: 3, start: 0, end: 5, includeRosette: false },
  ],
  [
    { ayahNumberInSurah: 3, start: 5, end: Infinity, includeRosette: true },
    { ayahNumberInSurah: 4, start: 0, end: 4, includeRosette: false },
  ],
  [{ ayahNumberInSurah: 4, start: 4, end: Infinity, includeRosette: true }],
  [{ ayahNumberInSurah: 5, start: 0, end: 6, includeRosette: false }],
  [{ ayahNumberInSurah: 5, start: 6, end: Infinity, includeRosette: true }],
];

const WAQF_ONLY_RE = /^[\u06D6-\u06DC\u06DF-\u06ED\u06E9]+$/;

function tokenizeSegmentsIntoWords(segments: TajweedSegment[]): TajweedSegment[][] {
  const words: TajweedSegment[][] = [];
  let currentWord: TajweedSegment[] = [];

  for (const seg of segments) {
    if (!seg.text) continue;
    const parts = seg.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        if (currentWord.length > 0) {
          words.push(currentWord);
          currentWord = [];
        }
        continue;
      }
      if (currentWord.length === 0 && words.length > 0 && WAQF_ONLY_RE.test(part)) {
        words[words.length - 1].push({ text: ` ${part}`, rule: seg.rule });
      } else {
        currentWord.push({ text: part, rule: seg.rule });
      }
    }
  }

  if (currentWord.length > 0) {
    words.push(currentWord);
  }
  return words;
}

function stripTajweedBismillahPrefix(segments: TajweedSegment[]): TajweedSegment[] {
  const fullPlain = segments.map((s) => s.text).join('');
  const trimmedStart = fullPlain.trimStart();
  if (!trimmedStart.startsWith('بِسْمِ')) {
    return segments;
  }

  const match = fullPlain.match(/^\s*بِسْمِ\s+\S+\s+\S+\s+\S+\s*/);
  if (!match) return segments;
  let remainingToStrip = match[0].length;

  const out: TajweedSegment[] = [];
  for (const seg of segments) {
    if (remainingToStrip <= 0) {
      out.push(seg);
      continue;
    }
    if (seg.text.length <= remainingToStrip) {
      remainingToStrip -= seg.text.length;
    } else {
      out.push({ text: seg.text.slice(remainingToStrip), rule: seg.rule });
      remainingToStrip = 0;
    }
  }
  return out;
}

const OpeningAyahRosette: React.FC<{
  label: string;
  highlight: boolean;
  isDarMarifah: boolean;
  isDarkTheme: boolean;
}> = ({ label, highlight, isDarMarifah, isDarkTheme }) => {
  const charCount = label.length;
  const digitFontSize =
    charCount >= 4
      ? '0.31em'
      : charCount === 3
      ? '0.37em'
      : charCount === 2
      ? '0.45em'
      : '0.53em';

  return (
    <span
      className="relative inline-flex items-center justify-center align-middle mx-[0.22em] select-none"
      style={{
        width: '1.36em',
        height: '1.36em',
        fontSize: '0.72em',
        verticalAlign: 'middle',
        color: isDarMarifah
          ? '#ffffff'
          : highlight
          ? '#10244d'
          : isDarkTheme
          ? '#f8f0dc'
          : '#1c1917',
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
            {/* Scalloped floral octagon inspired by the illuminated opening-page rosettes */}
            <polygon
              points="20,2 25.2,6.5 32.5,7.5 33.5,14.8 38,20 33.5,25.2 32.5,32.5 25.2,33.5 20,38 14.8,33.5 7.5,32.5 6.5,25.2 2,20 6.5,14.8 7.5,7.5 14.8,6.5"
              fill={highlight ? '#c89b3c' : '#6f9f7b'}
              stroke="#10244d"
              strokeWidth="1.15"
            />
            <circle
              cx="20"
              cy="20"
              r="12"
              fill={highlight ? '#fef3c7' : isDarkTheme ? '#182740' : '#f7edd2'}
              stroke="#c89b3c"
              strokeWidth="1.35"
            />
          </>
        )}
      </svg>
      <span
        className="relative z-10 font-ui font-bold leading-none tabular-nums tracking-tight whitespace-nowrap pt-[0.04em]"
        style={{ fontSize: digitFontSize }}
      >
        {label}
      </span>
    </span>
  );
};

const BraidedDivider: React.FC<{
  navy: string;
  gold: string;
  cream: string;
  turquoise: string;
}> = ({ navy, gold, cream, turquoise }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 498 14"
    className="w-full h-auto block select-none"
  >
    <rect x="0" y="0" width="498" height="14" fill={navy} />
    <line x1="0" y1="1.2" x2="498" y2="1.2" stroke={gold} strokeWidth="1.2" />
    <line x1="0" y1="3" x2="498" y2="3" stroke={turquoise} strokeWidth="0.8" />
    <line x1="0" y1="11" x2="498" y2="11" stroke={turquoise} strokeWidth="0.8" />
    <line x1="0" y1="12.8" x2="498" y2="12.8" stroke={gold} strokeWidth="1.2" />
    {Array.from({ length: 34 }).map((_, idx) => {
      const x = idx * 14.65;
      return (
        <g key={idx} transform={`translate(${x}, 7)`}>
          <path
            d="M0,-2.6 C3.5,-2.6 5.5,2.6 9,2.6 C11.5,2.6 13,0 14.65,0"
            fill="none"
            stroke={gold}
            strokeWidth="1.35"
          />
          <path
            d="M0,2.6 C3.5,2.6 5.5,-2.6 9,-2.6 C11.5,-2.6 13,0 14.65,0"
            fill="none"
            stroke={cream}
            strokeWidth="0.95"
            strokeOpacity="0.88"
          />
        </g>
      );
    })}
  </svg>
);

const OctagonInfoMedallion: React.FC<{
  label: string;
  value: string;
  navy: string;
  gold: string;
  cream: string;
  turquoise: string;
}> = ({ label, value, navy, gold, cream, turquoise }) => (
  <div className="relative w-[18.5%] aspect-square shrink-0 flex items-center justify-center select-none">
    <svg
      aria-hidden="true"
      viewBox="0 0 92 92"
      className="absolute inset-0 w-full h-full pointer-events-none"
    >
      <polygon
        points="46,3 60,12 78,14 80,32 89,46 80,60 78,78 60,80 46,89 32,80 14,78 12,60 3,46 12,32 14,14 32,12"
        fill={gold}
        stroke={navy}
        strokeWidth="1.6"
      />
      <polygon
        points="46,8 58,15.5 73,17.5 75,33.5 83,46 75,58.5 73,74.5 58,76.5 46,84 34,76.5 19,74.5 17,58.5 9,46 17,33.5 19,17.5 34,15.5"
        fill={turquoise}
        stroke={navy}
        strokeWidth="1"
      />
      <circle cx="46" cy="46" r="29" fill={cream} stroke={gold} strokeWidth="2.2" />
      <circle cx="46" cy="46" r="25.5" fill="none" stroke={navy} strokeWidth="0.85" />
    </svg>
    <div
      className="relative z-10 flex flex-col items-center justify-center text-center leading-tight px-1"
      style={{ color: '#1b1713' }}
    >
      <span className="font-ui font-bold text-[9px] sm:text-[10.5px] md:text-[11.5px] leading-none">
        {label}
      </span>
      <span className="font-quran font-bold tabular-nums text-[12px] sm:text-[14px] md:text-[15.5px] leading-tight mt-0.5">
        {value}
      </span>
    </div>
  </div>
);

export const OpeningMushafPage: React.FC<OpeningMushafPageProps> = ({
  pageData,
  mushafMode,
  isDarkTheme,
  highlightedAyahNumber,
  playingAyahNumber,
  stoppingPoint,
  bookmarkedNumbers,
  bookmarkedByAyah,
  defaultBookmarkShape = 'ribbon',
  defaultBookmarkColor = 'red',
  onOpenAyahMenu,
  onPlayFromAyah,
  continuousMode = false,
  isFirstContinuous = true,
  isLastContinuous = true,
}) => {
  const { formatNum } = useNumeralFormat();
  const isPageOne = pageData.page === 1;
  const firstAyah = pageData.ayahs[0];
  const surah = firstAyah.surah;
  const isDarMarifah = mushafMode === 'dar-marifah';
  const isKuwait = mushafMode === 'kuwait';
  const isBahrain = mushafMode === 'bahrain';
  const activeRules = isDarMarifah ? DAR_MARIFAH_RULES : TAJWEED_RULES;

  // Color tokens faithful to the illuminated Mushaf photography & regional Mushaf editions
  const paperBg = isDarkTheme
    ? 'var(--bg-elevated)'
    : isKuwait
    ? '#faf6e8'
    : isBahrain
    ? '#fbf3e8'
    : '#f6f0e1';
  const navy = isKuwait
    ? isDarkTheme
      ? '#092e22'
      : '#0c4a35'
    : isBahrain
    ? isDarkTheme
      ? '#380b13'
      : '#681523'
    : isDarkTheme
    ? '#0e2047'
    : '#11254f';
  const navyDeep = isKuwait
    ? isDarkTheme
      ? '#062018'
      : '#083324'
    : isBahrain
    ? isDarkTheme
      ? '#26070c'
      : '#490e18'
    : isDarkTheme
    ? '#091532'
    : '#0b1938';
  const gold = '#c89a42';
  const goldLight = '#ecd08c';
  const goldDeep = '#9c7124';
  const cream = '#f6ebd0';
  const turquoise = isKuwait ? '#5bc09e' : isBahrain ? '#d98a5f' : '#6fb6d6';
  const circleBg = isDarkTheme ? '#131d2e' : '#faf4e3';
  const circleInk = isDarkTheme ? '#f5efe0' : '#1c1814';

  // Seamless repeating vertical pillar SVG background (exact 51-unit width matching 8.5% pillar)
  const leftPillarBgUrl = useMemo(() => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 51 96">
      <rect width="51" height="96" fill="${navy}"/>
      <rect x="0" y="0" width="2.2" height="96" fill="${gold}"/>
      <rect x="2.2" y="0" width="1.6" height="96" fill="${cream}"/>
      <rect x="3.8" y="0" width="1.4" height="96" fill="${navyDeep}"/>
      <rect x="45.8" y="0" width="1.4" height="96" fill="${navyDeep}"/>
      <rect x="47.2" y="0" width="1.6" height="96" fill="${turquoise}"/>
      <rect x="48.8" y="0" width="2.2" height="96" fill="${gold}"/>
      <path d="M25.5,0 C13,12 13,36 25.5,48 C38,60 38,84 25.5,96" fill="none" stroke="${gold}" stroke-width="1.2" stroke-opacity="0.75"/>
      <path d="M25.5,0 C38,12 38,36 25.5,48 C13,60 13,84 25.5,96" fill="none" stroke="${goldLight}" stroke-width="0.9" stroke-opacity="0.55"/>
      <g transform="translate(25.5,24)">
        <path d="M0,-19 C11,-11 15,-4 15,0 C15,6 10,13 0,19 C-10,13 -15,6 -15,0 C-15,-4 -11,-11 0,-19 Z" fill="${gold}" stroke="${navyDeep}" stroke-width="1.1"/>
        <path d="M0,-14 C7,-8 10,-2.5 10,0 C10,4.5 6.5,9.5 0,14 C-6.5,9.5 -10,4.5 -10,0 C-10,-2.5 -7,-8 0,-14 Z" fill="${cream}"/>
        <path d="M0,-8 C3.5,-4 4.5,-1 4.5,1 C4.5,4 2,6.5 0,8 C-2,6.5 -4.5,4 -4.5,1 C-4.5,-1 -3.5,-4 0,-8 Z" fill="${goldDeep}"/>
        <circle cx="0" cy="-11" r="1.4" fill="${turquoise}"/>
      </g>
      <g transform="translate(25.5,72)">
        <path d="M0,-14 C4,-8 4,-3 0,0 C-4,-3 -4,-8 0,-14 Z M14,0 C8,4 3,4 0,0 C3,-4 8,-4 14,0 Z M0,14 C-4,8 -4,3 0,0 C4,3 4,8 0,14 Z M-14,0 C-8,-4 -3,-4 0,0 C-3,4 -8,4 -14,0 Z" fill="${turquoise}" stroke="${navyDeep}" stroke-width="0.9"/>
        <path d="M8,-8 C5,-2 3,-1 0,0 C1,-3 2,-5 8,-8 Z M8,8 C2,5 1,3 0,0 C3,1 5,2 8,8 Z M-8,8 C-5,2 -3,1 0,0 C-1,3 -2,5 -8,8 Z M-8,-8 C-2,-5 -1,-3 0,0 C-3,-1 -5,-2 -8,-8 Z" fill="${gold}"/>
        <circle cx="0" cy="0" r="3.4" fill="${cream}" stroke="${goldDeep}" stroke-width="1"/>
      </g>
    </svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }, [navy, navyDeep, gold, goldLight, goldDeep, cream, turquoise]);

  const preparedAyahs = useMemo(() => {
    const map = new Map<number, { ayah: AyahItem; words: TajweedSegment[][] }>();
    for (const ayah of pageData.ayahs) {
      const useTajweed =
        (mushafMode === 'tajweed' || mushafMode === 'dar-marifah') &&
        Boolean(ayah.tajweedText);

      let segments: TajweedSegment[];
      if (useTajweed) {
        segments = parseTajweedText(ayah.tajweedText || '');
        if (ayah.surah.number !== 1 && ayah.surah.number !== 9 && ayah.numberInSurah === 1) {
          segments = stripTajweedBismillahPrefix(segments);
        }
      } else {
        const { cleanText } = splitBismillah(
          ayah.text,
          ayah.surah.number,
          ayah.numberInSurah
        );
        segments = [{ text: normalizeUthmaniGlyphs(cleanText), rule: null }];
      }

      map.set(ayah.numberInSurah, {
        ayah,
        words: tokenizeSegmentsIntoWords(segments),
      });
    }
    return map;
  }, [pageData.ayahs, mushafMode]);

  // Fixed, large, crystal-clear calligraphic font size filling the full circular medallion
  const fixedCircleFontExpr = isPageOne ? '6.45cqw' : '5.50cqw';
  const surahTitle = isPageOne ? 'سُورَةُ الفَاتِحَةِ' : 'سُورَةُ البَقَرَةِ';

  const radiusClass = continuousMode
    ? `${isFirstContinuous ? 'rounded-t-xl' : 'rounded-t-none'} ${
        isLastContinuous ? 'rounded-b-xl' : 'rounded-b-none'
      }`
    : 'rounded-xl';

  return (
    <article
      data-mushaf-page={pageData.page}
      aria-label={`صفحة ${pageData.page}`}
      className={`relative flex flex-col justify-between transition-colors ${radiusClass} ${
        continuousMode
          ? `${isFirstContinuous ? 'pt-6' : 'pt-4'} ${isLastContinuous ? 'pb-6' : 'pb-4'} px-3 sm:px-6 md:px-8`
          : 'px-3 py-5 sm:px-6 sm:py-7 md:px-8 md:py-8'
      }`}
      style={{
        backgroundColor: paperBg,
        color: isDarkTheme ? 'var(--text-primary)' : '#1c1917',
        border: '1px solid var(--border-hairline)',
        boxShadow: isDarkTheme
          ? '0 10px 30px rgba(0, 0, 0, 0.42)'
          : '0 10px 30px rgba(24, 34, 62, 0.08)',
      }}
    >
      {/* Illuminated Carpet-Page Architectural Frame */}
      <div className="flex-1 flex flex-col justify-center w-full max-w-[740px] mx-auto select-none md:select-text">
        {/* 1. Stepped Arched Crown (Taj) with Vertical Finials (Tigh) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 176"
          className="w-full h-auto block select-none"
        >
          <defs>
            <linearGradient id={`dome-gold-${pageData.page}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={goldLight} />
              <stop offset="55%" stopColor={gold} />
              <stop offset="100%" stopColor={goldDeep} />
            </linearGradient>
          </defs>

          {/* Left Arched Shoulder Pillar (x = 0..51) */}
          <path
            d="M0,176 L0,60 C0,32 22,18 51,8 L51,176 Z"
            fill={navy}
            stroke={gold}
            strokeWidth="2.2"
          />
          <path
            d="M3.2,176 L3.2,61 C3.2,35 23,21 48.2,11.5 L48.2,176"
            fill="none"
            stroke={cream}
            strokeWidth="1.2"
          />
          <path
            d="M46.5,176 L46.5,14"
            fill="none"
            stroke={turquoise}
            strokeWidth="1.1"
          />
          {/* Left Pillar Shoulder Ornaments */}
          <g transform="translate(25.5, 62)">
            <path
              d="M0,-19 C10,-11 13,-4 13,1 C13,7 8,14 0,18 C-8,14 -13,7 -13,1 C-13,-4 -10,-11 0,-19 Z"
              fill={gold}
              stroke={navyDeep}
              strokeWidth="1"
            />
            <path
              d="M0,-13 C6,-7 8,-2 8,1 C8,5 5,9 0,12 C-5,9 -8,5 -8,1 C-8,-2 -6,-7 0,-13 Z"
              fill={cream}
            />
            <circle cx="0" cy="1" r="2.6" fill={turquoise} />
          </g>
          <g transform="translate(25.5, 118)">
            <path
              d="M0,-13 C4,-7 4,-3 0,0 C-4,-3 -4,-7 0,-13 Z M13,0 C7,4 3,4 0,0 C3,-4 7,-4 13,0 Z M0,13 C-4,7 -4,3 0,0 C4,3 4,7 0,13 Z M-13,0 C-7,-4 -3,-4 0,0 C-3,4 -7,4 -13,0 Z"
              fill={turquoise}
              stroke={navyDeep}
              strokeWidth="0.8"
            />
            <circle cx="0" cy="0" r="3" fill={goldLight} />
          </g>
          <g transform="translate(25.5, 154)">
            <path
              d="M0,-13 C9,-7 12,-2 12,2 C12,7 7,12 0,15 C-7,12 -12,7 -12,2 C-12,-2 -9,-7 0,-13 Z"
              fill={gold}
              stroke={navyDeep}
              strokeWidth="0.9"
            />
            <circle cx="0" cy="2" r="3.4" fill={cream} />
          </g>

          {/* Right Arched Shoulder Pillar (x = 549..600) */}
          <path
            d="M600,176 L600,60 C600,32 578,18 549,8 L549,176 Z"
            fill={navy}
            stroke={gold}
            strokeWidth="2.2"
          />
          <path
            d="M596.8,176 L596.8,61 C596.8,35 577,21 551.8,11.5 L551.8,176"
            fill="none"
            stroke={cream}
            strokeWidth="1.2"
          />
          <path
            d="M553.5,176 L553.5,14"
            fill="none"
            stroke={turquoise}
            strokeWidth="1.1"
          />
          {/* Right Pillar Shoulder Ornaments */}
          <g transform="translate(574.5, 62)">
            <path
              d="M0,-19 C10,-11 13,-4 13,1 C13,7 8,14 0,18 C-8,14 -13,7 -13,1 C-13,-4 -10,-11 0,-19 Z"
              fill={gold}
              stroke={navyDeep}
              strokeWidth="1"
            />
            <path
              d="M0,-13 C6,-7 8,-2 8,1 C8,5 5,9 0,12 C-5,9 -8,5 -8,1 C-8,-2 -6,-7 0,-13 Z"
              fill={cream}
            />
            <circle cx="0" cy="1" r="2.6" fill={turquoise} />
          </g>
          <g transform="translate(574.5, 118)">
            <path
              d="M0,-13 C4,-7 4,-3 0,0 C-4,-3 -4,-7 0,-13 Z M13,0 C7,4 3,4 0,0 C3,-4 7,-4 13,0 Z M0,13 C-4,7 -4,3 0,0 C4,3 4,7 0,13 Z M-13,0 C-7,-4 -3,-4 0,0 C-3,4 -7,4 -13,0 Z"
              fill={turquoise}
              stroke={navyDeep}
              strokeWidth="0.8"
            />
            <circle cx="0" cy="0" r="3" fill={goldLight} />
          </g>
          <g transform="translate(574.5, 154)">
            <path
              d="M0,-13 C9,-7 12,-2 12,2 C12,7 7,12 0,15 C-7,12 -12,7 -12,2 C-12,-2 -9,-7 0,-13 Z"
              fill={gold}
              stroke={navyDeep}
              strokeWidth="0.9"
            />
            <circle cx="0" cy="2" r="3.4" fill={cream} />
          </g>

          {/* Vertical Finial Spears (Tigh) Radiating from Crown */}
          {[
            { x: 84, baseY: 132, topY: 36 },
            { x: 120, baseY: 122, topY: 46 },
            { x: 158, baseY: 108, topY: 30 },
            { x: 196, baseY: 94, topY: 44 },
            { x: 234, baseY: 78, topY: 28 },
            { x: 366, baseY: 78, topY: 28 },
            { x: 404, baseY: 94, topY: 44 },
            { x: 442, baseY: 108, topY: 30 },
            { x: 480, baseY: 122, topY: 46 },
            { x: 516, baseY: 132, topY: 36 },
          ].map((finial, i) => (
            <g key={i}>
              <line
                x1={finial.x}
                y1={finial.baseY}
                x2={finial.x}
                y2={finial.topY}
                stroke={navy}
                strokeWidth="1.3"
              />
              <line
                x1={finial.x}
                y1={finial.baseY}
                x2={finial.x}
                y2={finial.topY + 12}
                stroke={gold}
                strokeWidth="0.7"
              />
              {/* 3-leaf botanical base */}
              <path
                d={`M${finial.x},${finial.baseY - 12} C${finial.x - 4},${finial.baseY - 4} ${finial.x - 3},${finial.baseY} ${finial.x},${finial.baseY} C${finial.x + 3},${finial.baseY} ${finial.x + 4},${finial.baseY - 4} ${finial.x},${finial.baseY - 12} Z`}
                fill={turquoise}
                stroke={navy}
                strokeWidth="0.6"
              />
              <path
                d={`M${finial.x},${finial.baseY - 2} C${finial.x - 10},${finial.baseY - 7} ${finial.x - 11},${finial.baseY - 12} ${finial.x - 5},${finial.baseY - 10}`}
                fill="none"
                stroke={navy}
                strokeWidth="1"
              />
              <path
                d={`M${finial.x},${finial.baseY - 2} C${finial.x + 10},${finial.baseY - 7} ${finial.x + 11},${finial.baseY - 12} ${finial.x + 5},${finial.baseY - 10}`}
                fill="none"
                stroke={navy}
                strokeWidth="1"
              />
              <circle cx={finial.x} cy={finial.topY + 8} r="1.4" fill={gold} />
            </g>
          ))}

          {/* Central Trefoil Crown Crest (x = 300, y = 4..58) */}
          <g transform="translate(300, 32)">
            <path
              d="M0,-28 C7,-18 12,-14 10,-6 C19,-8 26,-1 22,7 C17,15 8,16 0,24 C-8,16 -17,15 -22,7 C-26,-1 -19,-8 -10,-6 C-12,-14 -7,-18 0,-28 Z"
              fill={navy}
              stroke={gold}
              strokeWidth="1.8"
            />
            <path
              d="M0,-20 C4,-12 6,-7 5,-2 C12,-4 16,1 13,6 C9,11 4,12 0,17 C-4,12 -9,11 -13,6 C-16,1 -12,-4 -5,-2 C-6,-7 -4,-12 0,-20 Z"
              fill={turquoise}
              fillOpacity="0.45"
              stroke={goldLight}
              strokeWidth="0.8"
            />
            <circle cx="0" cy="1" r="4.5" fill={goldLight} stroke={navy} strokeWidth="0.9" />
          </g>

          {/* Stepped Scalloped Dome (Sarlawh) between Pillars */}
          <path
            d="M51,164 L51,134 C72,134 84,122 102,122 C120,122 134,106 154,106 C174,106 188,88 210,88 C230,88 244,68 268,64 C282,61 291,54 300,52 C309,54 318,61 332,64 C356,68 370,88 390,88 C412,88 426,106 446,106 C466,106 480,122 498,122 C516,122 528,134 549,134 L549,164 Z"
            fill={navy}
            stroke={gold}
            strokeWidth="2.4"
          />
          <path
            d="M56,161 L56,138 C76,138 88,126 105,126 C123,126 137,111 156,111 C176,111 190,93 212,93 C232,93 246,74 269,70 C282,67 291,61 300,59 C309,61 318,67 331,70 C354,74 368,93 388,93 C410,93 424,111 444,111 C463,111 477,126 495,126 C512,126 524,138 544,138 L544,161 Z"
            fill="none"
            stroke={goldLight}
            strokeWidth="0.9"
            strokeOpacity="0.85"
          />

          {/* Dome Inner Golden Medallion & Symmetrical Floral Lobes */}
          <path
            d="M72,158 C86,136 116,126 152,132 C180,136 206,148 228,158 Z"
            fill={`url(#dome-gold-${pageData.page})`}
            fillOpacity="0.85"
            stroke={cream}
            strokeWidth="0.9"
          />
          <path
            d="M528,158 C514,136 484,126 448,132 C420,136 394,148 372,158 Z"
            fill={`url(#dome-gold-${pageData.page})`}
            fillOpacity="0.85"
            stroke={cream}
            strokeWidth="0.9"
          />
          {/* Turquoise Leaf Insets inside Wing Lobes */}
          <path
            d="M128,148 C142,137 160,137 174,148 C160,155 142,155 128,148 Z"
            fill={turquoise}
            fillOpacity="0.85"
            stroke={navyDeep}
            strokeWidth="0.8"
          />
          <path
            d="M472,148 C458,137 440,137 426,148 C440,155 458,155 472,148 Z"
            fill={turquoise}
            fillOpacity="0.85"
            stroke={navyDeep}
            strokeWidth="0.8"
          />
          {/* Central Dome Lotus Cartouche */}
          <g transform="translate(300, 116)">
            <path
              d="M0,-36 C16,-24 24,-10 24,4 C24,20 14,32 0,40 C-14,32 -24,20 -24,4 C-24,-10 -16,-24 0,-36 Z"
              fill={gold}
              stroke={cream}
              strokeWidth="1.2"
            />
            <path
              d="M0,-28 C11,-18 16,-7 16,4 C16,15 9,24 0,30 C-9,24 -16,15 -16,4 C-16,-7 -11,-18 0,-28 Z"
              fill={cream}
            />
            <path
              d="M0,-18 C6,-10 8,-2 8,4 C8,11 4,16 0,20 C-4,16 -8,11 -8,4 C-8,-2 -6,-10 0,-18 Z"
              fill={goldDeep}
            />
            <circle cx="0" cy="-21" r="2.2" fill={turquoise} />
            <circle cx="0" cy="4" r="2.8" fill={turquoise} stroke={cream} strokeWidth="0.8" />
          </g>

          {/* Fine Gold Arabesque Vine Filigree Across Crown */}
          <path
            d="M210,138 C232,118 256,108 274,116 M390,138 C368,118 344,108 326,116"
            fill="none"
            stroke={goldLight}
            strokeWidth="1.1"
            strokeOpacity="0.75"
          />

          {/* Bottom Braided Ribbon Joining Crown to Surah Banner (x = 51..549) */}
          <g transform="translate(51, 162)">
            <rect x="0" y="0" width="498" height="14" fill={navy} />
            <line x1="0" y1="1.2" x2="498" y2="1.2" stroke={gold} strokeWidth="1.2" />
            <line x1="0" y1="3" x2="498" y2="3" stroke={turquoise} strokeWidth="0.8" />
            <line x1="0" y1="11" x2="498" y2="11" stroke={turquoise} strokeWidth="0.8" />
            <line x1="0" y1="12.8" x2="498" y2="12.8" stroke={gold} strokeWidth="1.2" />
            {Array.from({ length: 34 }).map((_, idx) => {
              const x = idx * 14.65;
              return (
                <g key={idx} transform={`translate(${x}, 7)`}>
                  <path
                    d="M0,-2.6 C3.5,-2.6 5.5,2.6 9,2.6 C11.5,2.6 13,0 14.65,0"
                    fill="none"
                    stroke={gold}
                    strokeWidth="1.35"
                  />
                  <path
                    d="M0,2.6 C3.5,2.6 5.5,-2.6 9,-2.6 C11.5,-2.6 13,0 14.65,0"
                    fill="none"
                    stroke={cream}
                    strokeWidth="0.95"
                    strokeOpacity="0.88"
                  />
                </g>
              );
            })}
          </g>
        </svg>

        {/* 2. Middle Body: Left Pillar | Center Illuminated Field | Right Pillar */}
        <div className="flex w-full items-stretch">
          {/* Left Illuminated Pillar (8.5%) */}
          <div
            aria-hidden="true"
            className="w-[8.5%] shrink-0"
            style={{
              backgroundImage: leftPillarBgUrl,
              backgroundSize: '100% auto',
              backgroundRepeat: 'repeat-y',
            }}
          />

          {/* Center Illuminated Column (83%) */}
          <div className="w-[83%] flex flex-col">
            {/* 2A. Surah Metadata Banner Band */}
            <div
              dir="rtl"
              className="relative w-full overflow-hidden py-2 sm:py-3 px-2.5 sm:px-5"
              style={{ backgroundColor: navy }}
            >
              {/* Subtle Gold Vine Scrolls Behind Medallions */}
              <svg
                aria-hidden="true"
                viewBox="0 0 498 92"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
              >
                <path
                  d="M0,46 C40,12 90,80 140,46 C190,12 240,80 290,46 C340,12 390,80 440,46 C468,28 485,36 498,46"
                  fill="none"
                  stroke={gold}
                  strokeWidth="1.2"
                />
                <path
                  d="M0,22 C55,58 110,12 165,46 C220,80 275,12 330,46 C385,80 440,20 498,46"
                  fill="none"
                  stroke={turquoise}
                  strokeWidth="0.8"
                  strokeOpacity="0.65"
                />
              </svg>

              <div className="relative z-10 flex items-center justify-between gap-1.5 sm:gap-3">
                {/* Right Medallion: ترتيبها */}
                <OctagonInfoMedallion
                  label="ترتيبها"
                  value={formatNum(surah.number)}
                  navy={navy}
                  gold={gold}
                  cream={cream}
                  turquoise={turquoise}
                />

                {/* Center Scalloped Gold Surah Cartouche */}
                <div className="relative flex-1 max-w-[58%] min-h-[42px] sm:min-h-[54px] flex items-center justify-center">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 280 68"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <defs>
                      <linearGradient id={`cartouche-${pageData.page}`} x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#f3dfa9" />
                        <stop offset="50%" stopColor="#e5c171" />
                        <stop offset="100%" stopColor="#d7ac53" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M14,34 C14,22 22,12 30,8 L250,8 C258,12 266,22 266,34 C266,46 258,56 250,60 L30,60 C22,56 14,46 14,34 Z"
                      fill={`url(#cartouche-${pageData.page})`}
                      stroke={navyDeep}
                      strokeWidth="2.4"
                    />
                    <path
                      d="M19,34 C19,24 25,15 32,12 L248,12 C255,15 261,24 261,34 C261,44 255,53 248,56 L32,56 C25,53 19,44 19,34 Z"
                      fill="none"
                      stroke={goldDeep}
                      strokeWidth="1.2"
                    />
                    {/* Side lobe caps */}
                    <path d="M5,34 L15,24 L15,44 Z" fill={turquoise} stroke={gold} strokeWidth="1" />
                    <path d="M275,34 L265,24 L265,44 Z" fill={turquoise} stroke={gold} strokeWidth="1" />
                  </svg>
                  <h1
                    className="relative z-10 font-quran font-bold text-center leading-tight px-4 select-none"
                    style={{
                      fontSize: 'clamp(16px, 3.8vw, 28px)',
                      color: '#1b1611',
                    }}
                  >
                    {surahTitle}
                  </h1>
                </div>

                {/* Left Medallion: آياتها */}
                <OctagonInfoMedallion
                  label="آياتها"
                  value={formatNum(surah.numberOfAyahs)}
                  navy={navy}
                  gold={gold}
                  cream={cream}
                  turquoise={turquoise}
                />
              </div>
            </div>

            <BraidedDivider navy={navy} gold={gold} cream={cream} turquoise={turquoise} />

            {/* 2B. Navy Floral-Spandrel Square + Circular Verse Medallion */}
            <div
              className="relative w-full p-[2.4%]"
              style={{ backgroundColor: navy }}
            >
              {/* Four Golden Floral Corner Spandrels & Gold Arabesque Lattice */}
              <svg
                aria-hidden="true"
                viewBox="0 0 498 498"
                className="pointer-events-none absolute inset-0 w-full h-full"
              >
                <defs>
                  <linearGradient id={`spandrel-${pageData.page}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={goldLight} />
                    <stop offset="55%" stopColor={gold} />
                    <stop offset="100%" stopColor={goldDeep} />
                  </linearGradient>
                </defs>

                {/* Subtle Circular Vine Ring Tracery */}
                <circle
                  cx="249"
                  cy="249"
                  r="238"
                  fill="none"
                  stroke={gold}
                  strokeWidth="1"
                  strokeOpacity="0.45"
                  strokeDasharray="4 5"
                />

                {/* 4 Symmetrical Corner Floral Spandrels */}
                {[
                  'translate(0,0)',
                  'translate(498,0) scale(-1,1)',
                  'translate(0,498) scale(1,-1)',
                  'translate(498,498) scale(-1,-1)',
                ].map((tf, idx) => (
                  <g key={idx} transform={tf}>
                    <path
                      d="M8,8 L128,8 C100,26 70,52 54,82 C36,112 20,120 8,128 Z"
                      fill="none"
                      stroke={gold}
                      strokeWidth="1.2"
                      strokeOpacity="0.6"
                    />
                    <path
                      d="M18,18 C46,16 70,28 84,50 C70,62 62,70 50,84 C28,70 16,46 18,18 Z"
                      fill={`url(#spandrel-${pageData.page})`}
                      stroke={cream}
                      strokeWidth="1"
                    />
                    <path
                      d="M25,25 C44,25 60,34 72,48 C62,56 56,62 48,72 C34,60 25,44 25,25 Z"
                      fill={cream}
                      fillOpacity="0.88"
                    />
                    <path
                      d="M70,16 C84,14 96,20 102,32 C90,36 78,30 70,16 Z"
                      fill={turquoise}
                      fillOpacity="0.88"
                      stroke={navyDeep}
                      strokeWidth="0.8"
                    />
                    <path
                      d="M16,70 C14,84 20,96 32,102 C36,90 30,78 16,70 Z"
                      fill={turquoise}
                      fillOpacity="0.88"
                      stroke={navyDeep}
                      strokeWidth="0.8"
                    />
                    <path
                      d="M32,32 C43,33 51,40 56,50 C49,52 43,49 40,56 C34,50 33,42 32,32 Z"
                      fill={goldDeep}
                    />
                    <circle cx="46" cy="46" r="3" fill={turquoise} stroke={cream} strokeWidth="0.7" />
                    <path
                      d="M90,48 C110,46 122,34 136,22 M48,90 C46,110 34,122 22,136"
                      fill="none"
                      stroke={goldLight}
                      strokeWidth="1"
                      strokeOpacity="0.78"
                    />
                  </g>
                ))}
              </svg>

              {/* Circular Medallion Reading Canvas */}
              <div
                className="relative z-10 w-full aspect-square rounded-full overflow-hidden flex items-center justify-center px-[1.5%]"
                style={{
                  containerType: 'inline-size',
                  backgroundColor: circleBg,
                  border: `2.5px solid ${gold}`,
                  boxShadow: `0 0 0 2px ${turquoise}, 0 0 0 4.5px ${navyDeep}, 0 0 0 6.5px ${gold}, inset 0 0 0 2px ${gold}99`,
                }}
              >
                <div
                  dir="rtl"
                  className="w-full flex flex-col items-center justify-center font-quran text-center"
                  style={{
                    fontSize: fixedCircleFontExpr,
                    lineHeight: isPageOne ? 1.58 : 1.62,
                    color: circleInk,
                  }}
                >
                  {/* Page 2 Standalone Unnumbered Basmalah Top Line */}
                  {!isPageOne && (
                    <div
                      className="whitespace-nowrap select-none mb-[0.1em]"
                      style={{
                        fontSize: '0.94em',
                        color: circleInk,
                      }}
                    >
                      بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                    </div>
                  )}

                  {/* Exact 7-Line Circular Verse Arrangement Matching the Reference Mushaf */}
                  {(isPageOne ? PAGE_ONE_LINES : PAGE_TWO_LINES).map((lineSlices, lineIdx) => (
                    <div
                      key={lineIdx}
                      className="flex flex-nowrap items-baseline justify-center whitespace-nowrap gap-x-[0.18em]"
                    >
                      {lineSlices.map((slice, sliceIdx) => {
                        const entry = preparedAyahs.get(slice.ayahNumberInSurah);
                        if (!entry) return null;
                        const { ayah, words } = entry;
                        const sliceWords = words.slice(slice.start, slice.end);
                        if (sliceWords.length === 0 && !slice.includeRosette) return null;

                        const isPlaying = playingAyahNumber === ayah.number;
                        const isHighlighted = highlightedAyahNumber === ayah.number;
                        const isStoppingPoint = stoppingPoint?.globalAyahNumber === ayah.number;
                        const bookmarkEntry = bookmarkedByAyah?.get(ayah.number);
                        const isBookmarked = Boolean(bookmarkEntry) || bookmarkedNumbers.has(ayah.number);

                        return (
                          <span
                            key={`${ayah.number}-${sliceIdx}`}
                            role="button"
                            tabIndex={slice.start === 0 ? 0 : -1}
                            data-ayah-global={slice.start === 0 ? ayah.number : undefined}
                            data-tv-ayah={slice.start === 0 ? 'true' : undefined}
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
                              color: isPlaying ? 'var(--accent)' : circleInk,
                            }}
                          >
                            {sliceWords.map((wordSegs, wIdx) => (
                              <React.Fragment key={wIdx}>
                                {wIdx > 0 ? ' ' : ''}
                                {wordSegs.map((seg, sIdx) => {
                                  const ruleInfo = seg.rule ? activeRules[seg.rule] : null;
                                  const segColor = ruleInfo
                                    ? isDarkTheme
                                      ? ruleInfo.darkColor
                                      : ruleInfo.lightColor
                                    : undefined;
                                  return (
                                    <span
                                      key={sIdx}
                                      title={ruleInfo?.label}
                                      style={segColor ? { color: segColor } : undefined}
                                    >
                                      {seg.text}
                                    </span>
                                  );
                                })}
                              </React.Fragment>
                            ))}
                            {slice.includeRosette && (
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
                                <OpeningAyahRosette
                                  label={formatNum(ayah.numberInSurah)}
                                  highlight={
                                    isStoppingPoint || isPlaying || isHighlighted || isBookmarked
                                  }
                                  isDarMarifah={isDarMarifah}
                                  isDarkTheme={isDarkTheme}
                                />
                                {isBookmarked && (
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-10 drop-shadow-sm"
                                  >
                                    <BookmarkMarkerIcon
                                      shape={bookmarkEntry?.shape || defaultBookmarkShape}
                                      hex={getBookmarkColorHex(
                                        bookmarkEntry?.color || defaultBookmarkColor
                                      )}
                                      size={14}
                                    />
                                  </span>
                                )}
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <BraidedDivider navy={navy} gold={gold} cream={cream} turquoise={turquoise} />

            {/* 2C. Lower Floral Carpet Rosette Band */}
            <svg
              aria-hidden="true"
              viewBox="0 0 498 86"
              className="w-full h-auto block select-none"
            >
              <rect x="0" y="0" width="498" height="86" fill={navy} />
              {/* Connecting golden scroll filigree */}
              <path
                d="M0,43 C35,18 65,68 100,43 C135,18 165,68 200,43 C235,18 265,68 300,43 C335,18 365,68 400,43 C435,18 465,68 498,43"
                fill="none"
                stroke={gold}
                strokeWidth="1.15"
                strokeOpacity="0.6"
              />
              {[52, 150.5, 249, 347.5, 446].map((cx, i) => {
                const isTurquoiseStar = i % 2 === 1;
                return (
                  <g key={cx} transform={`translate(${cx}, 43)`}>
                    {/* 8-petal floral rosette */}
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                      <path
                        key={deg}
                        transform={`rotate(${deg})`}
                        d="M0,-30 C6.5,-22 7,-11 0,0 C-7,-11 -6.5,-22 0,-30 Z"
                        fill={isTurquoiseStar ? turquoise : gold}
                        fillOpacity={isTurquoiseStar ? 0.85 : 0.92}
                        stroke={navyDeep}
                        strokeWidth="0.9"
                      />
                    ))}
                    <circle cx="0" cy="0" r="15.5" fill={cream} stroke={goldDeep} strokeWidth="1.4" />
                    <polygon
                      points="0,-11 3,-3 11,0 3,3 0,11 -3,3 -11,0 -3,-3"
                      fill={isTurquoiseStar ? gold : turquoise}
                      stroke={navyDeep}
                      strokeWidth="0.7"
                    />
                    <circle cx="0" cy="0" r="3.6" fill={navy} stroke={cream} strokeWidth="0.8" />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Right Illuminated Pillar (8.5%, mirrored) */}
          <div
            aria-hidden="true"
            className="w-[8.5%] shrink-0"
            style={{
              backgroundImage: leftPillarBgUrl,
              backgroundSize: '100% auto',
              backgroundRepeat: 'repeat-y',
              transform: 'scaleX(-1)',
            }}
          />
        </div>

        {/* 3. Bottom Illuminated Border & Corner Rosettes */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 51"
          className="w-full h-auto block select-none"
        >
          <rect x="0" y="0" width="600" height="51" fill={navy} />
          {/* Outer and inner trim bars */}
          <rect x="0" y="0" width="600" height="2.2" fill={gold} />
          <rect x="0" y="2.2" width="600" height="1.6" fill={turquoise} />
          <rect x="0" y="3.8" width="600" height="1.4" fill={navyDeep} />
          <rect x="0" y="45.8" width="600" height="1.4" fill={navyDeep} />
          <rect x="0" y="47.2" width="600" height="1.6" fill={cream} />
          <rect x="0" y="48.8" width="600" height="2.2" fill={gold} />

          {/* Bottom-Left & Bottom-Right Corner Medallions (0..51 and 549..600) */}
          {[25.5, 574.5].map((cx) => (
            <g key={cx} transform={`translate(${cx}, 25.5)`}>
              <rect
                x="-20"
                y="-20"
                width="40"
                height="40"
                fill={navyDeep}
                stroke={gold}
                strokeWidth="1.4"
              />
              {[0, 90, 180, 270].map((deg) => (
                <path
                  key={deg}
                  transform={`rotate(${deg})`}
                  d="M0,-17 C6,-11 6,-4 0,0 C-6,-4 -6,-11 0,-17 Z"
                  fill={gold}
                  stroke={cream}
                  strokeWidth="0.6"
                />
              ))}
              {[45, 135, 225, 315].map((deg) => (
                <path
                  key={deg}
                  transform={`rotate(${deg})`}
                  d="M0,-14 C4,-8 4,-3 0,0 C-4,-3 -4,-8 0,-14 Z"
                  fill={turquoise}
                />
              ))}
              <circle cx="0" cy="0" r="4.2" fill={cream} stroke={goldDeep} strokeWidth="1" />
            </g>
          ))}

          {/* Bottom Horizontal Tiled Palmettes & Blossoms (x = 51..549) */}
          {Array.from({ length: 6 }).map((_, idx) => {
            const cellX = 51 + idx * 83;
            return (
              <g key={idx} transform={`translate(${cellX}, 25.5)`}>
                {/* Golden palmette */}
                <g transform="translate(26, 0)">
                  <path
                    d="M-19,0 C-11,-11 -4,-14 0,-14 C6,-14 13,-9 19,0 C13,9 6,14 0,14 C-4,14 -11,11 -19,0 Z"
                    fill={gold}
                    stroke={navyDeep}
                    strokeWidth="1"
                  />
                  <path
                    d="M-13,0 C-7,-7 -2.5,-9.5 0,-9.5 C4.5,-9.5 9,-6 13,0 C9,6 4.5,9.5 0,9.5 C-2.5,9.5 -7,7 -13,0 Z"
                    fill={cream}
                  />
                  <circle cx="0" cy="0" r="3" fill={turquoise} />
                </g>
                {/* Turquoise 4-petal blossom */}
                <g transform="translate(65, 0)">
                  <path
                    d="M0,-13 C4,-7 4,-3 0,0 C-4,-3 -4,-7 0,-13 Z M13,0 C7,4 3,4 0,0 C3,-4 7,-4 13,0 Z M0,13 C-4,7 -4,3 0,0 C4,3 4,7 0,13 Z M-13,0 C-7,-4 -3,-4 0,0 C-3,4 -7,4 -13,0 Z"
                    fill={turquoise}
                    stroke={navyDeep}
                    strokeWidth="0.8"
                  />
                  <circle cx="0" cy="0" r="3.2" fill={cream} stroke={goldDeep} strokeWidth="0.9" />
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Subtle Centered Mushaf Page Number Footer */}
      <footer
        className="flex items-center justify-center pt-3 mt-4 text-xs"
        style={{
          borderTop: '1px solid var(--border-hairline)',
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

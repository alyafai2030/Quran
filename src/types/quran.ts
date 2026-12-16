export type ThemeId =
  | 'parchment'
  | 'soft-green'
  | 'emerald'
  | 'soft-blue'
  | 'deep-blue'
  | 'midnight'
  | 'daylight';

export type SpreadMode = 1 | 2;

export type ScrollSpeed = number; // 1 (slowest) to 10 (fastest)

export type MushafMode = 'classic' | 'tajweed' | 'dar-marifah' | 'kuwait' | 'bahrain';

export type NumeralStyle = 'arabic' | 'english';

export type FrameStyle =
  | 'none'
  | 'classic'
  | 'ornate'
  | 'mosaic-border'
  | 'navy-scroll'
  | 'classic-vector';

export type FrameColorId =
  | 'gold'
  | 'emerald'
  | 'blue'
  | 'bronze'
  | 'crimson'
  | 'teal'
  | 'silver';

export interface SurahSummary {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan' | string;
  startPage: number;
}

export interface MadinahWord {
  id: number;
  position: number;
  charType: 'word' | 'end' | 'pause' | string;
  codeV1: string;
  textUthmani: string;
  lineNumber: number;
  verseKey: string;
  ayahGlobalNumber: number;
  surahNumber: number;
  numberInSurah: number;
}

export interface MadinahLine {
  lineNumber: number;
  words: MadinahWord[];
  isSurahLastLine: boolean;
}

export interface AyahItem {
  number: number;
  numberInSurah: number;
  text: string;
  tajweedText?: string;
  tafsir: string;
  audio: string;
  audioFallback?: string;
  juz: number;
  page: number;
  hizbQuarter: number;
  sajda: boolean;
  surah: {
    number: number;
    name: string;
    englishName: string;
    englishNameTranslation: string;
    numberOfAyahs: number;
    revelationType: string;
  };
}

export interface MushafPageData {
  page: number;
  reciter: string;
  tafsirEdition: string;
  ayahs: AyahItem[];
  madinahLines?: MadinahLine[];
}

export interface StoppingPoint {
  surahNumber: number;
  surahName: string;
  ayahNumberInSurah: number;
  globalAyahNumber: number;
  page: number;
  versePreview: string;
  updatedAt: number;
  device?: string;
}

export type BookmarkShapeId = 'ribbon' | 'star' | 'heart' | 'flag' | 'badge';

export type BookmarkColorId = 'red' | 'green' | 'orange' | 'purple' | 'blue' | 'gold';

export interface BookmarkItem extends StoppingPoint {
  id: string;
  label?: string;
  color?: BookmarkColorId;
  shape?: BookmarkShapeId;
}

export interface SearchMatch {
  number: number;
  numberInSurah: number;
  text: string;
  page: number;
  juz: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
    numberOfAyahs: number;
    revelationType: string;
  };
  reason?: string;
}

export interface VoiceIntentResult {
  action: string;
  surahNumber?: number;
  ayahNumber?: number;
  pageNumber?: number;
  theme?: ThemeId;
  spread?: SpreadMode;
  reciterId?: string;
  searchQuery?: string;
  spokenFeedback: string;
}

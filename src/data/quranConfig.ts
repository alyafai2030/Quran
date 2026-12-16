import type {
  BookmarkColorId,
  BookmarkShapeId,
  FrameStyle,
  MushafMode,
  NumeralStyle,
  ThemeId,
} from '../types/quran';

export const MUSHAF_MODE_OPTIONS: Array<{
  id: MushafMode;
  label: string;
  shortLabel: string;
}> = [
  { id: 'classic', label: 'مصحف المدينة النبوية', shortLabel: 'مصحف المدينة' },
  { id: 'tajweed', label: 'مصحف التجويد الملون', shortLabel: 'مصحف التجويد' },
  { id: 'dar-marifah', label: 'مصحف دار المعرفة المجود', shortLabel: 'دار المعرفة' },
  { id: 'kuwait', label: 'مصحف الكويت', shortLabel: 'مصحف الكويت' },
  { id: 'bahrain', label: 'مصحف البحرين', shortLabel: 'مصحف البحرين' },
];

export interface ThemeOption {
  id: ThemeId;
  name: string;
  subtitle: string;
  swatchBg: string;
  swatchText: string;
  isDark: boolean;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'parchment',
    name: 'ورق المصحف',
    subtitle: 'لون دافئ مريح للقراءة الطويلة',
    swatchBg: '#f6efe0',
    swatchText: '#1c1917',
    isDark: false,
  },
  {
    id: 'soft-green',
    name: 'أخضر هادئ',
    subtitle: 'لون أخضر ناعم يقلل إجهاد العين',
    swatchBg: '#e9f2eb',
    swatchText: '#12291c',
    isDark: false,
  },
  {
    id: 'soft-blue',
    name: 'أزرق سماوي مريح',
    subtitle: 'درجة زرقاء هادئة للقراءة النهارية',
    swatchBg: '#eaf1f8',
    swatchText: '#0f2138',
    isDark: false,
  },
  {
    id: 'emerald',
    name: 'أخضر زمردي ليلي',
    subtitle: 'خلفية خضراء داكنة مريحة ليلاً',
    swatchBg: '#071611',
    swatchText: '#ecfdf5',
    isDark: true,
  },
  {
    id: 'deep-blue',
    name: 'أزرق ليلي عميق',
    subtitle: 'مناسب لشاشات التلفاز في الإضاءة الخافتة',
    swatchBg: '#0a1628',
    swatchText: '#eef4fc',
    isDark: true,
  },
  {
    id: 'midnight',
    name: 'داكن هادئ',
    subtitle: 'خلفية داكنة عالية الوضوح',
    swatchBg: '#0b0f17',
    swatchText: '#f3f4f6',
    isDark: true,
  },
  {
    id: 'daylight',
    name: 'أبيض ناصع',
    subtitle: 'وضوح عالٍ للإضاءة القوية',
    swatchBg: '#ffffff',
    swatchText: '#0a0a0a',
    isDark: false,
  },
];

export interface ReciterOption {
  id: string;
  name: string;
  style: string;
}

export const RECITER_OPTIONS: ReciterOption[] = [
  { id: 'ar.alafasy', name: 'مشاري راشد العفاسي', style: 'مرتل' },
  { id: 'ar.husary', name: 'محمود خليل الحصري', style: 'مرتل' },
  { id: 'ar.husarymujawwad', name: 'محمود خليل الحصري', style: 'مجود' },
  { id: 'ar.abdulsamad', name: 'عبدالباسط عبدالصمد', style: 'مرتل' },
  { id: 'ar.abdurrahmaansudais', name: 'عبدالرحمن السديس', style: 'مرتل' },
  { id: 'ar.mahermuaiqly', name: 'ماهر المعيقلي', style: 'مرتل' },
  { id: 'ar.saoodshuraym', name: 'سعود الشريم', style: 'مرتل' },
  { id: 'ar.shaatree', name: 'أبو بكر الشاطري', style: 'مرتل' },
  { id: 'ar.hudhaify', name: 'علي الحذيفي', style: 'مرتل' },
  { id: 'ar.aymanswoaid', name: 'أيمن سويد', style: 'تعليمي' },
];

export interface TafsirOption {
  id: string;
  name: string;
  description: string;
}

export const TAFSIR_OPTIONS: TafsirOption[] = [
  { id: 'ar.muyassar', name: 'التفسير الميسر', description: 'تفسير واضح ومباشر لمعاني الآيات' },
  { id: 'ar.jalalayn', name: 'تفسير الجلالين', description: 'خلاصة المعاني اللغوية والبيانية' },
  { id: 'ar.waseet', name: 'التفسير الوسيط', description: 'عرض متوازن لمقاصد السور والآيات' },
  { id: 'ar.qurtubi', name: 'تفسير القرطبي', description: 'الأحكام الفقهية والدلالات القرآنية' },
  { id: 'ar.baghawi', name: 'تفسير البغوي', description: 'معالم التنزيل بالمأثور' },
];

export const JUZ_START_PAGES: Array<{ juz: number; name: string; page: number }> = [
  { juz: 1, name: 'الجزء الأول', page: 1 },
  { juz: 2, name: 'الجزء الثاني', page: 22 },
  { juz: 3, name: 'الجزء الثالث', page: 42 },
  { juz: 4, name: 'الجزء الرابع', page: 62 },
  { juz: 5, name: 'الجزء الخامس', page: 82 },
  { juz: 6, name: 'الجزء السادس', page: 102 },
  { juz: 7, name: 'الجزء السابع', page: 122 },
  { juz: 8, name: 'الجزء الثامن', page: 142 },
  { juz: 9, name: 'الجزء التاسع', page: 162 },
  { juz: 10, name: 'الجزء العاشر', page: 182 },
  { juz: 11, name: 'الجزء الحادي عشر', page: 202 },
  { juz: 12, name: 'الجزء الثاني عشر', page: 222 },
  { juz: 13, name: 'الجزء الثالث عشر', page: 242 },
  { juz: 14, name: 'الجزء الرابع عشر', page: 262 },
  { juz: 15, name: 'الجزء الخامس عشر', page: 282 },
  { juz: 16, name: 'الجزء السادس عشر', page: 302 },
  { juz: 17, name: 'الجزء السابع عشر', page: 322 },
  { juz: 18, name: 'الجزء الثامن عشر', page: 342 },
  { juz: 19, name: 'الجزء التاسع عشر', page: 362 },
  { juz: 20, name: 'الجزء العشرون', page: 382 },
  { juz: 21, name: 'الجزء الحادي والعشرون', page: 402 },
  { juz: 22, name: 'الجزء الثاني والعشرون', page: 422 },
  { juz: 23, name: 'الجزء الثالث والعشرون', page: 442 },
  { juz: 24, name: 'الجزء الرابع والعشرون', page: 462 },
  { juz: 25, name: 'الجزء الخامس والعشرون', page: 482 },
  { juz: 26, name: 'الجزء السادس والعشرون', page: 502 },
  { juz: 27, name: 'الجزء السابع والعشرون', page: 522 },
  { juz: 28, name: 'الجزء الثامن والعشرون', page: 542 },
  { juz: 29, name: 'الجزء التاسع والعشرون', page: 562 },
  { juz: 30, name: 'الجزء الثلاثون', page: 582 },
];

export function getJuzForPage(pageNum: number): number {
  const safePage = Math.max(1, Math.min(604, Math.floor(pageNum) || 1));
  for (let i = JUZ_START_PAGES.length - 1; i >= 0; i--) {
    if (safePage >= JUZ_START_PAGES[i].page) {
      return JUZ_START_PAGES[i].juz;
    }
  }
  return 1;
}

export function toArabicDigits(num: number | string): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => digits[Number(d)]);
}

export function fromArabicDigits(input: string): string {
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  return input.replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)));
}

export function formatDigits(num: number | string, style: NumeralStyle = 'arabic'): string {
  return style === 'english' ? fromArabicDigits(String(num)) : toArabicDigits(num);
}

export function normalizeArabicText(input: string): string {
  return fromArabicDigits(input)
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // strip tashkeel & quranic marks
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

// Strip the prepended Bismillah from Surah 2..114 Ayah 1 (except Surah 9)
export function splitBismillah(
  text: string,
  surahNumber: number,
  numberInSurah: number
): { hasBismillahHeader: boolean; cleanText: string } {
  if (numberInSurah !== 1 || surahNumber === 1 || surahNumber === 9) {
    return { hasBismillahHeader: false, cleanText: text };
  }
  const bismillahPrefix = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
  if (text.startsWith(bismillahPrefix)) {
    return {
      hasBismillahHeader: true,
      cleanText: text.slice(bismillahPrefix.length).trim(),
    };
  }
  const words = text.split(' ');
  if (words.length > 4 && words[0].includes('بِسْمِ')) {
    return {
      hasBismillahHeader: true,
      cleanText: words.slice(4).join(' ').trim(),
    };
  }
  return { hasBismillahHeader: true, cleanText: text };
}

export const SCROLL_SPEED_PRESETS: Array<{ speed: number; label: string }> = [
  { speed: 2, label: 'بطيء جداً' },
  { speed: 4, label: 'بطيء' },
  { speed: 6, label: 'متوسط' },
  { speed: 8, label: 'سريع' },
  { speed: 10, label: 'سريع جداً' },
];

export function getScrollSpeedInfo(speed: number): {
  clamped: number;
  pxPerSecond: number;
  approxSecondsPerPage: number;
  label: string;
} {
  const clamped = Math.max(1, Math.min(10, Math.round(speed) || 4));
  const pxPerSecond = 8 + (clamped - 1) * 7;
  const approxSecondsPerPage = Math.round(850 / pxPerSecond);
  let label = 'متوسط';
  if (clamped <= 2) label = 'بطيء جداً';
  else if (clamped <= 4) label = 'بطيء';
  else if (clamped <= 6) label = 'متوسط';
  else if (clamped <= 8) label = 'سريع';
  else label = 'سريع جداً';

  return { clamped, pxPerSecond, approxSecondsPerPage, label };
}

export interface FrameStyleOption {
  id: FrameStyle;
  name: string;
  previewImage?: string;
}

export const FRAME_STYLE_OPTIONS: FrameStyleOption[] = [
  { id: 'ornate', name: 'برواز إسلامي مزخرف' },
  {
    id: 'mosaic-border',
    name: 'برواز المصحف الملون',
    previewImage: 'assets/aistudio/______8a275ebd.jpeg',
  },
  {
    id: 'navy-scroll',
    name: 'برواز الزخارف الكحلية',
    previewImage: 'assets/aistudio/826269862912754256__2__5ea86916.jpeg',
  },
  {
    id: 'classic-vector',
    name: 'برواز النخبة الكلاسيكي',
    previewImage: 'assets/aistudio/Islamic_Border_Vector_for_Elegant_Wedding_Invitations_0e4fd1e7.jpeg',
  },
  { id: 'classic', name: 'برواز مزدوج بسيط' },
  { id: 'none', name: 'بدون برواز' },
];

export const FRAME_COLOR_OPTIONS: Array<{
  id: 'gold' | 'emerald' | 'blue' | 'bronze' | 'crimson' | 'teal' | 'silver';
  name: string;
  hex: string;
}> = [
  { id: 'gold', name: 'ذهبي ملكي', hex: '#c59b27' },
  { id: 'emerald', name: 'أخضر زمردي', hex: '#15803d' },
  { id: 'blue', name: 'أزرق نيلي', hex: '#1d4ed8' },
  { id: 'bronze', name: 'برونزي تراثي', hex: '#8c5a2b' },
  { id: 'crimson', name: 'عنابي دمشقي', hex: '#9f1239' },
  { id: 'teal', name: 'فيروزي هادئ', hex: '#0f766e' },
  { id: 'silver', name: 'فضي هادئ', hex: '#64748b' },
];

export const BOOKMARK_COLOR_OPTIONS: Array<{
  id: BookmarkColorId;
  name: string;
  hex: string;
}> = [
  { id: 'red', name: 'أحمر', hex: '#ef4444' },
  { id: 'green', name: 'أخضر', hex: '#22c55e' },
  { id: 'orange', name: 'برتقالي', hex: '#f97316' },
  { id: 'purple', name: 'بنفسجي', hex: '#d946ef' },
  { id: 'blue', name: 'أزرق', hex: '#06b6d4' },
  { id: 'gold', name: 'ذهبي', hex: '#eab308' },
];

export const BOOKMARK_SHAPE_OPTIONS: Array<{
  id: BookmarkShapeId;
  name: string;
}> = [
  { id: 'ribbon', name: 'فاصلة' },
  { id: 'star', name: 'نجمة' },
  { id: 'heart', name: 'قلب' },
  { id: 'flag', name: 'علم' },
  { id: 'badge', name: 'شارة' },
];

export function getBookmarkColorHex(colorId?: BookmarkColorId): string {
  return (
    BOOKMARK_COLOR_OPTIONS.find((c) => c.id === colorId)?.hex ??
    BOOKMARK_COLOR_OPTIONS[0].hex
  );
}

export const SURAH_START_PAGES: number[] = [
  1, 2, 50, 77, 106, 128, 151, 177, 187, 208, 221, 235, 249, 255, 262, 267, 282,
  293, 305, 312, 322, 332, 342, 350, 359, 367, 377, 385, 396, 404, 411, 415,
  418, 428, 434, 440, 446, 453, 458, 467, 477, 483, 489, 496, 499, 502, 507,
  511, 515, 518, 520, 523, 526, 528, 531, 534, 537, 542, 545, 549, 551, 553,
  554, 556, 558, 560, 562, 564, 566, 568, 570, 572, 574, 575, 577, 578, 580,
  582, 583, 585, 586, 587, 587, 589, 590, 591, 591, 592, 593, 594, 595, 595,
  596, 596, 597, 597, 598, 598, 599, 599, 600, 600, 601, 601, 601, 602, 602,
  602, 603, 603, 603, 604, 604, 604,
];


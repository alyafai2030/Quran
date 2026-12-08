import type {
  AyahItem,
  MadinahLine,
  MadinahWord,
  MushafPageData,
  SearchMatch,
  SurahSummary,
} from '../types/quran';
import { SURAH_START_PAGES } from './quranConfig';

const ALQURAN_BASE = 'https://api.alquran.cloud/v1';
const QURAN_COM_BASE = 'https://api.quran.com/api/v4';

interface RawSurah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

export interface RawAyah {
  number: number;
  text: string;
  audio?: string;
  audioSecondary?: string[];
  surah: RawSurah;
  numberInSurah: number;
  juz: number;
  manzil: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean | { id: number; recommended: boolean; obligatory: boolean };
}

interface RawPageResponse {
  number: number;
  ayahs: RawAyah[];
}

interface QuranComWord {
  id: number;
  position: number;
  char_type_name: string;
  code_v1?: string;
  text_uthmani?: string;
  line_number: number;
}

interface QuranComVerse {
  id: number;
  verse_key: string;
  words: QuranComWord[];
}

const pageCache = new Map<string, MushafPageData>();
let surahsCache: SurahSummary[] | null = null;
let backendAvailable: boolean | null =
  typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')
    ? false
    : null;

export function isStaticHost(): boolean {
  return backendAvailable === false;
}

export async function safeParseJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  const trimmed = text.trim();
  if (!trimmed || trimmed.startsWith('<')) {
    throw new Error('استجابة غير صالحة من الخادم');
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error('تعذر قراءة بيانات الصفحة');
  }
}

async function fetchDirectAlQuran<T>(endpoint: string): Promise<T> {
  const res = await fetch(`${ALQURAN_BASE}${endpoint}`);
  if (!res.ok) {
    throw new Error(`تعذر الاتصال بمصدر القرآن (${res.status})`);
  }
  const json = await safeParseJson<{ code: number; status: string; data: T }>(res);
  if (json.code !== 200 || !json.data) {
    throw new Error('بيانات غير صالحة من مصدر القرآن');
  }
  return json.data;
}

async function fetchMadinahLinesDirect(
  pageNum: number,
  ayahs: AyahItem[]
): Promise<MadinahLine[] | undefined> {
  try {
    const res = await fetch(
      `${QURAN_COM_BASE}/verses/by_page/${pageNum}?per_page=50&words=true&word_fields=code_v1,line_number,text_uthmani`
    );
    if (!res.ok) return undefined;
    const json = await safeParseJson<{ verses?: QuranComVerse[] }>(res);
    if (!Array.isArray(json.verses) || json.verses.length === 0) return undefined;

    const ayahByKey = new Map<string, AyahItem>();
    for (const a of ayahs) {
      ayahByKey.set(`${a.surah.number}:${a.numberInSurah}`, a);
    }

    const lineMap = new Map<number, MadinahWord[]>();
    for (const verse of json.verses) {
      const matched = ayahByKey.get(verse.verse_key);
      const [sStr, aStr] = verse.verse_key.split(':');
      const surahNumber = matched?.surah.number ?? Number(sStr);
      const numberInSurah = matched?.numberInSurah ?? Number(aStr);
      const ayahGlobalNumber = matched?.number ?? verse.id;

      for (const w of verse.words || []) {
        if (!w.line_number) continue;
        const wordItem: MadinahWord = {
          id: w.id,
          position: w.position,
          charType: w.char_type_name,
          codeV1: w.code_v1 || w.text_uthmani || '',
          textUthmani: w.text_uthmani || '',
          lineNumber: w.line_number,
          verseKey: verse.verse_key,
          ayahGlobalNumber,
          surahNumber,
          numberInSurah,
        };
        const arr = lineMap.get(w.line_number);
        if (arr) arr.push(wordItem);
        else lineMap.set(w.line_number, [wordItem]);
      }
    }

    const sortedLines = Array.from(lineMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([lineNumber, words]) => {
        const lastWord = words[words.length - 1];
        const lastAyah = lastWord
          ? ayahByKey.get(`${lastWord.surahNumber}:${lastWord.numberInSurah}`)
          : undefined;
        const isSurahLastLine = Boolean(
          lastWord &&
            lastWord.charType === 'end' &&
            lastAyah &&
            lastAyah.numberInSurah === lastAyah.surah.numberOfAyahs
        );
        return {
          lineNumber,
          words,
          isSurahLastLine,
        };
      });

    return sortedLines.length > 0 ? sortedLines : undefined;
  } catch {
    return undefined;
  }
}

export async function fetchSurahsList(): Promise<SurahSummary[]> {
  if (surahsCache) return surahsCache;

  if (backendAvailable !== false) {
    try {
      const res = await fetch('/api/quran/surahs');
      if (res.ok) {
        const data = await safeParseJson<{ surahs?: SurahSummary[] }>(res);
        if (Array.isArray(data.surahs) && data.surahs.length > 0) {
          backendAvailable = true;
          surahsCache = data.surahs;
          return data.surahs;
        }
      }
      backendAvailable = false;
    } catch {
      backendAvailable = false;
    }
  }

  const rawSurahs = await fetchDirectAlQuran<RawSurah[]>('/surah');
  const enriched: SurahSummary[] = rawSurahs.map((s) => ({
    ...s,
    startPage: SURAH_START_PAGES[s.number - 1] || 1,
  }));
  surahsCache = enriched;
  return enriched;
}

export async function fetchMushafPage(
  pageNum: number,
  reciter: string,
  tafsir: string,
  includeTajweed: boolean
): Promise<MushafPageData> {
  if (pageNum === 605) {
    return {
      page: 605,
      reciter,
      tafsirEdition: tafsir,
      ayahs: [],
    };
  }

  const cacheKey = `${pageNum}|${reciter}|${tafsir}|${includeTajweed ? 1 : 0}`;
  const memCached = pageCache.get(cacheKey);
  if (memCached) return memCached;

  // 1. Try local Express backend when available
  if (backendAvailable !== false) {
    try {
      const tajweedParam = includeTajweed ? '&tajweed=1' : '';
      const url = `/api/quran/page/${pageNum}?reciter=${encodeURIComponent(
        reciter
      )}&tafsir=${encodeURIComponent(tafsir)}${tajweedParam}`;

      const res = await fetch(url);
      const data = await safeParseJson<MushafPageData & { error?: string }>(res);
      if (res.ok && Array.isArray(data.ayahs) && data.ayahs.length > 0) {
        backendAvailable = true;
        if (!data.madinahLines) {
          data.madinahLines = await fetchMadinahLinesDirect(pageNum, data.ayahs);
        }
        pageCache.set(cacheKey, data);
        return data;
      }
      backendAvailable = false;
    } catch {
      backendAvailable = false;
    }
  }

  // 2. Direct fallback to api.alquran.cloud + api.quran.com
  const [uthmaniData, tafsirData, audioData, tajweedData] = await Promise.all([
    fetchDirectAlQuran<RawPageResponse>(`/page/${pageNum}/quran-uthmani`),
    fetchDirectAlQuran<RawPageResponse>(`/page/${pageNum}/${encodeURIComponent(tafsir)}`),
    fetchDirectAlQuran<RawPageResponse>(`/page/${pageNum}/${encodeURIComponent(reciter)}`),
    includeTajweed
      ? fetchDirectAlQuran<RawPageResponse>(`/page/${pageNum}/quran-tajweed`).catch(() => null)
      : Promise.resolve(null),
  ]);

  const tafsirByNumber = new Map<number, string>();
  for (const item of tafsirData.ayahs) {
    tafsirByNumber.set(item.number, item.text);
  }

  const audioByNumber = new Map<number, { audio?: string; audioSecondary?: string[] }>();
  for (const item of audioData.ayahs) {
    audioByNumber.set(item.number, {
      audio: item.audio,
      audioSecondary: item.audioSecondary,
    });
  }

  const tajweedByNumber = new Map<number, string>();
  if (tajweedData) {
    for (const item of tajweedData.ayahs) {
      tajweedByNumber.set(item.number, item.text);
    }
  }

  const mergedAyahs: AyahItem[] = uthmaniData.ayahs.map((ayah) => {
    const audioInfo = audioByNumber.get(ayah.number);
    return {
      number: ayah.number,
      numberInSurah: ayah.numberInSurah,
      text: ayah.text,
      tajweedText: tajweedByNumber.get(ayah.number) || undefined,
      tafsir: tafsirByNumber.get(ayah.number) || '',
      audio: audioInfo?.audio || '',
      audioFallback: audioInfo?.audioSecondary?.[0] || '',
      juz: ayah.juz,
      page: ayah.page,
      hizbQuarter: ayah.hizbQuarter,
      sajda: Boolean(ayah.sajda),
      surah: ayah.surah,
    };
  });

  const madinahLines = await fetchMadinahLinesDirect(pageNum, mergedAyahs);

  const result: MushafPageData = {
    page: pageNum,
    reciter,
    tafsirEdition: tafsir,
    ayahs: mergedAyahs,
    madinahLines,
  };

  pageCache.set(cacheKey, result);
  return result;
}

export async function fetchAyahByRef(ref: string): Promise<RawAyah | null> {
  if (backendAvailable !== false) {
    try {
      const res = await fetch(`/api/quran/ayah/${encodeURIComponent(ref)}`);
      if (res.ok) {
        const data = await safeParseJson<{ ayah?: RawAyah }>(res);
        if (data.ayah) return data.ayah;
      }
      backendAvailable = false;
    } catch {
      backendAvailable = false;
    }
  }

  try {
    return await fetchDirectAlQuran<RawAyah>(`/ayah/${encodeURIComponent(ref)}/quran-uthmani`);
  } catch {
    return null;
  }
}

export async function searchQuranDirect(
  q: string
): Promise<{ count: number; matches: SearchMatch[] }> {
  if (backendAvailable !== false) {
    try {
      const res = await fetch(`/api/quran/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await safeParseJson<{ count?: number; matches?: SearchMatch[] }>(res);
        if (Array.isArray(data.matches)) {
          return { count: data.count || data.matches.length, matches: data.matches };
        }
      }
      backendAvailable = false;
    } catch {
      backendAvailable = false;
    }
  }

  try {
    const searchData = await fetchDirectAlQuran<{
      count: number;
      matches: Array<{
        number: number;
        text: string;
        surah: RawSurah;
        numberInSurah: number;
      }>;
    }>(`/search/${encodeURIComponent(q)}/all/quran-simple-clean`);

    const topMatches = (searchData.matches || []).slice(0, 20);
    const enriched = await Promise.all(
      topMatches.map(async (m) => {
        try {
          const uthmani = await fetchDirectAlQuran<RawAyah>(`/ayah/${m.number}/quran-uthmani`);
          return {
            number: m.number,
            numberInSurah: m.numberInSurah,
            text: uthmani.text,
            page: uthmani.page,
            juz: uthmani.juz,
            surah: m.surah,
            reason: 'تطابق نصي مباشر',
          };
        } catch {
          return {
            number: m.number,
            numberInSurah: m.numberInSurah,
            text: m.text,
            page: SURAH_START_PAGES[m.surah.number - 1] || 1,
            juz: 1,
            surah: m.surah,
            reason: 'تطابق نصي مباشر',
          };
        }
      })
    );

    return { count: searchData.count || enriched.length, matches: enriched };
  } catch {
    return { count: 0, matches: [] };
  }
}

export async function postJsonSafe<T>(url: string, body: unknown, fallbackErr: string): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  let data: T & { error?: string };
  try {
    data = await safeParseJson<T & { error?: string }>(res);
  } catch {
    throw new Error(fallbackErr);
  }
  if (!res.ok) {
    throw new Error(data.error || fallbackErr);
  }
  return data;
}

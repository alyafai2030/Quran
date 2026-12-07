import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, FileText, Hash, Search, X } from 'lucide-react';
import type { SearchMatch, SurahSummary } from '../types/quran';
import {
  fromArabicDigits,
  normalizeArabicText,
} from '../data/quranConfig';
import { useNumeralFormat } from '../context/NumeralContext';
import {
  fetchAyahByRef,
  isStaticHost,
  postJsonSafe,
  searchQuranDirect,
} from '../data/quranApi';

interface SmartSearchModalProps {
  open: boolean;
  initialQuery?: string;
  surahs: SurahSummary[];
  currentSurah: SurahSummary | null;
  onSelectPage: (page: number) => void;
  onJumpToAyah: (page: number, globalAyahNumber: number, openTafsir?: boolean) => void;
  onClose: () => void;
}

const SUGGESTED_QUERIES = [
  'سورة الكهف',
  'صفحة 255',
  'البقرة 255',
  'سورة الرحمن',
  'آيات السكينة والطمأنينة',
  'بر الوالدين',
];

export const SmartSearchModal: React.FC<SmartSearchModalProps> = ({
  open,
  initialQuery = '',
  surahs,
  currentSurah,
  onSelectPage,
  onJumpToAyah,
  onClose,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState('');
  const [results, setResults] = useState<SearchMatch[]>([]);
  const [directAyahMatch, setDirectAyahMatch] = useState<SearchMatch | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchedOnce, setSearchedOnce] = useState(false);
  const { formatNum } = useNumeralFormat();

  useEffect(() => {
    if (open && initialQuery) {
      setQuery(initialQuery);
    }
  }, [open, initialQuery]);

  // Instant local parsing for Page Number, Surah Name, and Surah:Ayah references
  const instantMatches = useMemo(() => {
    const raw = fromArabicDigits(query).trim();
    if (!raw) {
      return { pageNumber: null as number | null, matchedSurahs: [] as SurahSummary[], ayahRef: null as { surah: SurahSummary; ayah: number } | null };
    }

    // 1. Page number detection: "255" or "صفحة 255" or "ص 255"
    let pageNumber: number | null = null;
    const pageRegexMatch = raw.match(/^(?:صفحة|صفحه|ص)?\s*(\d{1,3})$/);
    if (pageRegexMatch) {
      const n = Number(pageRegexMatch[1]);
      if (n >= 1 && n <= 604) {
        pageNumber = n;
      }
    }

    // 2. Surah:Ayah numeric format e.g. "2:255" or "18:10"
    let ayahRef: { surah: SurahSummary; ayah: number } | null = null;
    const colonMatch = raw.match(/^(\d{1,3})\s*[:/-]\s*(\d{1,3})$/);
    if (colonMatch) {
      const sNum = Number(colonMatch[1]);
      const aNum = Number(colonMatch[2]);
      const s = surahs.find((item) => item.number === sNum);
      if (s && aNum >= 1 && aNum <= s.numberOfAyahs) {
        ayahRef = { surah: s, ayah: aNum };
      }
    }

    // 3. "آية 15" in current surah, or "<surahName> <ayahNumber>" e.g. "البقرة 255" / "الكهف آية 10"
    if (!ayahRef) {
      const currentAyahOnly = raw.match(/^(?:ايه|آية|اية|رقم الآية|رقم الايه)\s+(\d{1,3})$/);
      if (currentAyahOnly && currentSurah) {
        const aNum = Number(currentAyahOnly[1]);
        if (aNum >= 1 && aNum <= currentSurah.numberOfAyahs) {
          ayahRef = { surah: currentSurah, ayah: aNum };
        }
      }
    }

    if (!ayahRef) {
      const surahAndNum = raw.match(/^(.+?)\s+(?:ايه|آية|اية)?\s*(\d{1,3})$/);
      if (surahAndNum) {
        const namePart = normalizeArabicText(surahAndNum[1].replace(/^سورة\s+/, ''));
        const aNum = Number(surahAndNum[2]);
        if (namePart && !/^(صفحة|صفحه|ص)$/.test(namePart)) {
          const foundSurah = surahs.find((s) => {
            const norm = normalizeArabicText(s.name).replace(/^سوره\s+/, '');
            return norm.includes(namePart) || s.englishName.toLowerCase().includes(namePart.toLowerCase());
          });
          if (foundSurah && aNum >= 1 && aNum <= foundSurah.numberOfAyahs) {
            ayahRef = { surah: foundSurah, ayah: aNum };
          }
        }
      }
    }

    // Also if user typed a bare number that fits current surah's ayahs
    if (!ayahRef && /^\d{1,3}$/.test(raw) && currentSurah) {
      const n = Number(raw);
      if (n >= 1 && n <= currentSurah.numberOfAyahs) {
        ayahRef = { surah: currentSurah, ayah: n };
      }
    }

    // 4. Surah Name matching
    const cleanForSurah = normalizeArabicText(raw)
      .replace(/^سوره\s+/, '')
      .replace(/\s+\d+$/, '')
      .trim();

    let matchedSurahs: SurahSummary[] = [];
    if (cleanForSurah.length >= 1 && !/^\d+$/.test(cleanForSurah) && !/^(صفحه|ص|ايه)$/.test(cleanForSurah)) {
      matchedSurahs = surahs
        .filter((s) => {
          const normName = normalizeArabicText(s.name).replace(/^سوره\s+/, '');
          return (
            normName.includes(cleanForSurah) ||
            s.englishName.toLowerCase().includes(cleanForSurah.toLowerCase())
          );
        })
        .slice(0, 6);
    }

    return { pageNumber, matchedSurahs, ayahRef };
  }, [query, surahs, currentSurah]);

  // Live resolve exact ayah reference when detected
  useEffect(() => {
    if (!open || !instantMatches.ayahRef) {
      setDirectAyahMatch(null);
      return;
    }

    let cancelled = false;
    const { surah, ayah } = instantMatches.ayahRef;

    fetchAyahByRef(`${surah.number}:${ayah}`)
      .then((a) => {
        if (cancelled || !a) return;
        setDirectAyahMatch({
          number: a.number,
          numberInSurah: a.numberInSurah,
          text: a.text,
          page: a.page,
          juz: a.juz,
          surah: a.surah,
          reason: 'وصول مباشر برقم الآية',
        });
      })
      .catch(() => {
        if (!cancelled) setDirectAyahMatch(null);
      });

    return () => {
      cancelled = true;
    };
  }, [open, instantMatches.ayahRef]);

  const runSearch = async (searchTerm: string) => {
    const q = fromArabicDigits(searchTerm).trim();
    if (q.length < 1) return;

    // If pure page jump and user pressed enter, jump immediately if no surah/text
    if (/^(?:صفحة|صفحه|ص)\s+\d{1,3}$/.test(q) && instantMatches.pageNumber) {
      onSelectPage(instantMatches.pageNumber);
      onClose();
      return;
    }

    if (q.length < 2) return;

    setLoading(true);
    setError(null);
    setSearchedOnce(true);

    try {
      const [keywordRes, smartRes] = await Promise.allSettled([
        searchQuranDirect(q),
        isStaticHost()
          ? Promise.resolve({ summary: '', matches: [] as SearchMatch[] })
          : postJsonSafe<{ summary?: string; matches?: SearchMatch[] }>(
              '/api/smart-search',
              { query: q },
              'تعذر البحث الذكي'
            ),
      ]);

      const merged = new Map<number, SearchMatch>();

      if (smartRes.status === 'fulfilled') {
        setSummary(smartRes.value.summary || '');
        for (const m of (smartRes.value.matches || []) as SearchMatch[]) {
          merged.set(m.number, m);
        }
      } else {
        setSummary('');
      }

      if (keywordRes.status === 'fulfilled') {
        for (const m of (keywordRes.value.matches || []) as SearchMatch[]) {
          if (!merged.has(m.number)) {
            merged.set(m.number, m);
          }
        }
      }

      const list = Array.from(merged.values());
      setResults(list);

      if (
        list.length === 0 &&
        !instantMatches.pageNumber &&
        instantMatches.matchedSurahs.length === 0 &&
        !directAyahMatch &&
        smartRes.status === 'rejected' &&
        keywordRes.status === 'rejected'
      ) {
        setError('تعذر إتمام البحث، يرجى المحاولة مرة أخرى.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء البحث');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="البحث في المصحف برقم الصفحة أو الآية أو اسم السورة"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[86vh] flex flex-col rounded-2xl p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-4 pb-4 mb-5"
          style={{ borderBottom: '1px solid var(--border-hairline)' }}
        >
          <div>
            <h2 className="text-xl font-bold">البحث والوصول السريع</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              ابحث برقم الصفحة (مثال: 255)، رقم الآية (مثال: البقرة 255 أو 2:255)، اسم السورة، أو بأي كلمة قرآنية
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق البحث"
            className="tv-focusable p-2.5 rounded-lg cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="flex flex-col sm:flex-row gap-3 mb-4"
        >
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="أدخل رقم الصفحة، اسم السورة، السورة ورقم الآية (مثل البقرة 255)..."
              className="tv-focusable w-full pr-10 pl-4 py-3 rounded-xl text-sm md:text-base"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            />
          </div>
          <button
            type="submit"
            disabled={loading || query.trim().length < 1}
            className="tv-focusable px-6 py-3 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-fg)',
            }}
          >
            {loading ? 'جاري البحث...' : 'بحث'}
          </button>
        </form>

        {/* Suggested Quick Searches */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          {SUGGESTED_QUERIES.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setQuery(term);
                runSearch(term);
              }}
              className="tv-focusable px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              {term}
            </button>
          ))}
        </div>

        {/* Instant Navigation Results + Verse Results */}
        <div className="flex-1 overflow-y-auto space-y-3 pl-1">
          {/* Instant Direct Jump by Page Number or Ayah Number */}
          {(instantMatches.pageNumber !== null || directAyahMatch !== null || instantMatches.matchedSurahs.length > 0) && (
            <div className="space-y-2.5 pb-2">
              {instantMatches.pageNumber !== null && (
                <div
                  className="rounded-xl p-4 flex items-center justify-between gap-4"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    border: '1px solid var(--accent)',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 shrink-0" style={{ color: 'var(--accent)' }} />
                    <div>
                      <p className="text-sm font-bold">
                        صفحة {formatNum(instantMatches.pageNumber)} من المصحف الشريف
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        انتقال مباشر برقم الصفحة
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPage(instantMatches.pageNumber!);
                      onClose();
                    }}
                    className="tv-focusable px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-fg)',
                    }}
                  >
                    فتح الصفحة
                  </button>
                </div>
              )}

              {directAyahMatch && (
                <div
                  className="rounded-xl p-4"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--accent)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-2 text-xs">
                    <span className="font-bold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
                      <Hash className="w-3.5 h-3.5" />
                      {directAyahMatch.surah.name} · الآية{' '}
                      {formatNum(directAyahMatch.numberInSurah)} · صفحة{' '}
                      {formatNum(directAyahMatch.page)}
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>{directAyahMatch.reason}</span>
                  </div>
                  <p className="font-quran text-xl leading-loose mb-3">{directAyahMatch.text}</p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToAyah(directAyahMatch.page, directAyahMatch.number, false);
                        onClose();
                      }}
                      className="tv-focusable px-4 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-fg)',
                      }}
                    >
                      الانتقال للآية
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToAyah(directAyahMatch.page, directAyahMatch.number, true);
                        onClose();
                      }}
                      className="tv-focusable inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>عرض التفسير</span>
                    </button>
                  </div>
                </div>
              )}

              {instantMatches.matchedSurahs.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {instantMatches.matchedSurahs.map((s) => (
                    <button
                      key={s.number}
                      type="button"
                      onClick={() => {
                        onSelectPage(s.startPage);
                        onClose();
                      }}
                      className="tv-focusable flex items-center justify-between gap-3 p-3.5 rounded-xl text-right cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <div>
                        <p className="font-quran text-lg font-bold" style={{ color: 'var(--accent)' }}>
                          {s.name}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} ·{' '}
                          {formatNum(s.numberOfAyahs)} آية
                        </p>
                      </div>
                      <span
                        className="px-3 py-1.5 rounded-lg text-xs font-medium tabular-nums shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        صفحة {formatNum(s.startPage)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && (
            <div
              className="p-4 rounded-xl text-sm"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              {error}
            </div>
          )}

          {summary && !loading && (
            <div
              className="p-4 rounded-xl text-sm leading-relaxed"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              {summary}
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center py-10">
              <div
                className="w-7 h-7 rounded-full border-2 border-t-transparent animate-spin"
                style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
              />
            </div>
          )}

          {!loading &&
            searchedOnce &&
            results.length === 0 &&
            instantMatches.pageNumber === null &&
            instantMatches.matchedSurahs.length === 0 &&
            !directAyahMatch &&
            !error && (
              <p className="text-center py-10 text-sm" style={{ color: 'var(--text-secondary)' }}>
                لم يتم العثور على نتائج مطابقة. يمكنك البحث برقم الصفحة ({formatNum(1)}-{formatNum(604)}) أو اسم السورة أو
                رقم الآية.
              </p>
            )}

          {!loading &&
            results.map((match) => (
              <div
                key={match.number}
                className="rounded-xl p-4 transition-colors"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
                  <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                    {match.surah.name} · الآية {formatNum(match.numberInSurah)} · صفحة{' '}
                    {formatNum(match.page)}
                  </span>
                  {match.reason && (
                    <span style={{ color: 'var(--text-secondary)' }}>{match.reason}</span>
                  )}
                </div>

                <p className="font-quran text-xl leading-loose mb-3">{match.text}</p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToAyah(match.page, match.number, false);
                      onClose();
                    }}
                    className="tv-focusable px-4 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-fg)',
                    }}
                  >
                    الانتقال للآية في المصحف
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToAyah(match.page, match.number, true);
                      onClose();
                    }}
                    className="tv-focusable inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>فتح التفسير</span>
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

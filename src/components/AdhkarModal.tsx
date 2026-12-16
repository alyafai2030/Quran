import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BookHeart,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  ADHKAR_CATEGORIES,
  type AdhkarCategory,
  type DhikrItem,
  TASBIH_PHRASES,
} from '../data/adhkarData';
import { useNumeralFormat } from '../context/NumeralContext';

type ViewMode = 'adhkar' | 'tasbih' | 'favorites';

interface AdhkarModalProps {
  open: boolean;
  autoAdhkarEnabled: boolean;
  onToggleAutoAdhkar: () => void;
  onShowToast: (msg: string) => void;
  onClose: () => void;
}

const ADHKAR_STORAGE = {
  favorites: 'alnoor_adhkar_favorites_v1',
  tasbihTotal: 'alnoor_tasbih_total_v1',
  fontSize: 'alnoor_adhkar_font_size_v1',
};

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

const AYAH_TOKEN_RE = /(\[\[ayah:\d+\]\])/g;
const STRAY_MARK_RE = /\s*[\u060C\u06D6-\u06DC\u06DD\u06DE\u06DF-\u06ED]/g;

function sanitizeDhikrSegment(segment: string): string {
  return segment.replace(STRAY_MARK_RE, '');
}

function formatDhikrForCopy(
  rawText: string,
  formatNum: (n: number) => string
): string {
  return rawText
    .replace(STRAY_MARK_RE, '')
    .replace(/\[\[ayah:(\d+)\]\]/g, (_, num) => `(${formatNum(Number(num))})`)
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const DhikrAyahBadge: React.FC<{ label: string }> = ({ label }) => {
  const charCount = label.length;
  const digitFontSize =
    charCount >= 3 ? '0.40em' : charCount === 2 ? '0.48em' : '0.56em';

  return (
    <span
      className="relative inline-flex items-center justify-center align-middle mx-1 select-none"
      style={{
        width: '1.46em',
        height: '1.46em',
        fontSize: '0.72em',
        verticalAlign: 'middle',
        color: 'var(--accent)',
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 40 40"
        className="absolute inset-0 w-full h-full pointer-events-none"
        fill="none"
      >
        <circle
          cx="20"
          cy="20"
          r="16.5"
          stroke="currentColor"
          strokeWidth="1.7"
          fill="var(--accent-soft)"
        />
        <circle
          cx="20"
          cy="20"
          r="12.5"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
      </svg>
      <span
        className="relative z-10 font-ui font-bold leading-none tabular-nums tracking-tight whitespace-nowrap pt-[0.04em]"
        style={{ fontSize: digitFontSize, color: 'var(--text-primary)' }}
      >
        {label}
      </span>
    </span>
  );
};

export const AdhkarModal: React.FC<AdhkarModalProps> = ({
  open,
  autoAdhkarEnabled,
  onToggleAutoAdhkar,
  onShowToast,
  onClose,
}) => {
  const { formatNum } = useNumeralFormat();

  const [viewMode, setViewMode] = useState<ViewMode>('adhkar');
  const [activeCategoryId, setActiveCategoryId] = useState<string>(ADHKAR_CATEGORIES[0].id);
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  // Remaining count per dhikr id for current session
  const [remainingMap, setRemainingMap] = useState<Record<string, number>>({});

  // Favorites & font size persisted
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(ADHKAR_STORAGE.favorites, [])
  );
  const [dhikrFontSize, setDhikrFontSize] = useState<number>(() => {
    const saved = readJsonStorage<number>(ADHKAR_STORAGE.fontSize, 24);
    return Math.max(16, Math.min(44, Number(saved) || 24));
  });

  // Electronic Tasbih State
  const [selectedTasbihId, setSelectedTasbihId] = useState<string>(TASBIH_PHRASES[0].id);
  const [tasbihTarget, setTasbihTarget] = useState<number>(33);
  const [tasbihCount, setTasbihCount] = useState<number>(0);
  const [tasbihCycles, setTasbihCycles] = useState<number>(0);
  const [tasbihTotal, setTasbihTotal] = useState<number>(() =>
    readJsonStorage<number>(ADHKAR_STORAGE.tasbihTotal, 0)
  );

  const autoAdvanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    writeJsonStorage(ADHKAR_STORAGE.favorites, favoriteIds);
  }, [favoriteIds]);

  useEffect(() => {
    writeJsonStorage(ADHKAR_STORAGE.fontSize, dhikrFontSize);
  }, [dhikrFontSize]);

  useEffect(() => {
    writeJsonStorage(ADHKAR_STORAGE.tasbihTotal, tasbihTotal);
  }, [tasbihTotal]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  const activeCategory: AdhkarCategory = useMemo(
    () =>
      ADHKAR_CATEGORIES.find((c) => c.id === activeCategoryId) || ADHKAR_CATEGORIES[0],
    [activeCategoryId]
  );

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const favoriteItems = useMemo(() => {
    const list: Array<{ categoryTitle: string; item: DhikrItem }> = [];
    for (const cat of ADHKAR_CATEGORIES) {
      for (const item of cat.items) {
        if (favoriteSet.has(item.id)) {
          list.push({ categoryTitle: cat.title, item });
        }
      }
    }
    return list;
  }, [favoriteSet]);

  // Active list of items in single-page reader (either category adhkar or favorites)
  const activeList: Array<{ categoryTitle: string; item: DhikrItem }> = useMemo(() => {
    if (viewMode === 'favorites') {
      return favoriteItems;
    }
    return activeCategory.items.map((item) => ({
      categoryTitle: activeCategory.title,
      item,
    }));
  }, [viewMode, favoriteItems, activeCategory]);

  // Clamp index when switching lists
  const safeIndex =
    activeList.length === 0 ? 0 : Math.min(currentIndex, activeList.length - 1);
  const currentEntry = activeList[safeIndex] || null;

  if (!open) return null;

  const getRemaining = (item: DhikrItem) =>
    remainingMap[item.id] !== undefined ? remainingMap[item.id] : item.count;

  const handleSelectCategory = (catId: string) => {
    if (autoAdvanceTimerRef.current) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setViewMode('adhkar');
    setActiveCategoryId(catId);
    setCurrentIndex(0);
  };

  const handleTapCurrentDhikr = (item: DhikrItem) => {
    const current = getRemaining(item);
    if (current <= 0) {
      if (safeIndex + 1 < activeList.length) {
        setCurrentIndex(safeIndex + 1);
      }
      return;
    }

    const next = current - 1;
    setRemainingMap((prev) => ({ ...prev, [item.id]: next }));

    if (next === 0) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(28);
      }
      if (safeIndex + 1 < activeList.length) {
        if (autoAdvanceTimerRef.current) {
          window.clearTimeout(autoAdvanceTimerRef.current);
        }
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          setCurrentIndex((idx) =>
            idx + 1 < activeList.length ? idx + 1 : idx
          );
          autoAdvanceTimerRef.current = null;
        }, 260);
      } else {
        onShowToast('تم إتمام أذكار هذا القسم بحمد الله');
      }
    }
  };

  const handleResetActiveList = () => {
    if (autoAdvanceTimerRef.current) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setRemainingMap((prev) => {
      const next = { ...prev };
      for (const entry of activeList) {
        next[entry.item.id] = entry.item.count;
      }
      return next;
    });
    setCurrentIndex(0);
    onShowToast('تمت إعادة ضبط العدادات');
  };

  const handleToggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  };

  const handleCopyDhikr = async (text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(formatDhikrForCopy(text, formatNum));
      onShowToast('تم نسخ الذكر');
    } catch {
      onShowToast('تعذر النسخ التلقائي');
    }
  };

  const currentTasbih =
    TASBIH_PHRASES.find((p) => p.id === selectedTasbihId) || TASBIH_PHRASES[0];

  const handleTasbihTap = () => {
    setTasbihTotal((t) => t + 1);
    setTasbihCount((prev) => {
      const next = prev + 1;
      if (tasbihTarget > 0 && next >= tasbihTarget) {
        setTasbihCycles((c) => c + 1);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([30, 30, 30]);
        }
        return 0;
      }
      return next;
    });
  };

  const tasbihProgressPct =
    tasbihTarget > 0 ? Math.min(100, Math.round((tasbihCount / tasbihTarget) * 100)) : 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="أذكار المسلم وحصن المسلم"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 md:p-6"
      onClick={onClose}
    >
      <div
        dir="rtl"
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Single-Interface Header */}
        <div
          className="px-4 sm:px-6 pt-4 pb-3 shrink-0 space-y-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border-hairline)',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <BookHeart className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-adhkar text-base sm:text-lg font-bold truncate">
                  أذكار المسلم · حصن المسلم
                </h2>
                <p className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                  اضغط على الذكر للعد والانتقال التلقائي للذكر التالي
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleAutoAdhkar}
                title="تفعيل أو إيقاف الأذكار التلقائية أثناء القراءة"
                className="tv-focusable inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: autoAdhkarEnabled
                    ? 'var(--accent-soft)'
                    : 'var(--bg-elevated)',
                  color: autoAdhkarEnabled ? 'var(--accent)' : 'var(--text-secondary)',
                  border: autoAdhkarEnabled
                    ? '1px solid var(--accent)'
                    : '1px solid var(--border-hairline)',
                }}
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  تلقائي: {autoAdhkarEnabled ? 'مفعل' : 'متوقف'}
                </span>
              </button>

              <div
                className="inline-flex items-center rounded-xl overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setDhikrFontSize((s) => Math.max(16, s - 2))}
                  aria-label="تصغير خط الأذكار"
                  title="تصغير الخط"
                  className="tv-focusable p-2 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 text-xs tabular-nums font-semibold">
                  {formatNum(dhikrFontSize)}
                </span>
                <button
                  type="button"
                  onClick={() => setDhikrFontSize((s) => Math.min(44, s + 2))}
                  aria-label="تكبير خط الأذكار"
                  title="تكبير الخط"
                  className="tv-focusable p-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق الأذكار"
                className="tv-focusable p-2 rounded-xl cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Unified Single-Row Category + Tasbih + Favorites Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {ADHKAR_CATEGORIES.map((cat) => {
              const active = viewMode === 'adhkar' && activeCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className="tv-focusable px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'var(--bg-elevated)',
                    color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  {cat.title}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setViewMode('tasbih');
              }}
              className="tv-focusable px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor:
                  viewMode === 'tasbih' ? 'var(--accent)' : 'var(--bg-elevated)',
                color:
                  viewMode === 'tasbih' ? 'var(--accent-fg)' : 'var(--text-secondary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              السبحة الإلكترونية
            </button>

            <button
              type="button"
              onClick={() => {
                setViewMode('favorites');
                setCurrentIndex(0);
              }}
              className="tv-focusable px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor:
                  viewMode === 'favorites' ? 'var(--accent)' : 'var(--bg-elevated)',
                color:
                  viewMode === 'favorites' ? 'var(--accent-fg)' : 'var(--text-secondary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              المفضلة ({formatNum(favoriteItems.length)})
            </button>
          </div>
        </div>

        {/* Unified Single-Screen Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col justify-between gap-4">
          {viewMode === 'tasbih' ? (
            <div className="max-w-xl mx-auto w-full space-y-4 my-auto">
              <div className="flex flex-wrap justify-center gap-1.5">
                {TASBIH_PHRASES.map((phrase) => {
                  const active = phrase.id === currentTasbih.id;
                  return (
                    <button
                      key={phrase.id}
                      type="button"
                      onClick={() => {
                        setSelectedTasbihId(phrase.id);
                        setTasbihTarget(phrase.defaultTarget);
                        setTasbihCount(0);
                      }}
                      className="tv-focusable px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: active
                          ? 'var(--accent-soft)'
                          : 'var(--bg-elevated)',
                        color: active ? 'var(--accent)' : 'var(--text-primary)',
                        border: active
                          ? '1.5px solid var(--accent)'
                          : '1px solid var(--border-hairline)',
                      }}
                    >
                      {phrase.text}
                    </button>
                  );
                })}
              </div>

              <div
                className="rounded-2xl p-5 flex flex-col items-center text-center space-y-4"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <p
                  className="font-adhkar font-semibold leading-relaxed"
                  style={{ fontSize: `${Math.max(22, dhikrFontSize + 2)}px` }}
                >
                  {currentTasbih.text}
                </p>
                <p className="text-xs max-w-md" style={{ color: 'var(--text-secondary)' }}>
                  {currentTasbih.fadl}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {[33, 99, 100, 0].map((targetVal) => {
                    const active = tasbihTarget === targetVal;
                    return (
                      <button
                        key={targetVal}
                        type="button"
                        onClick={() => {
                          setTasbihTarget(targetVal);
                          setTasbihCount(0);
                        }}
                        className="tv-focusable px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                          color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        {targetVal === 0 ? 'مفتوح' : `هدف ${formatNum(targetVal)}`}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleTasbihTap}
                  className="tv-focusable relative w-40 h-40 rounded-full flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform shadow-lg select-none"
                  style={{
                    background: `conic-gradient(var(--accent) ${tasbihProgressPct}%, var(--bg-surface) 0)`,
                    padding: '7px',
                  }}
                  aria-label="اضغط للتسبيح"
                >
                  <div
                    className="w-full h-full rounded-full flex flex-col items-center justify-center"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <span
                      className="text-4xl font-bold tabular-nums"
                      style={{ color: 'var(--accent)' }}
                    >
                      {formatNum(tasbihCount)}
                    </span>
                    <span className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                      {tasbihTarget > 0 ? `من ${formatNum(tasbihTarget)}` : 'اضغط للتسبيح'}
                    </span>
                  </div>
                </button>

                <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    الدورات:{' '}
                    <strong className="tabular-nums" style={{ color: 'var(--text-primary)' }}>
                      {formatNum(tasbihCycles)}
                    </strong>
                  </span>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    الإجمالي:{' '}
                    <strong className="tabular-nums" style={{ color: 'var(--accent)' }}>
                      {formatNum(tasbihTotal)}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTasbihCount(0);
                      setTasbihCycles(0);
                    }}
                    className="tv-focusable inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>تصفير</span>
                  </button>
                </div>
              </div>
            </div>
          ) : !currentEntry ? (
            <div className="my-auto text-center py-12 space-y-2">
              <Heart
                className="w-8 h-8 mx-auto opacity-40"
                style={{ color: 'var(--text-muted)' }}
              />
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                لا توجد أذكار في المفضلة بعد. اضغط على أيقونة القلب لحفظ أي ذكر هنا.
              </p>
            </div>
          ) : (
            (() => {
              const { item, categoryTitle } = currentEntry;
              const remaining = getRemaining(item);
              const done = remaining === 0;
              const completedInItem = item.count - remaining;
              const itemPct = Math.round((completedInItem / item.count) * 100);
              const isFav = favoriteSet.has(item.id);

              return (
                <div className="flex-1 flex flex-col justify-between gap-4">
                  {/* Top Progress Strip for Current Category */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold" style={{ color: 'var(--accent)' }}>
                        {categoryTitle} · الذكر {formatNum(safeIndex + 1)} من{' '}
                        {formatNum(activeList.length)}
                      </span>
                      <button
                        type="button"
                        onClick={handleResetActiveList}
                        className="tv-focusable inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>إعادة البدء</span>
                      </button>
                    </div>
                    <div
                      className="w-full h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--bg-elevated)' }}
                    >
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${Math.round(((safeIndex + 1) / activeList.length) * 100)}%`,
                          backgroundColor: 'var(--accent)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Focused Tap-to-Count Single Dhikr Card */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handleTapCurrentDhikr(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleTapCurrentDhikr(item);
                      }
                    }}
                    className="tv-focusable flex-1 flex flex-col justify-between rounded-2xl p-5 sm:p-7 cursor-pointer transition-all select-none"
                    style={{
                      backgroundColor: done
                        ? 'var(--accent-soft)'
                        : 'var(--bg-elevated)',
                      border: done
                        ? '2px solid var(--accent)'
                        : '1.5px solid var(--border-hairline)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        اضغط على الذكر للعد
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => handleToggleFavorite(item.id, e)}
                          aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                          className="tv-focusable p-2 rounded-lg cursor-pointer"
                          style={{
                            backgroundColor: isFav
                              ? 'var(--accent-soft)'
                              : 'var(--bg-surface)',
                            color: isFav ? 'var(--accent)' : 'var(--text-secondary)',
                            border: '1px solid var(--border-hairline)',
                          }}
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleCopyDhikr(item.text, e)}
                          aria-label="نسخ الذكر"
                          className="tv-focusable p-2 rounded-lg cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--border-hairline)',
                          }}
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="my-auto py-2 space-y-4">
                      <p
                        className="font-adhkar font-semibold text-center leading-loose"
                        style={{
                          fontSize: `${dhikrFontSize}px`,
                          lineHeight: 1.95,
                          color: 'var(--text-primary)',
                        }}
                      >
                        {item.text.split(AYAH_TOKEN_RE).map((part, idx) => {
                          const match = part.match(/^\[\[ayah:(\d+)\]\]$/);
                          if (match) {
                            return (
                              <DhikrAyahBadge
                                key={`ayah-${idx}-${match[1]}`}
                                label={formatNum(Number(match[1]))}
                              />
                            );
                          }
                          return (
                            <React.Fragment key={`txt-${idx}`}>
                              {sanitizeDhikrSegment(part)}
                            </React.Fragment>
                          );
                        })}
                      </p>

                      {(item.fadl || item.source) && (
                        <div
                          className="rounded-xl px-4 py-2.5 text-xs text-center space-y-1 max-w-xl mx-auto"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--border-hairline)',
                          }}
                        >
                          {item.fadl && <p>{item.fadl}</p>}
                          {item.source && (
                            <p className="text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                              {item.source}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Prominent Tap-Counter Pill/Bar */}
                    <div className="pt-4 space-y-2.5">
                      <div
                        className="w-full h-1.5 rounded-full overflow-hidden"
                        style={{ backgroundColor: 'var(--bg-surface)' }}
                      >
                        <div
                          className="h-full transition-all duration-150"
                          style={{
                            width: `${itemPct}%`,
                            backgroundColor: 'var(--accent)',
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-center">
                        <span
                          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold tabular-nums shadow-sm"
                          style={{
                            backgroundColor: 'var(--accent)',
                            color: 'var(--accent-fg)',
                          }}
                        >
                          {done ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>تم بحمد الله ({formatNum(item.count)})</span>
                            </>
                          ) : (
                            <span>
                              المتبقي {formatNum(remaining)} / {formatNum(item.count)}
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Prev / Next Navigation Footer */}
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={safeIndex === 0}
                      onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
                      className="tv-focusable inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-40"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <ChevronRight className="w-4 h-4" />
                      <span>الذكر السابق</span>
                    </button>

                    <span
                      className="text-xs font-semibold tabular-nums"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {formatNum(safeIndex + 1)} / {formatNum(activeList.length)}
                    </span>

                    <button
                      type="button"
                      disabled={safeIndex >= activeList.length - 1}
                      onClick={() =>
                        setCurrentIndex((idx) =>
                          Math.min(activeList.length - 1, idx + 1)
                        )
                      }
                      className="tv-focusable inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-40"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <span>الذكر التالي</span>
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </div>
    </div>
  );
};

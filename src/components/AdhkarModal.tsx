import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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

// Shared AudioContext for synthesizing a soft haptic vibration buzz alert
let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTransitionVibrationAlert(): void {
  // 1. Hardware haptic vibration on supported phones/tablets
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([55, 45, 75]);
    }
  } catch {
    // ignore unsupported vibration API
  }

  // 2. Audible vibration buzz cue (works on phones, iOS, desktop, and Smart TVs)
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pulses = [
      { start: 0, duration: 0.085, freqStart: 135, freqEnd: 105, peak: 0.16 },
      { start: 0.125, duration: 0.105, freqStart: 145, freqEnd: 112, peak: 0.19 },
    ];

    for (const p of pulses) {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const masterGain = ctx.createGain();

      // Low buzz base wave modulated slightly to resemble a phone vibration pulse
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(p.freqStart, now + p.start);
      osc.frequency.exponentialRampToValueAtTime(p.freqEnd, now + p.start + p.duration);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(42, now + p.start);
      lfoGain.gain.setValueAtTime(22, now + p.start);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      masterGain.gain.setValueAtTime(0.0001, now + p.start);
      masterGain.gain.linearRampToValueAtTime(p.peak, now + p.start + 0.015);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + p.start + p.duration);

      osc.connect(masterGain);
      masterGain.connect(ctx.destination);

      osc.start(now + p.start);
      lfo.start(now + p.start);
      osc.stop(now + p.start + p.duration + 0.01);
      lfo.stop(now + p.start + p.duration + 0.01);
    }
  } catch {
    // ignore Web Audio autoplay restrictions or errors
  }
}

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
    const saved = readJsonStorage<number>(ADHKAR_STORAGE.fontSize, 26);
    return Math.max(16, Math.min(46, Number(saved) || 26));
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
  const contentScrollRef = useRef<HTMLDivElement | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);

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

  // Lock background Quran page scrolling completely while Adhkar full-screen page is open
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [open]);

  // Reset scroll position to top when moving to another dhikr / category / tab
  useEffect(() => {
    if (open && contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }
  }, [open, currentIndex, activeCategoryId, viewMode]);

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

  const activeList: Array<{ categoryTitle: string; item: DhikrItem }> = useMemo(() => {
    if (viewMode === 'favorites') {
      return favoriteItems;
    }
    return activeCategory.items.map((item) => ({
      categoryTitle: activeCategory.title,
      item,
    }));
  }, [viewMode, favoriteItems, activeCategory]);

  const safeIndex =
    activeList.length === 0 ? 0 : Math.min(currentIndex, activeList.length - 1);
  const currentEntry = activeList[safeIndex] || null;

  const advanceToNextDhikr = useCallback(() => {
    if (autoAdvanceTimerRef.current) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setCurrentIndex((idx) => {
      if (idx + 1 < activeList.length) {
        playTransitionVibrationAlert();
        return idx + 1;
      }
      return idx;
    });
  }, [activeList.length]);

  if (!open || typeof document === 'undefined') return null;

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
    // Prime AudioContext directly inside the user gesture for reliable sound playback
    getAudioContext();

    const current = getRemaining(item);
    if (current <= 0) {
      if (safeIndex + 1 < activeList.length) {
        advanceToNextDhikr();
      }
      return;
    }

    const next = current - 1;
    setRemainingMap((prev) => ({ ...prev, [item.id]: next }));

    if (next === 0) {
      if (safeIndex + 1 < activeList.length) {
        if (autoAdvanceTimerRef.current) {
          window.clearTimeout(autoAdvanceTimerRef.current);
        }
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          advanceToNextDhikr();
        }, 220);
      } else {
        playTransitionVibrationAlert();
        onShowToast('تم إتمام أذكار هذا القسم بحمد الله');
      }
    }
  };

  const handleContentPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleContentClick = (e: React.MouseEvent<HTMLDivElement>, item: DhikrItem) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a')) return;

    // Ignore clicks that were actually drags/scrolls on long adhkar
    const down = pointerDownPosRef.current;
    pointerDownPosRef.current = null;
    if (down) {
      const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (dist > 10) return;
    }

    handleTapCurrentDhikr(item);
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
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }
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
    getAudioContext();
    setTasbihTotal((t) => t + 1);
    setTasbihCount((prev) => {
      const next = prev + 1;
      if (tasbihTarget > 0 && next >= tasbihTarget) {
        setTasbihCycles((c) => c + 1);
        playTransitionVibrationAlert();
        return 0;
      }
      return next;
    });
  };

  const tasbihProgressPct =
    tasbihTarget > 0 ? Math.min(100, Math.round((tasbihCount / tasbihTarget) * 100)) : 100;

  const stopEventBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const pageContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="أذكار المسلم وحصن المسلم"
      dir="rtl"
      className="fixed inset-0 z-[120] w-full h-[100dvh] flex flex-col overflow-hidden isolate overscroll-none"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
      onClick={stopEventBubble}
      onPointerDown={stopEventBubble}
      onPointerUp={stopEventBubble}
      onTouchStart={stopEventBubble}
      onTouchMove={stopEventBubble}
      onTouchEnd={stopEventBubble}
      onWheel={stopEventBubble}
    >
      {/* Full-Width Pinned Top Header */}
      <header
        className="shrink-0 w-full px-4 sm:px-6 md:px-8 pt-3.5 pb-2.5 space-y-2.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-hairline)',
        }}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2.5">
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
              <p className="text-[11px] truncate hidden sm:block" style={{ color: 'var(--text-secondary)' }}>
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
                onClick={() => setDhikrFontSize((s) => Math.min(46, s + 2))}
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

        {/* Category Tabs Row */}
        <div className="max-w-5xl mx-auto flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {ADHKAR_CATEGORIES.map((cat) => {
            const active = viewMode === 'adhkar' && activeCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className="tv-focusable px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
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
            onClick={() => setViewMode('tasbih')}
            className="tv-focusable px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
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
            className="tv-focusable px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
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
      </header>

      {/* Main Full-Page Body */}
      {viewMode === 'tasbih' ? (
        <div
          ref={contentScrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain adhkar-scrollbar px-4 sm:px-8 py-6"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          <div className="max-w-2xl mx-auto w-full min-h-full flex flex-col items-center justify-center gap-6">
            <div className="flex flex-wrap justify-center gap-2">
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
                    className="tv-focusable px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent-soft)'
                        : 'var(--bg-surface)',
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

            <div className="w-full flex flex-col items-center text-center space-y-5">
              <p
                className="font-adhkar font-semibold leading-relaxed"
                style={{ fontSize: `${Math.max(24, dhikrFontSize + 4)}px` }}
              >
                {currentTasbih.text}
              </p>
              <p className="text-sm max-w-lg" style={{ color: 'var(--text-secondary)' }}>
                {currentTasbih.fadl}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2">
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
                      className="tv-focusable px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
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
                className="tv-focusable relative w-48 h-48 rounded-full flex flex-col items-center justify-center cursor-pointer shadow-lg select-none"
                style={{
                  background: `conic-gradient(var(--accent) ${tasbihProgressPct}%, var(--bg-surface) 0)`,
                  padding: '8px',
                }}
                aria-label="اضغط للتسبيح"
              >
                <div
                  className="w-full h-full rounded-full flex flex-col items-center justify-center"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <span
                    className="text-5xl font-bold tabular-nums"
                    style={{ color: 'var(--accent)' }}
                  >
                    {formatNum(tasbihCount)}
                  </span>
                  <span className="text-xs mt-1.5" style={{ color: 'var(--text-secondary)' }}>
                    {tasbihTarget > 0 ? `من ${formatNum(tasbihTarget)}` : 'اضغط للتسبيح'}
                  </span>
                </div>
              </button>

              <div className="flex flex-wrap items-center justify-center gap-5 text-sm">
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
                  className="tv-focusable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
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
        </div>
      ) : !currentEntry ? (
        <div
          ref={contentScrollRef}
          className="flex-1 min-h-0 flex flex-col items-center justify-center px-6 text-center space-y-3"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          <Heart
            className="w-10 h-10 mx-auto opacity-40"
            style={{ color: 'var(--text-muted)' }}
          />
          <p className="text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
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
            <>
              {/* Pinned Progress Strip */}
              <div
                className="shrink-0 w-full px-4 sm:px-6 md:px-8 py-2.5"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderBottom: '1px solid var(--border-hairline)',
                }}
              >
                <div className="max-w-4xl mx-auto space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold" style={{ color: 'var(--accent)' }}>
                      {categoryTitle} · الذكر {formatNum(safeIndex + 1)} من{' '}
                      {formatNum(activeList.length)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => handleToggleFavorite(item.id, e)}
                        aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                        title={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                        className="tv-focusable p-1.5 rounded-lg cursor-pointer"
                        style={{
                          backgroundColor: isFav
                            ? 'var(--accent-soft)'
                            : 'var(--bg-surface)',
                          color: isFav ? 'var(--accent)' : 'var(--text-secondary)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleCopyDhikr(item.text, e)}
                        aria-label="نسخ الذكر"
                        title="نسخ الذكر"
                        className="tv-focusable p-1.5 rounded-lg cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleResetActiveList}
                        className="tv-focusable inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>إعادة البدء</span>
                      </button>
                    </div>
                  </div>
                  <div
                    className="w-full h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-surface)' }}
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
              </div>

              {/* Seamless Full-Page Scrollable Dhikr Area with Visible Side Scrollbar */}
              <div
                ref={contentScrollRef}
                role="button"
                tabIndex={0}
                aria-label="نص الذكر - اضغط للعد"
                onPointerDown={handleContentPointerDown}
                onClick={(e) => handleContentClick(e, item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTapCurrentDhikr(item);
                  }
                }}
                className="flex-1 min-h-0 w-full overflow-y-auto overscroll-contain adhkar-scrollbar cursor-pointer select-none focus:outline-none"
                style={{
                  backgroundColor: done ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                  touchAction: 'pan-y',
                }}
              >
                <div className="max-w-4xl mx-auto w-full min-h-full px-5 sm:px-10 md:px-14 py-6 sm:py-10 flex flex-col">
                  <div className="my-auto space-y-6">
                    <p
                      className="font-adhkar font-semibold text-center leading-loose break-words"
                      style={{
                        fontSize: `${dhikrFontSize}px`,
                        lineHeight: 2.0,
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
                        className="rounded-xl px-5 py-3 text-xs sm:text-sm text-center space-y-1 max-w-2xl mx-auto"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        {item.fadl && <p className="leading-relaxed">{item.fadl}</p>}
                        {item.source && (
                          <p
                            className="text-xs font-semibold"
                            style={{ color: 'var(--accent)' }}
                          >
                            {item.source}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Pinned Bottom Counter & Navigation Bar */}
              <footer
                className="shrink-0 w-full px-4 sm:px-6 md:px-8 pt-2.5 pb-4"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderTop: '1px solid var(--border-hairline)',
                }}
              >
                <div className="max-w-4xl mx-auto space-y-2.5">
                  <div
                    className="w-full h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-elevated)' }}
                  >
                    <div
                      className="h-full transition-all duration-150"
                      style={{
                        width: `${itemPct}%`,
                        backgroundColor: 'var(--accent)',
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:gap-4">
                    <button
                      type="button"
                      disabled={safeIndex === 0}
                      onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
                      className="tv-focusable inline-flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-40 shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <ChevronRight className="w-4 h-4" />
                      <span className="hidden sm:inline">الذكر السابق</span>
                      <span className="sm:hidden">السابق</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTapCurrentDhikr(item)}
                      className="tv-focusable flex-1 max-w-xs inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 rounded-xl text-sm font-bold tabular-nums shadow-sm cursor-pointer select-none"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-fg)',
                      }}
                    >
                      {done ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" />
                          <span>تم ({formatNum(item.count)})</span>
                        </>
                      ) : (
                        <span>
                          اضغط للعد · {formatNum(remaining)} / {formatNum(item.count)}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={safeIndex >= activeList.length - 1}
                      onClick={advanceToNextDhikr}
                      className="tv-focusable inline-flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-40 shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <span className="hidden sm:inline">الذكر التالي</span>
                      <span className="sm:hidden">التالي</span>
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </footer>
            </>
          );
        })()
      )}
    </div>
  );

  return createPortal(pageContent, document.body);
};

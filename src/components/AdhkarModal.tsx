import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Vibrate,
  Volume2,
  VolumeX,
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

type AdhkarAlertTone =
  | 'note'
  | 'vibrate'
  | 'chime'
  | 'triad'
  | 'droplet'
  | 'wood'
  | 'silent';

interface AlertToneOption {
  id: AdhkarAlertTone;
  label: string;
  subtitle: string;
}

const ALERT_TONE_OPTIONS: AlertToneOption[] = [
  {
    id: 'note',
    label: 'ملاحظة (افتراضي آيفون)',
    subtitle: 'نغمة تنبيه الملاحظات الصافية والهادئة',
  },
  {
    id: 'vibrate',
    label: 'اهتزاز فقط (بدون صوت)',
    subtitle: 'يهتز الجوال بصمت عند الانتقال للذكر التالي',
  },
  {
    id: 'chime',
    label: 'رنين ناعم',
    subtitle: 'نغمتان هادئتان متتاليتان',
  },
  {
    id: 'triad',
    label: 'تأمل هادئ',
    subtitle: 'ثلاث نغمات صاعدة لطيفة',
  },
  {
    id: 'droplet',
    label: 'قطرة ماء',
    subtitle: 'صوت قطرة ناعمة وخفيفة',
  },
  {
    id: 'wood',
    label: 'نقرة خشبية',
    subtitle: 'صوت يشبه حبات السبحة',
  },
  {
    id: 'silent',
    label: 'صامت',
    subtitle: 'بدون صوت أو اهتزاز',
  },
];

export interface AdhkarProgressState {
  categoryId: string;
  dhikrId: string;
  currentIndex: number;
  remainingCount: number;
  clientUpdatedAt: number;
}

interface AdhkarModalProps {
  open: boolean;
  syncedProgress?: AdhkarProgressState | null;
  onProgressChange?: (progress: AdhkarProgressState) => void;
  onShowToast: (msg: string) => void;
  onClose: () => void;
}

const ADHKAR_STORAGE = {
  favorites: 'alnoor_adhkar_favorites_v1',
  tasbihTotal: 'alnoor_tasbih_total_v1',
  fontSize: 'alnoor_adhkar_font_size_v1',
  alertTone: 'alnoor_adhkar_alert_tone_v1',
  vibrateWithTone: 'alnoor_adhkar_vibrate_with_tone_v1',
  progress: 'alnoor_adhkar_progress_v1',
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

// Shared AudioContext for clean low-latency transition chimes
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

function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

// Hidden iOS 17.4+/18+ Taptic Engine switch-label trigger (must be invoked inside a user gesture)
let iosHapticLabelEl: HTMLLabelElement | null = null;

function setIOSHapticLabel(el: HTMLLabelElement | null): void {
  iosHapticLabelEl = el;
}

function triggerDeviceVibration(pattern: number | number[]): void {
  // 1. Standard Web Vibration API (Android phones/tablets)
  let usedWebVibrate = false;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      usedWebVibrate = navigator.vibrate(pattern) !== false;
    }
  } catch {
    // ignore unsupported vibration API
  }

  // 2. iOS Safari 17.4+ / 18+ silent Taptic Engine haptic via <input type="checkbox" switch>
  if (!usedWebVibrate && isIOSDevice() && iosHapticLabelEl) {
    try {
      iosHapticLabelEl.click();
    } catch {
      // ignore if browser blocks synthetic label click
    }
  }
}

function playBellPartial(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine'
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

function playTransitionAlert(
  tone: AdhkarAlertTone,
  vibrateWithTone: boolean,
  skipVibration = false
): void {
  if (tone === 'silent') return;

  // Vibration-only mode: silent physical haptic only, zero sound
  if (tone === 'vibrate') {
    if (!skipVibration) {
      triggerDeviceVibration([65, 45, 90]);
    }
    return;
  }

  // Optional subtle haptic pulse paired with sound tones
  if (vibrateWithTone && !skipVibration) {
    triggerDeviceVibration(35);
  }

  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (tone === 'note') {
      // Classic iPhone "Note (Default)" inspired crisp warm bell-chime ping
      playBellPartial(ctx, 1174.66, now, 0.52, 0.2, 'sine'); // D6 fundamental
      playBellPartial(ctx, 2349.32, now, 0.28, 0.065, 'sine'); // D7 glass shimmer
      playBellPartial(ctx, 3520.0, now, 0.14, 0.025, 'sine'); // A7 soft sparkle
      playBellPartial(ctx, 587.33, now, 0.42, 0.055, 'sine'); // D5 warm body
    } else if (tone === 'chime') {
      // Soft two-note ascending chime (E5 -> B5)
      playBellPartial(ctx, 659.25, now, 0.36, 0.16, 'sine');
      playBellPartial(ctx, 1318.51, now, 0.2, 0.04, 'sine');
      playBellPartial(ctx, 987.77, now + 0.11, 0.48, 0.16, 'sine');
      playBellPartial(ctx, 1975.53, now + 0.11, 0.24, 0.045, 'sine');
    } else if (tone === 'triad') {
      // Gentle ascending harmonic triad (C5 -> E5 -> G5)
      playBellPartial(ctx, 523.25, now, 0.34, 0.14, 'sine');
      playBellPartial(ctx, 659.25, now + 0.095, 0.36, 0.14, 'sine');
      playBellPartial(ctx, 783.99, now + 0.19, 0.52, 0.15, 'sine');
      playBellPartial(ctx, 1567.98, now + 0.19, 0.24, 0.035, 'sine');
    } else if (tone === 'droplet') {
      // Calm water droplet rising sine plink
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (tone === 'wood') {
      // Subtle tasbih-bead woody click
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(165, now + 0.055);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    }
  } catch {
    // ignore Web Audio autoplay restrictions or errors
  }
}

function resolveValidAdhkarProgress(raw: AdhkarProgressState | null | undefined) {
  if (!raw) return null;
  const cat = ADHKAR_CATEGORIES.find((c) => c.id === raw.categoryId);
  if (!cat || cat.items.length === 0) return null;
  let idx = Math.max(0, Math.min(cat.items.length - 1, Math.round(raw.currentIndex || 0)));
  const foundIdx = cat.items.findIndex((i) => i.id === raw.dhikrId);
  if (foundIdx >= 0) {
    idx = foundIdx;
  }
  const item = cat.items[idx];
  const remaining = Math.max(
    0,
    Math.min(item.count, Number.isFinite(raw.remainingCount) ? Math.round(raw.remainingCount) : item.count)
  );
  return {
    categoryId: cat.id,
    dhikrId: item.id,
    currentIndex: idx,
    remainingCount: remaining,
    clientUpdatedAt: Number(raw.clientUpdatedAt) || 0,
  };
}

export const AdhkarModal: React.FC<AdhkarModalProps> = ({
  open,
  syncedProgress = null,
  onProgressChange,
  onShowToast,
  onClose,
}) => {
  const { formatNum } = useNumeralFormat();

  const initialProgress = useMemo(() => {
    const saved = readJsonStorage<AdhkarProgressState | null>(ADHKAR_STORAGE.progress, null);
    return resolveValidAdhkarProgress(saved);
  }, []);

  const [viewMode, setViewMode] = useState<ViewMode>('adhkar');
  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    initialProgress?.categoryId || ADHKAR_CATEGORIES[0].id
  );
  const [currentIndex, setCurrentIndex] = useState<number>(
    initialProgress?.currentIndex || 0
  );
  const [soundSheetOpen, setSoundSheetOpen] = useState<boolean>(false);

  // Remaining count per dhikr id for current session
  const [remainingMap, setRemainingMap] = useState<Record<string, number>>(() =>
    initialProgress
      ? { [initialProgress.dhikrId]: initialProgress.remainingCount }
      : {}
  );

  // Favorites, font size & transition alert preferences persisted
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(ADHKAR_STORAGE.favorites, [])
  );
  const [dhikrFontSize, setDhikrFontSize] = useState<number>(() => {
    const saved = readJsonStorage<number>(ADHKAR_STORAGE.fontSize, 26);
    return Math.max(16, Math.min(46, Number(saved) || 26));
  });
  const [alertTone, setAlertTone] = useState<AdhkarAlertTone>(() => {
    const saved = readJsonStorage<string>(ADHKAR_STORAGE.alertTone, 'note');
    return ALERT_TONE_OPTIONS.some((o) => o.id === saved)
      ? (saved as AdhkarAlertTone)
      : 'note';
  });
  const [vibrateWithTone, setVibrateWithTone] = useState<boolean>(() =>
    readJsonStorage<boolean>(ADHKAR_STORAGE.vibrateWithTone, true)
  );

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
  const iosSwitchInputRef = useRef<HTMLInputElement | null>(null);
  const iosSwitchLabelRef = useRef<HTMLLabelElement | null>(null);
  const lastAppliedSyncAtRef = useRef<number>(0);
  const lastSavedProgressSigRef = useRef<string>(
    initialProgress
      ? JSON.stringify([
          initialProgress.categoryId,
          initialProgress.dhikrId,
          initialProgress.currentIndex,
          initialProgress.remainingCount,
        ])
      : JSON.stringify([
          ADHKAR_CATEGORIES[0].id,
          ADHKAR_CATEGORIES[0].items[0]?.id || '',
          0,
          ADHKAR_CATEGORIES[0].items[0]?.count || 1,
        ])
  );
  const isIOS = useMemo(() => isIOSDevice(), []);

  useEffect(() => {
    const input = iosSwitchInputRef.current;
    if (input) {
      input.setAttribute('switch', '');
    }
    setIOSHapticLabel(iosSwitchLabelRef.current);
    return () => {
      setIOSHapticLabel(null);
    };
  }, [open]);

  // Apply synced Adhkar reading position received from another device
  useEffect(() => {
    const resolved = resolveValidAdhkarProgress(syncedProgress);
    if (!resolved) return;
    if (resolved.clientUpdatedAt <= lastAppliedSyncAtRef.current) return;
    lastAppliedSyncAtRef.current = resolved.clientUpdatedAt;
    lastSavedProgressSigRef.current = JSON.stringify([
      resolved.categoryId,
      resolved.dhikrId,
      resolved.currentIndex,
      resolved.remainingCount,
    ]);
    writeJsonStorage(ADHKAR_STORAGE.progress, resolved);
    setActiveCategoryId(resolved.categoryId);
    setCurrentIndex(resolved.currentIndex);
    setRemainingMap((prev) => ({
      ...prev,
      [resolved.dhikrId]: resolved.remainingCount,
    }));
  }, [syncedProgress]);

  useEffect(() => {
    writeJsonStorage(ADHKAR_STORAGE.favorites, favoriteIds);
  }, [favoriteIds]);

  useEffect(() => {
    writeJsonStorage(ADHKAR_STORAGE.fontSize, dhikrFontSize);
  }, [dhikrFontSize]);

  useEffect(() => {
    writeJsonStorage(ADHKAR_STORAGE.alertTone, alertTone);
  }, [alertTone]);

  useEffect(() => {
    writeJsonStorage(ADHKAR_STORAGE.vibrateWithTone, vibrateWithTone);
  }, [vibrateWithTone]);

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

  useEffect(() => {
    if (!open) setSoundSheetOpen(false);
  }, [open]);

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

  // Persist local Adhkar reading position and report changes for cloud sync
  useEffect(() => {
    if (viewMode !== 'adhkar' || !currentEntry) return;
    const remaining =
      remainingMap[currentEntry.item.id] !== undefined
        ? remainingMap[currentEntry.item.id]
        : currentEntry.item.count;
    const sig = JSON.stringify([
      activeCategoryId,
      currentEntry.item.id,
      safeIndex,
      remaining,
    ]);
    if (sig === lastSavedProgressSigRef.current) return;
    lastSavedProgressSigRef.current = sig;
    const progress: AdhkarProgressState = {
      categoryId: activeCategoryId,
      dhikrId: currentEntry.item.id,
      currentIndex: safeIndex,
      remainingCount: remaining,
      clientUpdatedAt: Date.now(),
    };
    writeJsonStorage(ADHKAR_STORAGE.progress, progress);
    onProgressChange?.(progress);
  }, [viewMode, activeCategoryId, currentEntry, safeIndex, remainingMap, onProgressChange]);

  const advanceToNextDhikr = useCallback(() => {
    if (autoAdvanceTimerRef.current) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setCurrentIndex((idx) => {
      if (idx + 1 < activeList.length) {
        playTransitionAlert(alertTone, vibrateWithTone);
        return idx + 1;
      }
      return idx;
    });
  }, [activeList.length, alertTone, vibrateWithTone]);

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
    // Prime AudioContext inside user gesture when using sound alerts
    if (alertTone !== 'vibrate' && alertTone !== 'silent') {
      getAudioContext();
    }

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
      // Trigger haptic synchronously inside the user tap gesture so iOS Taptic Engine can fire
      if (alertTone === 'vibrate') {
        triggerDeviceVibration([65, 45, 90]);
      } else if (alertTone !== 'silent' && vibrateWithTone) {
        triggerDeviceVibration(35);
      }

      if (safeIndex + 1 < activeList.length) {
        if (autoAdvanceTimerRef.current) {
          window.clearTimeout(autoAdvanceTimerRef.current);
        }
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          setCurrentIndex((idx) => {
            if (idx + 1 < activeList.length) {
              playTransitionAlert(alertTone, vibrateWithTone, true);
              return idx + 1;
            }
            return idx;
          });
          autoAdvanceTimerRef.current = null;
        }, 220);
      } else {
        playTransitionAlert(alertTone, vibrateWithTone, true);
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

    const down = pointerDownPosRef.current;
    pointerDownPosRef.current = null;
    if (down) {
      const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (dist > 10) return;
    }

    handleTapCurrentDhikr(item);
  };

  const handleResetActiveList = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (autoAdvanceTimerRef.current) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    if (!currentEntry) return;
    setRemainingMap((prev) => ({
      ...prev,
      [currentEntry.item.id]: currentEntry.item.count,
    }));
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }
    onShowToast('تمت إعادة عداد هذا الذكر');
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

  const handleSelectTone = (tone: AdhkarAlertTone) => {
    setAlertTone(tone);
    playTransitionAlert(tone, vibrateWithTone);
  };

  const currentTasbih =
    TASBIH_PHRASES.find((p) => p.id === selectedTasbihId) || TASBIH_PHRASES[0];

  const handleTasbihTap = () => {
    if (alertTone !== 'vibrate' && alertTone !== 'silent') {
      getAudioContext();
    }
    setTasbihTotal((t) => t + 1);
    setTasbihCount((prev) => {
      const next = prev + 1;
      if (tasbihTarget > 0 && next >= tasbihTarget) {
        setTasbihCycles((c) => c + 1);
        playTransitionAlert(alertTone, vibrateWithTone);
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

  const currentToneOption =
    ALERT_TONE_OPTIONS.find((o) => o.id === alertTone) || ALERT_TONE_OPTIONS[0];

  const AlertStatusIcon =
    alertTone === 'silent' ? VolumeX : alertTone === 'vibrate' ? Vibrate : Volume2;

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
      {/* Offscreen native iOS switch element for silent Taptic Engine haptic feedback */}
      <label
        ref={iosSwitchLabelRef}
        htmlFor="adhkar-ios-haptic-switch"
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: '-120px',
          left: '-120px',
          width: '1px',
          height: '1px',
          opacity: 0.001,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        <input
          ref={iosSwitchInputRef}
          id="adhkar-ios-haptic-switch"
          type="checkbox"
          tabIndex={-1}
          defaultChecked={false}
          onChange={() => {}}
          aria-hidden="true"
        />
      </label>

      {/* Full-Width Pinned Top Header with iOS Safe-Area Top Inset */}
      <header
        className="shrink-0 w-full pb-2.5 space-y-2.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-hairline)',
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)',
          paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 14px)',
          paddingRight: 'calc(env(safe-area-inset-right, 0px) + 14px)',
        }}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2 overflow-hidden">
          {/* Prominent Always-Visible Return to Quran Button */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="الخروج من الأذكار والعودة إلى القرآن"
              className="tv-focusable inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0 shadow-xs"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              <span>القرآن</span>
            </button>

            <h2 className="font-adhkar text-sm sm:text-lg font-bold truncate">
              أذكار المسلم
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Tone & Vibration Picker Trigger */}
            <button
              type="button"
              onClick={() => setSoundSheetOpen((v) => !v)}
              title={`تنبيه الانتقال: ${currentToneOption.label}`}
              aria-label="نغمة التنبيه والاهتزاز"
              className="tv-focusable inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-semibold cursor-pointer shrink-0"
              style={{
                backgroundColor: soundSheetOpen
                  ? 'var(--accent-soft)'
                  : 'var(--bg-elevated)',
                color: soundSheetOpen ? 'var(--accent)' : 'var(--text-primary)',
                border: soundSheetOpen
                  ? '1px solid var(--accent)'
                  : '1px solid var(--border-hairline)',
              }}
            >
              <AlertStatusIcon className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline truncate max-w-[140px]">
                {currentToneOption.label}
              </span>
            </button>

            {/* Font Size Stepper */}
            <div
              className="inline-flex items-center rounded-xl overflow-hidden shrink-0"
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
              <span className="px-1 text-xs tabular-nums font-semibold">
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
          </div>
        </div>

        {/* Inline Tone & Adhkar Settings Drawer */}
        {soundSheetOpen && (
          <div
            className="max-w-5xl mx-auto rounded-2xl p-3 space-y-2.5 shadow-sm"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--accent)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                <span className="text-xs sm:text-sm font-bold">
                  نغمة الانتقال للذكر التالي
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSoundSheetOpen(false)}
                aria-label="إغلاق خيارات النغمة"
                className="p-1.5 rounded-lg cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
              {ALERT_TONE_OPTIONS.map((opt) => {
                const active = alertTone === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectTone(opt.id)}
                    className="tv-focusable flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-right cursor-pointer"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent-soft)'
                        : 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      border: active
                        ? '1.5px solid var(--accent)'
                        : '1px solid var(--border-hairline)',
                    }}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{opt.label}</p>
                      <p
                        className="text-[10px] truncate"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {opt.subtitle}
                      </p>
                    </div>
                    {active && (
                      <Check
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--accent)' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {isIOS && alertTone === 'vibrate' && (
              <p
                className="text-[11px] leading-relaxed rounded-xl px-3 py-2"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                ملاحظة للآيفون: متصفح Safari لا يسمح بالاهتزاز المتواصل للمواقع، لذلك يتم استخدام نبضة لمسية صامتة خفيفة (iOS 17.4+ فقط مع إيقاف الصامت إن لم تعمل). لوضوح التنبيه على الآيفون يُنصح باختيار «ملاحظة (افتراضي آيفون)».
              </p>
            )}

            <div
              className="flex flex-wrap items-center justify-between gap-2 pt-2"
              style={{ borderTop: '1px solid var(--border-hairline)' }}
            >
              {alertTone !== 'vibrate' && alertTone !== 'silent' && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !vibrateWithTone;
                    setVibrateWithTone(next);
                    if (next) triggerDeviceVibration(40);
                  }}
                  className="tv-focusable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: vibrateWithTone
                      ? 'var(--accent-soft)'
                      : 'var(--bg-surface)',
                    color: vibrateWithTone ? 'var(--accent)' : 'var(--text-secondary)',
                    border: vibrateWithTone
                      ? '1px solid var(--accent)'
                      : '1px solid var(--border-hairline)',
                  }}
                >
                  <Vibrate className="w-3.5 h-3.5" />
                  <span>اهتزاز خفيف مع النغمة: {vibrateWithTone ? 'مفعل' : 'متوقف'}</span>
                </button>
              )}

            </div>
          </div>
        )}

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
          style={{
            backgroundColor: 'var(--bg-canvas)',
            paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)',
          }}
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
                className="shrink-0 w-full py-2.5"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderBottom: '1px solid var(--border-hairline)',
                  paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 14px)',
                  paddingRight: 'calc(env(safe-area-inset-right, 0px) + 14px)',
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
                        title="إعادة عداد هذا الذكر"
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

              {/* Pinned Bottom Counter & Navigation Bar with iOS Safe-Area Bottom Inset */}
              <footer
                className="shrink-0 w-full pt-2.5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderTop: '1px solid var(--border-hairline)',
                  paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 14px)',
                  paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 14px)',
                  paddingRight: 'calc(env(safe-area-inset-right, 0px) + 14px)',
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

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BookHeart,
  BookMarked,
  BookOpen,
  Bookmark,
  ChevronsDown,
  Cloud,
  Play,
  Search,
  Settings,
  Square,
  X,
} from 'lucide-react';
import type {
  AyahItem,
  BookmarkColorId,
  BookmarkItem,
  BookmarkShapeId,
  FrameColorId,
  FrameStyle,
  MushafMode,
  MushafPageData,
  NumeralStyle,
  ScrollSpeed,
  SpreadMode,
  StoppingPoint,
  SurahSummary,
  ThemeId,
  VoiceIntentResult,
} from './types/quran';
import {
  BOOKMARK_COLOR_OPTIONS,
  BOOKMARK_SHAPE_OPTIONS,
  formatDigits,
  getBookmarkColorHex,
  getScrollSpeedInfo,
  MUSHAF_MODE_OPTIONS,
  RECITER_OPTIONS,
  THEME_OPTIONS,
} from './data/quranConfig';
import { AUTO_ADHKAR_REMINDERS } from './data/adhkarData';
import { NumeralProvider } from './context/NumeralContext';
import {
  fetchAyahByRef,
  fetchMushafPage,
  fetchSurahsList,
} from './data/quranApi';
import { MushafPageView } from './components/MushafPageView';
import { TafsirPanel } from './components/TafsirPanel';
import { NavigationDrawer } from './components/NavigationDrawer';
import { AppearanceModal } from './components/AppearanceModal';
import { SmartSearchModal } from './components/SmartSearchModal';
import { BookmarksModal } from './components/BookmarksModal';
import { AdhkarModal } from './components/AdhkarModal';
import { VoiceControlOverlay } from './components/VoiceControlOverlay';
import { ScreenQuickOptions } from './components/ScreenQuickOptions';
import { TVInstallModal } from './components/TVInstallModal';
import { AccountModal } from './components/AccountModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { BookmarkMarkerIcon, OrnateAyahBadge } from './components/BookmarkMarkerIcon';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  auth,
  formatAuthErrorArabic,
  resolvePendingRedirectSignIn,
  signInWithGoogleAccount,
  signOutAccount,
} from './firebase';
import {
  deleteBookmarkFromCloud,
  ensureSubscriberDocuments,
  getDeviceLabelAr,
  getOrCreateSyncSessionId,
  getSavedDeviceKind,
  sanitizeId,
  saveBookmarkToCloud,
  saveReadingSyncToCloud,
  setSavedDeviceKind,
  subscribeBookmarks,
  subscribeReadingSync,
  type CloudReadingState,
  type DeviceKind,
} from './services/syncService';

const STORAGE_KEYS = {
  theme: 'alnoor_theme',
  mushafMode: 'alnoor_mushaf_mode_v2',
  numeralStyle: 'alnoor_numeral_style',
  frameStyle: 'alnoor_frame_style',
  frameColor: 'alnoor_frame_color_v2',
  fontSize: 'alnoor_font_size_v2',
  spreadMode: 'alnoor_spread_mode',
  scrollSpeed: 'alnoor_scroll_speed',
  reciterId: 'alnoor_reciter_id',
  tafsirEdition: 'alnoor_tafsir_edition',
  currentPage: 'alnoor_current_page',
  stoppingPoint: 'alnoor_stopping_point',
  bookmarks: 'alnoor_bookmarks',
  bookmarkShape: 'alnoor_bookmark_shape_v1',
  bookmarkColor: 'alnoor_bookmark_color_v1',
  bookmarkStylesMap: 'alnoor_bookmark_styles_v1',
  autoAdhkar: 'alnoor_auto_adhkar_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null || parsed === undefined) return fallback;
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    if (typeof fallback === 'number' && (typeof parsed !== 'number' || !Number.isFinite(parsed))) {
      return fallback;
    }
    if (typeof fallback === 'string' && typeof parsed !== 'string') return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode access errors
  }
}

export default function App() {
  // Persisted Reader Preferences
  const [theme, setTheme] = useState<ThemeId>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.theme, 'parchment');
    return THEME_OPTIONS.some((t) => t.id === saved) ? (saved as ThemeId) : 'parchment';
  });
  const [mushafMode, setMushafMode] = useState<MushafMode>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.mushafMode, 'classic');
    return MUSHAF_MODE_OPTIONS.some((m) => m.id === saved)
      ? (saved as MushafMode)
      : 'classic';
  });
  const [numeralStyle, setNumeralStyle] = useState<NumeralStyle>(() =>
    readStorage<string>(STORAGE_KEYS.numeralStyle, 'arabic') === 'english' ? 'english' : 'arabic'
  );
  const [frameStyle, setFrameStyle] = useState<FrameStyle>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.frameStyle, 'ornate');
    const valid: FrameStyle[] = [
      'none',
      'classic',
      'ornate',
      'mosaic-border',
      'navy-scroll',
      'classic-vector',
    ];
    return valid.includes(saved as FrameStyle) ? (saved as FrameStyle) : 'ornate';
  });
  const [frameColor, setFrameColor] = useState<FrameColorId>(() =>
    readStorage(STORAGE_KEYS.frameColor, 'emerald')
  );
  const [fontSize, setFontSize] = useState<number>(() => {
    const saved = readStorage<number>(STORAGE_KEYS.fontSize, 26);
    return Math.max(18, Math.min(48, Math.round(saved) || 26));
  });
  const [spreadMode, setSpreadMode] = useState<SpreadMode>(() =>
    readStorage<number>(STORAGE_KEYS.spreadMode, 1) === 2 ? 2 : 1
  );
  const [scrollSpeed, setScrollSpeed] = useState<ScrollSpeed>(() => {
    const saved = readStorage(STORAGE_KEYS.scrollSpeed, 4);
    return Math.max(1, Math.min(10, Number(saved) || 4));
  });
  const [reciterId, setReciterId] = useState<string>(() =>
    readStorage(STORAGE_KEYS.reciterId, 'ar.alafasy')
  );
  const [tafsirEdition, setTafsirEdition] = useState<string>(() =>
    readStorage(STORAGE_KEYS.tafsirEdition, 'ar.muyassar')
  );
  const [currentPage, setCurrentPage] = useState<number>(() => {
    const saved = readStorage(STORAGE_KEYS.currentPage, 1);
    return Math.max(1, Math.min(605, Math.round(saved) || 1));
  });
  const [anchorPage, setAnchorPage] = useState<number>(() => {
    const saved = readStorage(STORAGE_KEYS.currentPage, 1);
    return Math.max(1, Math.min(605, Math.round(saved) || 1));
  });
  const [stoppingPoint, setStoppingPoint] = useState<StoppingPoint | null>(() =>
    readStorage(STORAGE_KEYS.stoppingPoint, null)
  );
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    readStorage(STORAGE_KEYS.bookmarks, [])
  );
  const [bookmarkShape, setBookmarkShape] = useState<BookmarkShapeId>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.bookmarkShape, 'ribbon');
    return BOOKMARK_SHAPE_OPTIONS.some((s) => s.id === saved)
      ? (saved as BookmarkShapeId)
      : 'ribbon';
  });
  const [bookmarkColor, setBookmarkColor] = useState<BookmarkColorId>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.bookmarkColor, 'red');
    return BOOKMARK_COLOR_OPTIONS.some((c) => c.id === saved)
      ? (saved as BookmarkColorId)
      : 'red';
  });
  const [bookmarkStylesMap, setBookmarkStylesMap] = useState<
    Record<string, { color: BookmarkColorId; shape: BookmarkShapeId }>
  >(() => readStorage(STORAGE_KEYS.bookmarkStylesMap, {}));

  // Quran Vertical Stream State
  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [loadedPages, setLoadedPages] = useState<MushafPageData[]>([]);
  const [loadingPage, setLoadingPage] = useState<boolean>(true);
  const [loadingNextInStream, setLoadingNextInStream] = useState<boolean>(false);
  const [pageError, setPageError] = useState<string | null>(null);

  // Interactive Reader State
  const [selectedAyah, setSelectedAyah] = useState<AyahItem | null>(null);
  const [tafsirOpen, setTafsirOpen] = useState<boolean>(false);
  const [autoScroll, setAutoScroll] = useState<boolean>(false);
  const [autoScrollPausedByTap, setAutoScrollPausedByTap] = useState<boolean>(false);
  const [screenOptionsOpen, setScreenOptionsOpen] = useState<boolean>(false);
  const [pendingTargetAyah, setPendingTargetAyah] = useState<{
    globalNumber: number;
    openTafsir?: boolean;
  } | null>(null);

  // Small compact popover menu (appears on tap/click anywhere on the screen)
  const [ayahSaveMenu, setAyahSaveMenu] = useState<{
    ayah: AyahItem;
    top: number;
    left: number;
  } | null>(null);

  // Audio Playback State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAyah, setPlayingAyah] = useState<AyahItem | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const autoAdvanceAfterLoadRef = useRef<boolean>(false);

  // Overlays / Modals
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [adhkarOpen, setAdhkarOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  // Subscriber Account & Cross-Device Cloud Sync State
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [accountProvisionedUid, setAccountProvisionedUid] = useState<string | null>(null);
  const [deviceKind, setDeviceKind] = useState<DeviceKind>(() => getSavedDeviceKind());
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [authRedirectError, setAuthRedirectError] = useState<string | null>(null);
  const [cloudState, setCloudState] = useState<CloudReadingState | null>(null);
  const [cloudSeedTick, setCloudSeedTick] = useState<number>(0);
  const [remoteResumeBanner, setRemoteResumeBanner] = useState<{
    page: number;
    surahName?: string;
    ayahNumber?: number;
    globalAyahNumber?: number;
    device: string;
  } | null>(null);

  const sessionIdRef = useRef<string>(getOrCreateSyncSessionId());
  const cloudDocExistsRef = useRef<boolean>(false);
  const hasAppliedInitialCloudSyncRef = useRef<string | null>(null);
  const mergedBookmarksUidRef = useRef<string | null>(null);
  const lastCloudSignatureRef = useRef<string>('');
  const suppressCloudPushUntilRef = useRef<number>(0);
  const pendingBookmarksMergeRef = useRef<BookmarkItem[] | null>(null);

  // Auto-Adhkar Floating Reminder State (inspired by RootDev Adhkar al-Muslim)
  const [autoAdhkarEnabled, setAutoAdhkarEnabled] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.autoAdhkar, false)
  );
  const [floatingDhikr, setFloatingDhikr] = useState<string | null>(null);
  const autoAdhkarIndexRef = useRef(0);

  // Drag-to-scroll & pull state refs
  const dragStateRef = useRef<{
    active: boolean;
    startY: number;
    lastY: number;
    moved: boolean;
  }>({ active: false, startY: 0, lastY: 0, moved: false });
  const suppressNextClickRef = useRef<boolean>(false);
  const suppressClicksUntilRef = useRef<number>(0);
  const autoScrollStartedAtRef = useRef<number>(0);
  const loadingStreamNextRef = useRef<boolean>(false);
  const loadingStreamPrevRef = useRef<boolean>(false);
  const prevPullCooldownRef = useRef<number>(0);

  const {
    isInstallable,
    isInstalled,
    isFullscreen,
    platform,
    install: installPWA,
    toggleFullscreen,
  } = usePWAInstall();

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  const formatNum = useCallback(
    (value: number | string) => formatDigits(value, numeralStyle),
    [numeralStyle]
  );

  // Sync theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    const themeOpt = THEME_OPTIONS.find((t) => t.id === theme);
    if (themeOpt?.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    writeStorage(STORAGE_KEYS.theme, theme);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta && themeOpt) {
      themeMeta.setAttribute('content', themeOpt.swatchBg);
    }
  }, [theme]);

  // Clean up deprecated font key from previous session if present
  useEffect(() => {
    try {
      localStorage.removeItem('alnoor_quran_font');
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.fontSize, fontSize);
  }, [fontSize]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.mushafMode, mushafMode);
  }, [mushafMode]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.numeralStyle, numeralStyle);
  }, [numeralStyle]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.frameStyle, frameStyle);
  }, [frameStyle]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.frameColor, frameColor);
  }, [frameColor]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.spreadMode, spreadMode);
  }, [spreadMode]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.scrollSpeed, scrollSpeed);
  }, [scrollSpeed]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.reciterId, reciterId);
  }, [reciterId]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.tafsirEdition, tafsirEdition);
  }, [tafsirEdition]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.currentPage, currentPage);
  }, [currentPage]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.stoppingPoint, stoppingPoint);
  }, [stoppingPoint]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.bookmarks, bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.bookmarkShape, bookmarkShape);
  }, [bookmarkShape]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.bookmarkColor, bookmarkColor);
  }, [bookmarkColor]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.bookmarkStylesMap, bookmarkStylesMap);
  }, [bookmarkStylesMap]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.autoAdhkar, autoAdhkarEnabled);
    if (!autoAdhkarEnabled) {
      setFloatingDhikr(null);
      return;
    }

    let hideTimer: number | null = null;
    const triggerReminder = () => {
      const idx = autoAdhkarIndexRef.current % AUTO_ADHKAR_REMINDERS.length;
      autoAdhkarIndexRef.current += 1;
      setFloatingDhikr(AUTO_ADHKAR_REMINDERS[idx]);
      if (hideTimer) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setFloatingDhikr(null), 7000);
    };

    const initialTimer = window.setTimeout(triggerReminder, 4000);
    const intervalId = window.setInterval(triggerReminder, 90000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, [autoAdhkarEnabled]);

  // Load 114 Surahs directory once
  useEffect(() => {
    fetchSurahsList()
      .then((list) => {
        if (Array.isArray(list)) {
          setSurahs(list);
        }
      })
      .catch(() => {
        // Non-fatal
      });
  }, []);

  // Explicit navigation helper (resets vertical stream to target page)
  const navigateToPage = useCallback((page: number) => {
    const clamped = Math.max(1, Math.min(605, page));
    setAnchorPage(clamped);
    setCurrentPage(clamped);
    setAyahSaveMenu(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  // Load anchor page(s) and seed next page right below for effortless vertical scrolling
  const loadInitialStream = useCallback(async () => {
    setLoadingPage(true);
    setPageError(null);
    setAyahSaveMenu(null);
    try {
      const includeTajweed = mushafMode === 'tajweed' || mushafMode === 'dar-marifah';
      const requests: Array<Promise<MushafPageData>> = [
        fetchMushafPage(anchorPage, reciterId, tafsirEdition, includeTajweed),
      ];

      if (spreadMode === 2 && anchorPage < 605) {
        requests.push(
          fetchMushafPage(anchorPage + 1, reciterId, tafsirEdition, includeTajweed)
        );
      }

      const initialBatch = await Promise.all(requests);
      setLoadedPages(initialBatch);

      const combined = initialBatch.flatMap((p) => p.ayahs);
      setSelectedAyah((prev) => {
        if (combined.length === 0) return prev;
        if (!prev) return combined[0] || null;
        return combined.find((a) => a.number === prev.number) || combined[0] || null;
      });
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'تعذر الاتصال بخادم المصحف');
    } finally {
      setLoadingPage(false);
    }
  }, [anchorPage, spreadMode, reciterId, tafsirEdition, mushafMode]);

  useEffect(() => {
    loadInitialStream();
  }, [loadInitialStream]);

  // Keep refs synced for scroll & auto-scroll handlers
  const loadedPagesRef = useRef<MushafPageData[]>(loadedPages);
  const currentPageRef = useRef<number>(currentPage);
  const spreadModeRef = useRef<SpreadMode>(spreadMode);
  const scrollSpeedRef = useRef<ScrollSpeed>(scrollSpeed);
  const loadingPageRef = useRef<boolean>(loadingPage);
  const autoScrollRef = useRef<boolean>(autoScroll);
  const autoScrollPausedByTapRef = useRef<boolean>(autoScrollPausedByTap);
  const anyFullOverlayOpenRef = useRef<boolean>(false);

  useEffect(() => {
    loadedPagesRef.current = loadedPages;
  }, [loadedPages]);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    spreadModeRef.current = spreadMode;
  }, [spreadMode]);

  useEffect(() => {
    scrollSpeedRef.current = scrollSpeed;
  }, [scrollSpeed]);

  useEffect(() => {
    loadingPageRef.current = loadingPage;
  }, [loadingPage]);

  useEffect(() => {
    autoScrollRef.current = autoScroll;
  }, [autoScroll]);

  useEffect(() => {
    autoScrollPausedByTapRef.current = autoScrollPausedByTap;
  }, [autoScrollPausedByTap]);

  useEffect(() => {
    const anyOverlay =
      adhkarOpen ||
      navOpen ||
      searchOpen ||
      appearanceOpen ||
      bookmarksOpen ||
      voiceOpen ||
      installOpen ||
      accountOpen ||
      tafsirOpen;
    anyFullOverlayOpenRef.current = anyOverlay;
    if (anyOverlay) {
      if (autoScrollRef.current) {
        autoScrollRef.current = false;
        setAutoScroll(false);
      }
      if (autoScrollPausedByTapRef.current) {
        autoScrollPausedByTapRef.current = false;
        setAutoScrollPausedByTap(false);
      }
    }
  }, [
    adhkarOpen,
    navOpen,
    searchOpen,
    appearanceOpen,
    bookmarksOpen,
    voiceOpen,
    installOpen,
    accountOpen,
    tafsirOpen,
  ]);

  // Append next page(s) below when scrolling down or preloading
  const appendNextStreamPage = useCallback(async () => {
    if (loadingStreamNextRef.current || loadingPageRef.current) return;
    const existing = loadedPagesRef.current;
    if (existing.length === 0) return;

    const lastPage = existing[existing.length - 1].page;
    if (lastPage >= 605) return;

    loadingStreamNextRef.current = true;
    setLoadingNextInStream(true);
    try {
      const includeTajweed = mushafMode === 'tajweed' || mushafMode === 'dar-marifah';
      const nextPagesToFetch: number[] = [lastPage + 1];
      if (spreadModeRef.current === 2 && lastPage + 2 <= 605) {
        nextPagesToFetch.push(lastPage + 2);
      }

      const fetched = await Promise.all(
        nextPagesToFetch.map((p) =>
          fetchMushafPage(p, reciterId, tafsirEdition, includeTajweed)
        )
      );

      setLoadedPages((prev) => {
        const seen = new Set(prev.map((p) => p.page));
        const additions = fetched.filter((p) => !seen.has(p.page));
        if (additions.length === 0) return prev;
        const nextList = [...prev, ...additions];
        // Keep DOM light if user scrolls through dozens of pages
        if (nextList.length > 16) {
          return nextList.slice(nextList.length - 16);
        }
        return nextList;
      });
    } catch {
      // Silently ignore; next scroll attempt will retry
    } finally {
      loadingStreamNextRef.current = false;
      setLoadingNextInStream(false);
    }
  }, [mushafMode, reciterId, tafsirEdition]);

  // Prepend previous page when pulling/scrolling up at the top of the stream
  const prependPrevStreamPage = useCallback(async () => {
    if (loadingStreamPrevRef.current || loadingPageRef.current) return;
    const existing = loadedPagesRef.current;
    if (existing.length === 0) return;

    const firstPage = existing[0].page;
    if (firstPage <= 1) return;

    const now = Date.now();
    if (now - prevPullCooldownRef.current < 700) return;
    prevPullCooldownRef.current = now;

    loadingStreamPrevRef.current = true;
    try {
      const includeTajweed = mushafMode === 'tajweed' || mushafMode === 'dar-marifah';
      const prevPagesToFetch: number[] = [];
      if (spreadModeRef.current === 2 && firstPage - 2 >= 1) {
        prevPagesToFetch.push(firstPage - 2, firstPage - 1);
      } else {
        prevPagesToFetch.push(firstPage - 1);
      }

      const fetched = await Promise.all(
        prevPagesToFetch.map((p) =>
          fetchMushafPage(p, reciterId, tafsirEdition, includeTajweed)
        )
      );

      const prevScrollHeight = document.documentElement.scrollHeight;
      setLoadedPages((prev) => {
        const seen = new Set(prev.map((p) => p.page));
        const additions = fetched.filter((p) => !seen.has(p.page));
        if (additions.length === 0) return prev;
        return [...additions, ...prev];
      });

      window.requestAnimationFrame(() => {
        const addedHeight = document.documentElement.scrollHeight - prevScrollHeight;
        if (addedHeight > 0) {
          window.scrollBy(0, Math.min(addedHeight, 260));
        }
      });
    } catch {
      // Ignore transient errors
    } finally {
      loadingStreamPrevRef.current = false;
    }
  }, [mushafMode, reciterId, tafsirEdition]);

  // Immediately load the next page right below once the initial page finishes loading
  // so that dragging/scrolling down works even when a single page fits inside a tall TV viewport
  useEffect(() => {
    if (loadingPage || loadedPages.length === 0) return;
    const expectedMin = spreadMode === 2 ? 4 : 2;
    if (loadedPages.length < expectedMin && loadedPages[loadedPages.length - 1].page < 605) {
      const timer = window.setTimeout(() => {
        appendNextStreamPage();
      }, 250);
      return () => window.clearTimeout(timer);
    }
  }, [loadingPage, loadedPages, spreadMode, appendNextStreamPage]);

  // Sync currentPage with the visible Mushaf page during manual scrolling & auto-append near bottom
  const syncVisiblePageFromScroll = useCallback(() => {
    const pageEls = document.querySelectorAll<HTMLElement>('[data-mushaf-page]');
    const anchorY = window.innerHeight * 0.35;
    let matchedPage: number | null = null;
    let closestPage: number | null = null;
    let closestDist = Infinity;

    for (const el of pageEls) {
      const rect = el.getBoundingClientRect();
      const pNum = Number(el.getAttribute('data-mushaf-page'));
      if (!pNum) continue;
      if (rect.top <= anchorY && rect.bottom >= anchorY) {
        matchedPage = pNum;
        break;
      }
      const center = (rect.top + rect.bottom) / 2;
      const dist = Math.abs(center - anchorY);
      if (dist < closestDist) {
        closestDist = dist;
        closestPage = pNum;
      }
    }

    const activePage = matchedPage ?? closestPage;
    if (activePage && activePage !== currentPageRef.current) {
      currentPageRef.current = activePage;
      setCurrentPage(activePage);
    }

    const remaining =
      document.documentElement.scrollHeight - (window.innerHeight + window.scrollY);
    if (remaining < 1100) {
      appendNextStreamPage();
    }
  }, [appendNextStreamPage]);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        syncVisiblePageFromScroll();
      });
    };

    const onWheel = (e: WheelEvent) => {
      if (anyFullOverlayOpenRef.current) return;
      if (e.deltaY < -35 && window.scrollY <= 4) {
        prependPrevStreamPage();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onWheel);
    };
  }, [syncVisiblePageFromScroll, prependPrevStreamPage]);

  // Mouse drag-to-scroll & touch top-pull support (for "سحب الشاشة الى الاسفل")
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (anyFullOverlayOpenRef.current) return;
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          'button, a, input, select, textarea, [data-ayah-save-menu="true"], [role="dialog"]'
        )
      ) {
        return;
      }
      dragStateRef.current = {
        active: true,
        startY: e.clientY,
        lastY: e.clientY,
        moved: false,
      };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (anyFullOverlayOpenRef.current) return;
      const st = dragStateRef.current;
      if (!st.active) return;
      const totalDy = e.clientY - st.startY;
      if (!st.moved && Math.abs(totalDy) > 7) {
        st.moved = true;
      }
      if (st.moved) {
        const stepDy = e.clientY - st.lastY;
        if (window.scrollY <= 2 && stepDy > 18) {
          prependPrevStreamPage();
        } else {
          window.scrollBy(0, -stepDy);
        }
        st.lastY = e.clientY;
      }
    };

    const onPointerUp = () => {
      const st = dragStateRef.current;
      if (st.active && st.moved) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 80);
      }
      st.active = false;
      st.moved = false;
    };

    let touchStartY = 0;
    let touchActive = false;
    const onTouchStart = (e: TouchEvent) => {
      if (anyFullOverlayOpenRef.current) {
        touchActive = false;
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target?.closest('[role="dialog"]')) {
        touchActive = false;
        return;
      }
      if (e.touches.length === 1) {
        touchActive = true;
        touchStartY = e.touches[0].clientY;
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!touchActive || anyFullOverlayOpenRef.current) {
        touchActive = false;
        return;
      }
      touchActive = false;
      if (e.changedTouches.length === 1) {
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (dy > 70 && window.scrollY <= 4) {
          prependPrevStreamPage();
        }
      }
    };

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [prependPrevStreamPage]);

  // Keep Smart TV / device screen awake while auto-scrolling or playing audio recitation
  useEffect(() => {
    if (!autoScroll && !isAudioPlaying) return;
    const nav = navigator as unknown as {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (!nav.wakeLock) return;

    let sentinel: { release: () => Promise<void> } | null = null;
    let active = true;
    nav.wakeLock
      .request('screen')
      .then((s) => {
        if (active) sentinel = s;
        else s.release().catch(() => {});
      })
      .catch(() => {});

    return () => {
      active = false;
      sentinel?.release().catch(() => {});
    };
  }, [autoScroll, isAudioPlaying]);

  const visibleAyahs = useMemo(
    () => loadedPages.flatMap((p) => p.ayahs),
    [loadedPages]
  );

  const currentSurahSummary = useMemo(() => {
    const activePageObj =
      loadedPages.find((p) => p.page === currentPage) || loadedPages[0];
    const activeSurahNum =
      activePageObj?.ayahs[0]?.surah.number || selectedAyah?.surah.number || null;
    if (!activeSurahNum) return null;
    return surahs.find((s) => s.number === activeSurahNum) || null;
  }, [loadedPages, currentPage, selectedAyah, surahs]);

  const enrichedBookmarks = useMemo(
    () =>
      bookmarks.map((b) => {
        const storedStyle = bookmarkStylesMap[String(b.globalAyahNumber)];
        return {
          ...b,
          color: b.color || storedStyle?.color || bookmarkColor,
          shape: b.shape || storedStyle?.shape || bookmarkShape,
        };
      }),
    [bookmarks, bookmarkStylesMap, bookmarkColor, bookmarkShape]
  );

  const bookmarkedByAyah = useMemo(() => {
    const map = new Map<number, BookmarkItem>();
    for (const b of enrichedBookmarks) {
      map.set(b.globalAyahNumber, b);
    }
    return map;
  }, [enrichedBookmarks]);

  const bookmarkedNumbers = useMemo(
    () => new Set(enrichedBookmarks.map((b) => b.globalAyahNumber)),
    [enrichedBookmarks]
  );

  const latestBookmark = useMemo(() => {
    if (enrichedBookmarks.length === 0) return null;
    return [...enrichedBookmarks].sort((a, b) => b.updatedAt - a.updatedAt)[0];
  }, [enrichedBookmarks]);

  const saveStoppingPoint = useCallback(
    (ayah: AyahItem, silent = false) => {
      const point: StoppingPoint = {
        surahNumber: ayah.surah.number,
        surahName: ayah.surah.name,
        ayahNumberInSurah: ayah.numberInSurah,
        globalAyahNumber: ayah.number,
        page: ayah.page,
        versePreview: ayah.text,
        updatedAt: Date.now(),
        device: deviceKind,
      };
      setStoppingPoint(point);
      if (!silent) {
        showToast(
          `تم حفظ موضع التوقف: ${ayah.surah.name} · الآية ${formatNum(
            ayah.numberInSurah
          )}`
        );
      }
      if (authUser && accountProvisionedUid === authUser.uid) {
        setSyncStatus('syncing');
        void saveReadingSyncToCloud(
          authUser.uid,
          {
            currentPage: ayah.page,
            lastDevice: deviceKind,
            sessionId: sessionIdRef.current,
            clientUpdatedAt: Date.now(),
            stoppingPoint: point,
            preferences: {
              theme,
              mushafMode,
              numeralStyle,
              frameStyle,
              frameColor,
              fontSize,
              spreadMode,
              scrollSpeed,
              reciterId,
              tafsirEdition,
              autoAdhkarEnabled,
            },
          },
          cloudDocExistsRef.current
        )
          .then(() => {
            cloudDocExistsRef.current = true;
            setSyncStatus('synced');
          })
          .catch(() => {
            setSyncStatus('error');
          });
      }
    },
    [
      deviceKind,
      showToast,
      formatNum,
      authUser,
      accountProvisionedUid,
      theme,
      mushafMode,
      numeralStyle,
      frameStyle,
      frameColor,
      fontSize,
      spreadMode,
      scrollSpeed,
      reciterId,
      tafsirEdition,
      autoAdhkarEnabled,
    ]
  );

  const isAyahCurrentlyVisible = useCallback(
    (globalAyahNumber: number, pageNumber?: number): boolean => {
      const selector = pageNumber
        ? `[data-mushaf-page="${pageNumber}"] [data-ayah-global="${globalAyahNumber}"]`
        : `[data-ayah-global="${globalAyahNumber}"]`;
      const els = Array.from(document.querySelectorAll<HTMLElement>(selector));
      const targets =
        els.length > 0
          ? els
          : Array.from(
              document.querySelectorAll<HTMLElement>(
                `[data-ayah-global="${globalAyahNumber}"]`
              )
            );
      return targets.some((el) => {
        const rect = el.getBoundingClientRect();
        return rect.bottom > 24 && rect.top < window.innerHeight - 24;
      });
    },
    []
  );

  const scrollAyahIntoView = useCallback(
    (globalAyahNumber: number, pageNumber?: number) => {
      window.setTimeout(() => {
        const selector = pageNumber
          ? `[data-mushaf-page="${pageNumber}"] [data-ayah-global="${globalAyahNumber}"]`
          : `[data-ayah-global="${globalAyahNumber}"]`;
        const el =
          document.querySelector(selector) ||
          document.querySelector(`[data-ayah-global="${globalAyahNumber}"]`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 120);
    },
    []
  );

  useEffect(() => {
    if (!pendingTargetAyah || visibleAyahs.length === 0) return;
    const match = visibleAyahs.find((a) => a.number === pendingTargetAyah.globalNumber);
    if (match) {
      setSelectedAyah(match);
      if (pendingTargetAyah.openTafsir) setTafsirOpen(true);
      scrollAyahIntoView(match.number, match.page);
      setPendingTargetAyah(null);
    }
  }, [pendingTargetAyah, visibleAyahs, scrollAyahIntoView]);

  // Play specific Ayah (keeps current scroll position if the ayah is already visible on screen)
  const playAyah = useCallback(
    (ayah: AyahItem) => {
      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      const src = ayah.audio || ayah.audioFallback;
      if (!src) {
        showToast('التلاوة غير متوفرة لهذه الآية حالياً');
        return;
      }

      if (audio.src !== src) {
        audio.src = src;
      }
      setPlayingAyah(ayah);
      setSelectedAyah(ayah);
      setIsAudioPlaying(true);

      if (!isAyahCurrentlyVisible(ayah.number, ayah.page)) {
        scrollAyahIntoView(ayah.number, ayah.page);
      }

      audio
        .play()
        .then(() => {
          setIsAudioPlaying(true);
        })
        .catch(() => {
          if (ayah.audioFallback && audio.src !== ayah.audioFallback) {
            audio.src = ayah.audioFallback;
            audio
              .play()
              .then(() => setIsAudioPlaying(true))
              .catch(() => setIsAudioPlaying(false));
          } else {
            setIsAudioPlaying(false);
          }
        });
    },
    [isAyahCurrentlyVisible, scrollAyahIntoView, showToast]
  );

  const pauseAudio = useCallback(() => {
    audioRef.current?.pause();
    setIsAudioPlaying(false);
    if (playingAyah) {
      saveStoppingPoint(playingAyah, true);
    }
  }, [playingAyah, saveStoppingPoint]);

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;

    const handleEnded = () => {
      if (!playingAyah || visibleAyahs.length === 0) {
        setIsAudioPlaying(false);
        return;
      }
      const idx = visibleAyahs.findIndex((a) => a.number === playingAyah.number);
      if (idx >= 0 && idx + 1 < visibleAyahs.length) {
        playAyah(visibleAyahs[idx + 1]);
      } else {
        const nextPageStart = Math.min(604, playingAyah.page + 1);
        if (playingAyah.page < 604) {
          autoAdvanceAfterLoadRef.current = true;
          navigateToPage(nextPageStart);
        } else {
          setIsAudioPlaying(false);
        }
      }
    };

    audio.addEventListener('ended', handleEnded);
    return () => {
      audio.removeEventListener('ended', handleEnded);
    };
  }, [playingAyah, visibleAyahs, playAyah, navigateToPage]);

  useEffect(() => {
    if (autoAdvanceAfterLoadRef.current && !loadingPage && visibleAyahs.length > 0) {
      autoAdvanceAfterLoadRef.current = false;
      playAyah(visibleAyahs[0]);
    }
  }, [loadingPage, visibleAyahs, playAyah]);

  useEffect(() => {
    if (isAudioPlaying && playingAyah) {
      const updated = visibleAyahs.find((a) => a.number === playingAyah.number);
      if (updated && updated.audio !== playingAyah.audio) {
        playAyah(updated);
      }
    }
  }, [visibleAyahs, isAudioPlaying, playingAyah, playAyah]);

  const handleTogglePlay = useCallback(() => {
    if (isAudioPlaying) {
      pauseAudio();
    } else if (playingAyah) {
      const match = visibleAyahs.find((a) => a.number === playingAyah.number) || visibleAyahs[0];
      if (match) playAyah(match);
    } else if (selectedAyah) {
      playAyah(selectedAyah);
    } else if (visibleAyahs[0]) {
      playAyah(visibleAyahs[0]);
    }
  }, [isAudioPlaying, pauseAudio, playingAyah, visibleAyahs, selectedAyah, playAyah]);

  const handleNextAyah = useCallback(() => {
    const active = playingAyah || selectedAyah;
    if (!active || visibleAyahs.length === 0) return;
    const idx = visibleAyahs.findIndex((a) => a.number === active.number);
    if (idx >= 0 && idx + 1 < visibleAyahs.length) {
      const next = visibleAyahs[idx + 1];
      setSelectedAyah(next);
      scrollAyahIntoView(next.number);
      if (isAudioPlaying) playAyah(next);
    } else if (currentPage + spreadMode <= 604) {
      navigateToPage(currentPage + spreadMode);
    }
  }, [
    playingAyah,
    selectedAyah,
    visibleAyahs,
    isAudioPlaying,
    playAyah,
    scrollAyahIntoView,
    currentPage,
    spreadMode,
    navigateToPage,
  ]);

  const handlePrevAyah = useCallback(() => {
    const active = playingAyah || selectedAyah;
    if (!active || visibleAyahs.length === 0) return;
    const idx = visibleAyahs.findIndex((a) => a.number === active.number);
    if (idx > 0) {
      const prev = visibleAyahs[idx - 1];
      setSelectedAyah(prev);
      scrollAyahIntoView(prev.number);
      if (isAudioPlaying) playAyah(prev);
    } else if (currentPage - spreadMode >= 1) {
      navigateToPage(currentPage - spreadMode);
    }
  }, [
    playingAyah,
    selectedAyah,
    visibleAyahs,
    isAudioPlaying,
    playAyah,
    scrollAyahIntoView,
    currentPage,
    spreadMode,
    navigateToPage,
  ]);

  const handleNextPage = useCallback(() => {
    navigateToPage(Math.min(605, currentPage + spreadMode));
  }, [currentPage, spreadMode, navigateToPage]);

  const handlePrevPage = useCallback(() => {
    navigateToPage(Math.max(1, currentPage - spreadMode));
  }, [currentPage, spreadMode, navigateToPage]);

  // Find exact or nearest Ayah to a screen Y position on the visible page
  const findNearestAyahForPoint = useCallback(
    (clientY: number, targetEl?: HTMLElement | null): AyahItem | null => {
      if (visibleAyahs.length === 0) return null;

      // 1. If the tap landed directly on an ayah element, use that exact ayah
      const directAyahEl = targetEl?.closest<HTMLElement>('[data-ayah-global]');
      const pageContainer = targetEl?.closest<HTMLElement>('[data-mushaf-page]');
      const tappedPageNum = pageContainer
        ? Number(pageContainer.getAttribute('data-mushaf-page'))
        : null;

      if (directAyahEl) {
        const num = Number(directAyahEl.getAttribute('data-ayah-global'));
        const exactMatch =
          (tappedPageNum
            ? visibleAyahs.find((a) => a.number === num && a.page === tappedPageNum)
            : undefined) || visibleAyahs.find((a) => a.number === num);
        if (exactMatch) return exactMatch;
      }

      // 2. Otherwise search ayah elements inside the tapped page first (or visible viewport)
      const scopedEls = pageContainer
        ? Array.from(pageContainer.querySelectorAll<HTMLElement>('[data-ayah-global]'))
        : Array.from(document.querySelectorAll<HTMLElement>('[data-ayah-global]'));
      const allAyahEls =
        scopedEls.length > 0
          ? scopedEls
          : Array.from(document.querySelectorAll<HTMLElement>('[data-ayah-global]'));

      let bestEl: HTMLElement | null = null;
      let bestDist = Infinity;

      for (const el of allAyahEls) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
        const centerY = (rect.top + rect.bottom) / 2;
        const dist =
          clientY >= rect.top && clientY <= rect.bottom ? 0 : Math.abs(centerY - clientY);
        if (dist < bestDist) {
          bestDist = dist;
          bestEl = el;
        }
      }

      if (!bestEl && allAyahEls.length > 0) {
        for (const el of allAyahEls) {
          const rect = el.getBoundingClientRect();
          const centerY = (rect.top + rect.bottom) / 2;
          const dist = Math.abs(centerY - clientY);
          if (dist < bestDist) {
            bestDist = dist;
            bestEl = el;
          }
        }
      }

      if (bestEl) {
        const num = Number(bestEl.getAttribute('data-ayah-global'));
        const elPage = Number(
          bestEl.closest<HTMLElement>('[data-mushaf-page]')?.getAttribute('data-mushaf-page')
        );
        const match =
          (elPage
            ? visibleAyahs.find((a) => a.number === num && a.page === elPage)
            : undefined) || visibleAyahs.find((a) => a.number === num);
        if (match) return match;
      }

      const fallbackPage = tappedPageNum || currentPageRef.current;
      return (
        visibleAyahs.find((a) => a.page === fallbackPage) ||
        selectedAyah ||
        visibleAyahs[0]
      );
    },
    [visibleAyahs, selectedAyah]
  );

  const handleSetColoredBookmark = useCallback(
    (
      ayah: AyahItem,
      colorId: BookmarkColorId = bookmarkColor,
      shapeId: BookmarkShapeId = bookmarkShape,
      toggleIfSameColor = true
    ) => {
      const existing = bookmarkedByAyah.get(ayah.number);
      if (existing && toggleIfSameColor && existing.color === colorId && existing.shape === shapeId) {
        setBookmarks((prev) => prev.filter((b) => b.globalAyahNumber !== ayah.number));
        setBookmarkStylesMap((prev) => {
          const next = { ...prev };
          delete next[String(ayah.number)];
          return next;
        });
        if (authUser && accountProvisionedUid === authUser.uid) {
          void deleteBookmarkFromCloud(authUser.uid, existing.id).catch(() => {});
        }
        showToast('تمت إزالة الفاصلة المرجعية');
        return;
      }

      // Only one bookmark is allowed per color: find any previous bookmark(s) with the same color
      const previousSameColor = enrichedBookmarks.filter(
        (b) => b.globalAyahNumber !== ayah.number && b.color === colorId
      );
      const removedAyahNumbers = new Set(previousSameColor.map((b) => b.globalAyahNumber));
      const removedBookmarkIds = new Set(previousSameColor.map((b) => b.id));

      const item: BookmarkItem = {
        id: existing?.id || `ayah_${ayah.number}`,
        surahNumber: ayah.surah.number,
        surahName: ayah.surah.name,
        ayahNumberInSurah: ayah.numberInSurah,
        globalAyahNumber: ayah.number,
        page: ayah.page,
        versePreview: ayah.text,
        updatedAt: Date.now(),
        device: deviceKind,
        color: colorId,
        shape: shapeId,
      };

      setBookmarkStylesMap((prev) => {
        const next = { ...prev };
        removedAyahNumbers.forEach((num) => {
          delete next[String(num)];
        });
        next[String(ayah.number)] = { color: colorId, shape: shapeId };
        return next;
      });

      setBookmarks((prev) => {
        const filtered = prev.filter(
          (b) =>
            b.globalAyahNumber !== ayah.number &&
            !removedAyahNumbers.has(b.globalAyahNumber) &&
            !removedBookmarkIds.has(b.id)
        );
        return [item, ...filtered];
      });

      if (authUser && accountProvisionedUid === authUser.uid) {
        previousSameColor.forEach((prevItem) => {
          void deleteBookmarkFromCloud(authUser.uid, prevItem.id).catch(() => {});
        });
        void saveBookmarkToCloud(authUser.uid, item).catch(() => {});
      }

      const colorLabel = BOOKMARK_COLOR_OPTIONS.find((c) => c.id === colorId)?.name || '';
      if (previousSameColor.length > 0) {
        showToast(
          `تم نقل فاصلة (${colorLabel}) إلى ${ayah.surah.name} · الآية ${formatNum(
            ayah.numberInSurah
          )}`
        );
      } else {
        showToast(
          existing
            ? `تم تحديث الفاصلة للآية ${formatNum(ayah.numberInSurah)}`
            : `تمت إضافة الفاصلة للآية ${formatNum(ayah.numberInSurah)}`
        );
      }
    },
    [
      bookmarkColor,
      bookmarkShape,
      bookmarkedByAyah,
      enrichedBookmarks,
      authUser,
      accountProvisionedUid,
      deviceKind,
      showToast,
      formatNum,
    ]
  );

  const handleReplaceBookmark = useCallback(
    (oldBookmark: BookmarkItem, newAyah: AyahItem) => {
      const nextColor = oldBookmark.color || bookmarkColor;
      const nextShape = oldBookmark.shape || bookmarkShape;

      const sameColorOthers = enrichedBookmarks.filter(
        (b) =>
          b.id !== oldBookmark.id &&
          b.globalAyahNumber !== oldBookmark.globalAyahNumber &&
          b.globalAyahNumber !== newAyah.number &&
          b.color === nextColor
      );
      const removedAyahNumbers = new Set(sameColorOthers.map((b) => b.globalAyahNumber));
      const removedBookmarkIds = new Set(sameColorOthers.map((b) => b.id));

      const replacement: BookmarkItem = {
        id: `ayah_${newAyah.number}`,
        surahNumber: newAyah.surah.number,
        surahName: newAyah.surah.name,
        ayahNumberInSurah: newAyah.numberInSurah,
        globalAyahNumber: newAyah.number,
        page: newAyah.page,
        versePreview: newAyah.text,
        updatedAt: Date.now(),
        device: deviceKind,
        color: nextColor,
        shape: nextShape,
      };

      setBookmarkStylesMap((prev) => {
        const next = { ...prev };
        delete next[String(oldBookmark.globalAyahNumber)];
        removedAyahNumbers.forEach((num) => {
          delete next[String(num)];
        });
        next[String(newAyah.number)] = { color: nextColor, shape: nextShape };
        return next;
      });

      setBookmarks((prev) => [
        replacement,
        ...prev.filter(
          (b) =>
            b.id !== oldBookmark.id &&
            b.globalAyahNumber !== oldBookmark.globalAyahNumber &&
            b.globalAyahNumber !== newAyah.number &&
            !removedAyahNumbers.has(b.globalAyahNumber) &&
            !removedBookmarkIds.has(b.id)
        ),
      ]);

      if (authUser && accountProvisionedUid === authUser.uid) {
        if (oldBookmark.globalAyahNumber !== newAyah.number) {
          void deleteBookmarkFromCloud(authUser.uid, oldBookmark.id).catch(() => {});
        }
        sameColorOthers.forEach((other) => {
          void deleteBookmarkFromCloud(authUser.uid, other.id).catch(() => {});
        });
        void saveBookmarkToCloud(authUser.uid, replacement).catch(() => {});
      }

      showToast(
        `تم نقل الفاصلة إلى ${newAyah.surah.name} · الآية ${formatNum(
          newAyah.numberInSurah
        )}`
      );
    },
    [
      bookmarkColor,
      bookmarkShape,
      enrichedBookmarks,
      deviceKind,
      authUser,
      accountProvisionedUid,
      showToast,
      formatNum,
    ]
  );

  const handleToggleBookmark = useCallback(
    (ayah: AyahItem) => {
      handleSetColoredBookmark(ayah, bookmarkColor, bookmarkShape, true);
    },
    [handleSetColoredBookmark, bookmarkColor, bookmarkShape]
  );

  const openCompactMenuAtPosition = useCallback((ayah: AyahItem, clientX = 0, clientY = 0) => {
    setSelectedAyah(ayah);
    const menuWidth = 316;
    const menuHeight = 440;
    const safeTop = 64;
    const x = clientX > 0 ? clientX : window.innerWidth / 2;
    const y = clientY > 0 ? clientY : window.innerHeight / 2;

    const left = Math.max(
      12,
      Math.min(window.innerWidth - menuWidth - 12, x - menuWidth / 2)
    );
    const top =
      y + menuHeight + 16 > window.innerHeight
        ? Math.max(safeTop, window.innerHeight - menuHeight - 20)
        : Math.max(safeTop, y + 10);

    setAyahSaveMenu({ ayah, top, left });
  }, []);

  const resumeAutoScrollFromTap = useCallback(() => {
    suppressClicksUntilRef.current = Date.now() + 260;
    autoScrollStartedAtRef.current = Date.now();
    autoScrollPausedByTapRef.current = false;
    setAutoScrollPausedByTap(false);
    setAyahSaveMenu(null);
    autoScrollRef.current = true;
    setAutoScroll(true);
    showToast('تم استئناف التمرير التلقائي');
  }, [showToast]);

  // Open the compact Fasilah / quick actions sheet near click coordinates
  const openCompactMenuAt = useCallback(
    (ayah: AyahItem, clientX: number, clientY: number, autoSaveOnNumber = false) => {
      if (
        autoScrollRef.current ||
        suppressNextClickRef.current ||
        Date.now() < suppressClicksUntilRef.current
      ) {
        return;
      }
      if (autoScrollPausedByTapRef.current) {
        resumeAutoScrollFromTap();
        return;
      }

      if (autoSaveOnNumber && !bookmarkedByAyah.has(ayah.number)) {
        handleSetColoredBookmark(ayah, bookmarkColor, bookmarkShape, false);
      }

      openCompactMenuAtPosition(ayah, clientX, clientY);
    },
    [
      resumeAutoScrollFromTap,
      openCompactMenuAtPosition,
      bookmarkedByAyah,
      handleSetColoredBookmark,
      bookmarkColor,
      bookmarkShape,
    ]
  );

  const handleResumeStoppingPoint = useCallback(() => {
    if (!stoppingPoint) {
      showToast('لا توجد نقطة توقف محفوظة بعد');
      return;
    }
    setRemoteResumeBanner(null);
    navigateToPage(stoppingPoint.page);
    setPendingTargetAyah({
      globalNumber: stoppingPoint.globalAyahNumber,
      openTafsir: false,
    });
    showToast(
      `تمت العودة إلى ${stoppingPoint.surahName} · الآية ${formatNum(
        stoppingPoint.ayahNumberInSurah
      )}`
    );
  }, [stoppingPoint, navigateToPage, showToast, formatNum]);

  const handleJumpToAyah = useCallback(
    (page: number, globalAyahNumber: number, openTafsir = false) => {
      navigateToPage(page);
      setPendingTargetAyah({ globalNumber: globalAyahNumber, openTafsir });
    },
    [navigateToPage]
  );

  const buildSyncSignature = useCallback(
    (state: {
      page: number;
      sp: StoppingPoint | null;
      t: ThemeId;
      mm: MushafMode;
      ns: NumeralStyle;
      fs: FrameStyle;
      fc: FrameColorId;
      fz: number;
      sm: SpreadMode;
      ss: ScrollSpeed;
      rId: string;
      te: string;
      aa: boolean;
      dev: DeviceKind;
    }) =>
      JSON.stringify([
        state.page,
        state.sp?.globalAyahNumber ?? 0,
        state.sp?.page ?? 0,
        state.sp?.updatedAt ?? 0,
        state.t,
        state.mm,
        state.ns,
        state.fs,
        state.fc,
        state.fz,
        state.sm,
        state.ss,
        state.rId,
        state.te,
        state.aa,
        state.dev,
      ]),
    []
  );

  const handleChangeDeviceKind = useCallback(
    (nextKind: DeviceKind) => {
      setDeviceKind(nextKind);
      setSavedDeviceKind(nextKind);
      if (authUser) {
        void ensureSubscriberDocuments(authUser, nextKind).catch(() => {});
      }
    },
    [authUser]
  );

  const provisionSubscriberAccount = useCallback(
    async (user: User, kind: DeviceKind): Promise<boolean> => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        await ensureSubscriberDocuments(user, kind);
        setAccountProvisionedUid(user.uid);
        setSyncStatus('synced');
        return true;
      } catch (err) {
        const raw = err instanceof Error ? err.message : String(err || '');
        if (raw.includes('permission-denied') || raw.includes('insufficient permissions')) {
          setSyncError(
            'تعذر تفعيل مساحة المزامنة السحابية لهذا الحساب. تأكد من التحقق من البريد في حساب Google ثم أعد المحاولة.'
          );
        } else {
          setSyncError(
            'تعذر الاتصال بقاعدة بيانات المزامنة. تحقق من اتصال الإنترنت ثم اضغط «إعادة محاولة المزامنة».'
          );
        }
        setSyncStatus('error');
        return false;
      }
    },
    []
  );

  // Firebase Auth listener, redirect resolution & Master-Gate root document provisioning
  useEffect(() => {
    let active = true;

    void resolvePendingRedirectSignIn().then(({ user: redirectUser, error }) => {
      if (!active) return;
      if (error) {
        setAuthRedirectError(formatAuthErrorArabic(error));
        setAccountOpen(true);
      } else if (redirectUser) {
        setAuthRedirectError(null);
        showToast('تم تسجيل الدخول وتفعيل المزامنة السحابية');
      }
    });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        setAccountProvisionedUid(null);
        setCloudState(null);
        setRemoteResumeBanner(null);
        setSyncStatus('idle');
        setSyncError(null);
        cloudDocExistsRef.current = false;
        hasAppliedInitialCloudSyncRef.current = null;
        mergedBookmarksUidRef.current = null;
        lastCloudSignatureRef.current = '';
        return;
      }

      setAuthRedirectError(null);
      await provisionSubscriberAccount(user, getSavedDeviceKind());
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [provisionSubscriberAccount, showToast]);

  // Subscribe to real-time cloud reading progress & bookmarks once account doc is ready
  const bookmarksRef = useRef<BookmarkItem[]>(bookmarks);
  useEffect(() => {
    bookmarksRef.current = bookmarks;
  }, [bookmarks]);

  useEffect(() => {
    if (!authReady || !authUser || accountProvisionedUid !== authUser.uid) {
      return;
    }

    const uid = authUser.uid;

    const unsubReading = subscribeReadingSync(
      uid,
      (remote) => {
        if (!remote) {
          cloudDocExistsRef.current = false;
          if (hasAppliedInitialCloudSyncRef.current !== uid) {
            hasAppliedInitialCloudSyncRef.current = uid;
            setCloudSeedTick((n) => n + 1);
          }
          return;
        }

        cloudDocExistsRef.current = true;
        setCloudState(remote);
        setSyncStatus('synced');

        const isInitialForUser = hasAppliedInitialCloudSyncRef.current !== uid;
        const isFromOtherDevice =
          Boolean(remote.sessionId) && remote.sessionId !== sessionIdRef.current;

        const targetSp = remote.stoppingPoint;
        const preferStoppingPoint = Boolean(
          targetSp &&
            (targetSp.page === remote.currentPage ||
              targetSp.updatedAt >= remote.clientUpdatedAt - 15000)
        );
        const targetPage =
          preferStoppingPoint && targetSp ? targetSp.page : remote.currentPage;

        if (isInitialForUser) {
          hasAppliedInitialCloudSyncRef.current = uid;
          suppressCloudPushUntilRef.current = Date.now() + 2600;

          if (THEME_OPTIONS.some((t) => t.id === remote.preferences.theme)) {
            setTheme(remote.preferences.theme);
          }
          setMushafMode(remote.preferences.mushafMode);
          setNumeralStyle(remote.preferences.numeralStyle);
          setFrameStyle(remote.preferences.frameStyle);
          setFrameColor(remote.preferences.frameColor);
          setFontSize(remote.preferences.fontSize);
          setSpreadMode(remote.preferences.spreadMode);
          setScrollSpeed(remote.preferences.scrollSpeed);
          setReciterId(remote.preferences.reciterId);
          setTafsirEdition(remote.preferences.tafsirEdition);
          setAutoAdhkarEnabled(remote.preferences.autoAdhkarEnabled);

          if (targetSp) {
            setStoppingPoint(targetSp);
          }

          lastCloudSignatureRef.current = buildSyncSignature({
            page: targetPage,
            sp: targetSp,
            t: remote.preferences.theme,
            mm: remote.preferences.mushafMode,
            ns: remote.preferences.numeralStyle,
            fs: remote.preferences.frameStyle,
            fc: remote.preferences.frameColor,
            fz: remote.preferences.fontSize,
            sm: remote.preferences.spreadMode,
            ss: remote.preferences.scrollSpeed,
            rId: remote.preferences.reciterId,
            te: remote.preferences.tafsirEdition,
            aa: remote.preferences.autoAdhkarEnabled,
            dev: getSavedDeviceKind(),
          });

          if (targetPage >= 1 && targetPage <= 605) {
            if (targetPage !== currentPageRef.current || preferStoppingPoint) {
              navigateToPage(targetPage);
              if (preferStoppingPoint && targetSp?.globalAyahNumber) {
                setPendingTargetAyah({
                  globalNumber: targetSp.globalAyahNumber,
                  openTafsir: false,
                });
              }
              showToast(
                `تم استكمال القراءة من ${getDeviceLabelAr(remote.lastDevice)} · صفحة ${formatNum(
                  targetPage
                )}`
              );
            }
          }
        } else if (isFromOtherDevice) {
          suppressCloudPushUntilRef.current = Date.now() + 2200;
          if (targetSp) {
            setStoppingPoint(targetSp);
          }
          if (targetPage >= 1 && targetPage <= 605 && targetPage !== currentPageRef.current) {
            setRemoteResumeBanner({
              page: targetPage,
              surahName: preferStoppingPoint ? targetSp?.surahName : undefined,
              ayahNumber: preferStoppingPoint ? targetSp?.ayahNumberInSurah : undefined,
              globalAyahNumber: preferStoppingPoint ? targetSp?.globalAyahNumber : undefined,
              device: remote.lastDevice,
            });
            showToast(
              `تم الحفظ على ${getDeviceLabelAr(remote.lastDevice)} · صفحة ${formatNum(targetPage)}`
            );
          }
        }
      },
      () => {
        setSyncStatus('error');
      }
    );

    const unsubBookmarks = subscribeBookmarks(
      uid,
      (cloudBookmarks) => {
        if (mergedBookmarksUidRef.current !== uid) {
          mergedBookmarksUidRef.current = uid;
          const cloudAyahs = new Set(cloudBookmarks.map((b) => b.globalAyahNumber));
          const localOnly = bookmarksRef.current
            .filter((b) => !cloudAyahs.has(b.globalAyahNumber))
            .slice(0, 20);
          if (localOnly.length > 0) {
            pendingBookmarksMergeRef.current = localOnly;
          }
        }
        if (cloudBookmarks.length > 0 || !pendingBookmarksMergeRef.current) {
          setBookmarks(cloudBookmarks);
        }
      },
      () => {
        setSyncStatus('error');
      }
    );

    return () => {
      unsubReading();
      unsubBookmarks();
    };
  }, [
    authReady,
    authUser,
    accountProvisionedUid,
    buildSyncSignature,
    navigateToPage,
    showToast,
    formatNum,
  ]);

  // Seed brand-new account or merge initial local bookmarks outside onSnapshot
  useEffect(() => {
    if (!authReady || !authUser || accountProvisionedUid !== authUser.uid) return;
    if (cloudSeedTick === 0) return;

    const payload = {
      currentPage: currentPageRef.current,
      lastDevice: deviceKind,
      sessionId: sessionIdRef.current,
      clientUpdatedAt: Date.now(),
      stoppingPoint,
      preferences: {
        theme,
        mushafMode,
        numeralStyle,
        frameStyle,
        frameColor,
        fontSize,
        spreadMode,
        scrollSpeed,
        reciterId,
        tafsirEdition,
        autoAdhkarEnabled,
      },
    };
    void saveReadingSyncToCloud(authUser.uid, payload, false)
      .then(() => {
        cloudDocExistsRef.current = true;
        setSyncStatus('synced');
      })
      .catch(() => {
        setSyncStatus('error');
      });
  }, [
    cloudSeedTick,
    authReady,
    authUser,
    accountProvisionedUid,
    deviceKind,
    stoppingPoint,
    theme,
    mushafMode,
    numeralStyle,
    frameStyle,
    frameColor,
    fontSize,
    spreadMode,
    scrollSpeed,
    reciterId,
    tafsirEdition,
    autoAdhkarEnabled,
  ]);

  useEffect(() => {
    if (!authReady || !authUser || accountProvisionedUid !== authUser.uid) return;
    const toUpload = pendingBookmarksMergeRef.current;
    if (!toUpload || toUpload.length === 0) return;
    pendingBookmarksMergeRef.current = null;
    void Promise.all(
      toUpload.map((b) =>
        saveBookmarkToCloud(authUser.uid, {
          ...b,
          id: sanitizeId(b.id || `ayah_${b.globalAyahNumber}`, 64),
        })
      )
    ).catch(() => {});
  }, [authReady, authUser, accountProvisionedUid, bookmarks]);

  // Debounced automatic cloud sync when reading page or preferences change
  useEffect(() => {
    if (!authReady || !authUser || accountProvisionedUid !== authUser.uid) return;
    if (hasAppliedInitialCloudSyncRef.current !== authUser.uid) return;

    const sig = buildSyncSignature({
      page: currentPage,
      sp: stoppingPoint,
      t: theme,
      mm: mushafMode,
      ns: numeralStyle,
      fs: frameStyle,
      fc: frameColor,
      fz: fontSize,
      sm: spreadMode,
      ss: scrollSpeed,
      rId: reciterId,
      te: tafsirEdition,
      aa: autoAdhkarEnabled,
      dev: deviceKind,
    });

    if (Date.now() < suppressCloudPushUntilRef.current) {
      lastCloudSignatureRef.current = sig;
      return;
    }

    if (sig === lastCloudSignatureRef.current) return;

    const timer = window.setTimeout(() => {
      setSyncStatus('syncing');
      void saveReadingSyncToCloud(
        authUser.uid,
        {
          currentPage,
          lastDevice: deviceKind,
          sessionId: sessionIdRef.current,
          clientUpdatedAt: Date.now(),
          stoppingPoint,
          preferences: {
            theme,
            mushafMode,
            numeralStyle,
            frameStyle,
            frameColor,
            fontSize,
            spreadMode,
            scrollSpeed,
            reciterId,
            tafsirEdition,
            autoAdhkarEnabled,
          },
        },
        cloudDocExistsRef.current
      )
        .then(() => {
          cloudDocExistsRef.current = true;
          lastCloudSignatureRef.current = sig;
          setSyncStatus('synced');
        })
        .catch(() => {
          setSyncStatus('error');
        });
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [
    authReady,
    authUser,
    accountProvisionedUid,
    currentPage,
    stoppingPoint,
    theme,
    mushafMode,
    numeralStyle,
    frameStyle,
    frameColor,
    fontSize,
    spreadMode,
    scrollSpeed,
    reciterId,
    tafsirEdition,
    autoAdhkarEnabled,
    deviceKind,
    buildSyncSignature,
  ]);

  const handleSaveCurrentCloudPosition = useCallback(async () => {
    if (!authUser) return;
    if (accountProvisionedUid !== authUser.uid) {
      const ok = await provisionSubscriberAccount(authUser, deviceKind);
      if (!ok) return;
    }
    const anchorAyah =
      playingAyah ||
      selectedAyah ||
      visibleAyahs.find((a) => a.page === currentPageRef.current) ||
      visibleAyahs[0];
    if (anchorAyah) {
      saveStoppingPoint(anchorAyah, false);
      return;
    }
    setSyncStatus('syncing');
    await saveReadingSyncToCloud(
      authUser.uid,
      {
        currentPage: currentPageRef.current,
        lastDevice: deviceKind,
        sessionId: sessionIdRef.current,
        clientUpdatedAt: Date.now(),
        stoppingPoint,
        preferences: {
          theme,
          mushafMode,
          numeralStyle,
          frameStyle,
          frameColor,
          fontSize,
          spreadMode,
          scrollSpeed,
          reciterId,
          tafsirEdition,
          autoAdhkarEnabled,
        },
      },
      cloudDocExistsRef.current
    );
    cloudDocExistsRef.current = true;
    setSyncStatus('synced');
    showToast(`تم حفظ الصفحة ${formatNum(currentPageRef.current)} في حسابك`);
  }, [
    authUser,
    accountProvisionedUid,
    provisionSubscriberAccount,
    playingAyah,
    selectedAyah,
    visibleAyahs,
    saveStoppingPoint,
    deviceKind,
    stoppingPoint,
    theme,
    mushafMode,
    numeralStyle,
    frameStyle,
    frameColor,
    fontSize,
    spreadMode,
    scrollSpeed,
    reciterId,
    tafsirEdition,
    autoAdhkarEnabled,
    showToast,
    formatNum,
  ]);

  const handleResumeCloudPosition = useCallback(() => {
    const sp = cloudState?.stoppingPoint ?? stoppingPoint;
    const targetPage = sp?.page ?? cloudState?.currentPage ?? currentPageRef.current;
    setRemoteResumeBanner(null);
    navigateToPage(targetPage);
    if (sp?.globalAyahNumber) {
      setPendingTargetAyah({ globalNumber: sp.globalAyahNumber, openTafsir: false });
    }
    showToast(`تم الانتقال إلى الصفحة ${formatNum(targetPage)}`);
  }, [cloudState, stoppingPoint, navigateToPage, showToast, formatNum]);

  // Continuous Silent Multi-Page Auto-Scroll over loadedPages
  useEffect(() => {
    if (!autoScroll) return;

    autoScrollStartedAtRef.current = Date.now();
    setAyahSaveMenu(null);
    let stopped = false;
    let rafId = 0;
    let lastTime = performance.now();
    let fraction = 0;

    const tick = (now: number) => {
      if (stopped) return;
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (!loadingPageRef.current || loadedPagesRef.current.length > 0) {
        const { pxPerSecond } = getScrollSpeedInfo(scrollSpeedRef.current);
        const delta = pxPerSecond * dt + fraction;
        const whole = Math.floor(delta);
        fraction = delta - whole;

        if (whole > 0) {
          window.scrollBy(0, whole);
        }

        const remaining =
          document.documentElement.scrollHeight - (window.innerHeight + window.scrollY);
        const lastLoadedPage =
          loadedPagesRef.current[loadedPagesRef.current.length - 1]?.page ??
          currentPageRef.current;

        if (remaining < 1400 && lastLoadedPage < 605) {
          appendNextStreamPage();
        }

        if (remaining <= 2 && lastLoadedPage >= 605 && !loadingStreamNextRef.current) {
          stopped = true;
          autoScrollRef.current = false;
          autoScrollPausedByTapRef.current = false;
          setAutoScrollPausedByTap(false);
          setAutoScroll(false);
          showToast('تم الوصول إلى نهاية المصحف الشريف');
          return;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    const stopFromUserTap = (clientY: number, target: HTMLElement | null) => {
      if (stopped) return;
      // Ignore the tail of the tap that just started/resumed auto-scroll
      if (Date.now() - autoScrollStartedAtRef.current < 180) return;
      if (target?.closest('[data-autoscroll-control="true"], [role="dialog"]')) {
        return;
      }

      stopped = true;
      autoScrollRef.current = false;
      autoScrollPausedByTapRef.current = true;
      setAutoScrollPausedByTap(true);
      suppressClicksUntilRef.current = Date.now() + 360;

      syncVisiblePageFromScroll();

      const nearest = findNearestAyahForPoint(clientY, target);
      const anchorPageNum =
        Number(
          target
            ?.closest<HTMLElement>('[data-mushaf-page]')
            ?.getAttribute('data-mushaf-page')
        ) ||
        nearest?.page ||
        currentPageRef.current;

      setAutoScroll(false);
      if (anchorPageNum && anchorPageNum !== currentPageRef.current) {
        currentPageRef.current = anchorPageNum;
        setCurrentPage(anchorPageNum);
      }
      if (nearest) {
        setSelectedAyah(nearest);
      }
      showToast('تم إيقاف التمرير التلقائي');
    };

    // Listen on both pointerdown and touchstart so iPhone Safari always stops immediately
    const handlePointerStop = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-autoscroll-control="true"], [role="dialog"]')) {
        return;
      }
      if (Date.now() - autoScrollStartedAtRef.current < 180) return;
      stopFromUserTap(e.clientY, target);
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    };

    const handleTouchStop = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-autoscroll-control="true"], [role="dialog"]')) {
        return;
      }
      if (Date.now() - autoScrollStartedAtRef.current < 180) return;
      const touchY = e.touches[0]?.clientY ?? 0;
      stopFromUserTap(touchY, target);
    };

    window.addEventListener('pointerdown', handlePointerStop, { capture: true });
    window.addEventListener('touchstart', handleTouchStop, { capture: true, passive: true });

    return () => {
      stopped = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointerdown', handlePointerStop, { capture: true });
      window.removeEventListener('touchstart', handleTouchStop, { capture: true });
    };
  }, [
    autoScroll,
    appendNextStreamPage,
    syncVisiblePageFromScroll,
    findNearestAyahForPoint,
    showToast,
  ]);

  // Tapping the screen resumes auto-scroll if paused by tap, otherwise opens the compact menu
  const handleScreenAreaClick = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (
        autoScroll ||
        autoScrollRef.current ||
        suppressNextClickRef.current ||
        Date.now() < suppressClicksUntilRef.current
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (
        target.closest(
          'button, a, select, input, textarea, [data-screen-ui="true"], [data-ayah-save-menu="true"], [role="dialog"]'
        )
      ) {
        return;
      }

      if (autoScrollPausedByTapRef.current) {
        resumeAutoScrollFromTap();
        return;
      }

      // If the small menu is already open and user clicks empty space outside an ayah, close it
      if (ayahSaveMenu && !target.closest('[data-ayah-global]')) {
        setAyahSaveMenu(null);
        return;
      }

      const nearest = findNearestAyahForPoint(e.clientY, target);
      if (nearest) {
        openCompactMenuAt(nearest, e.clientX, e.clientY, false);
      } else if (currentPageRef.current === 605) {
        setScreenOptionsOpen(true);
      }
    },
    [
      autoScroll,
      ayahSaveMenu,
      findNearestAyahForPoint,
      openCompactMenuAt,
      resumeAutoScrollFromTap,
    ]
  );

  // Close small menu on click inside header/modal or Escape
  useEffect(() => {
    if (!ayahSaveMenu) return;
    const closeMenu = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-ayah-save-menu="true"]')) return;
      if (target?.closest('[data-screen-ui="true"]')) {
        setAyahSaveMenu(null);
      }
    };
    const timer = window.setTimeout(() => {
      window.addEventListener('pointerdown', closeMenu);
    }, 50);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', closeMenu);
    };
  }, [ayahSaveMenu]);

  // Google TV Remote / Keyboard Navigation Shortcuts
  useEffect(() => {
    const anyModalOpen =
      navOpen ||
      searchOpen ||
      appearanceOpen ||
      bookmarksOpen ||
      adhkarOpen ||
      voiceOpen ||
      installOpen ||
      accountOpen;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.key === 'Escape' || e.key === 'BrowserBack' || (e.key === 'Backspace' && !isInput)) {
        if (ayahSaveMenu) setAyahSaveMenu(null);
        else if (screenOptionsOpen) setScreenOptionsOpen(false);
        else if (accountOpen) setAccountOpen(false);
        else if (installOpen) setInstallOpen(false);
        else if (voiceOpen) setVoiceOpen(false);
        else if (adhkarOpen) setAdhkarOpen(false);
        else if (searchOpen) setSearchOpen(false);
        else if (navOpen) setNavOpen(false);
        else if (appearanceOpen) setAppearanceOpen(false);
        else if (bookmarksOpen) setBookmarksOpen(false);
        else if (tafsirOpen) setTafsirOpen(false);
        else if (autoScroll) {
          autoScrollPausedByTapRef.current = false;
          setAutoScrollPausedByTap(false);
          setAutoScroll(false);
        } else if (autoScrollPausedByTap) {
          autoScrollPausedByTapRef.current = false;
          setAutoScrollPausedByTap(false);
          showToast('تم إنهاء وضع التمرير التلقائي');
        }
        return;
      }

      if (autoScroll && !isInput && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        autoScrollPausedByTapRef.current = true;
        setAutoScrollPausedByTap(true);
        setAutoScroll(false);
        showToast('تم إيقاف التمرير التلقائي — اضغط مرة أخرى للاستئناف');
        return;
      }

      if (
        autoScrollPausedByTap &&
        !anyModalOpen &&
        !tafsirOpen &&
        !isInput &&
        (e.key === ' ' || e.key === 'Enter')
      ) {
        e.preventDefault();
        resumeAutoScrollFromTap();
        return;
      }

      if (isInput || anyModalOpen || tafsirOpen) return;

      if (e.key === 'PageDown' || e.key === 'MediaTrackNext' || e.key === '[') {
        e.preventDefault();
        handleNextPage();
      } else if (e.key === 'PageUp' || e.key === 'MediaTrackPrevious' || e.key === ']') {
        e.preventDefault();
        handlePrevPage();
      } else if (e.key === 'MediaPlayPause' || (e.key === 'p' && !e.ctrlKey)) {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setVoiceOpen(true);
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        if (!selectedAyah && visibleAyahs[0]) setSelectedAyah(visibleAyahs[0]);
        setTafsirOpen((v) => !v);
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        const targetAyah = playingAyah || selectedAyah || visibleAyahs[0];
        if (targetAyah) saveStoppingPoint(targetAyah);
      } else if (e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        setAccountOpen(true);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setFontSize((f) => Math.min(40, f + 2));
      } else if (e.key === '-') {
        e.preventDefault();
        setFontSize((f) => Math.max(18, f - 2));
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (target?.getAttribute('data-tv-ayah') === 'true') {
          const allAyahEls = Array.from(
            document.querySelectorAll<HTMLElement>('[data-tv-ayah="true"]')
          );
          const idx = allAyahEls.indexOf(target);
          if (idx !== -1) {
            const nextIdx = e.key === 'ArrowDown' ? idx + 1 : idx - 1;
            if (nextIdx >= 0 && nextIdx < allAyahEls.length) {
              e.preventDefault();
              allAyahEls[nextIdx].focus();
            }
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    navOpen,
    searchOpen,
    appearanceOpen,
    bookmarksOpen,
    adhkarOpen,
    voiceOpen,
    installOpen,
    accountOpen,
    tafsirOpen,
    autoScroll,
    autoScrollPausedByTap,
    resumeAutoScrollFromTap,
    ayahSaveMenu,
    screenOptionsOpen,
    handleNextPage,
    handlePrevPage,
    handleTogglePlay,
    toggleFullscreen,
    playingAyah,
    selectedAyah,
    visibleAyahs,
    saveStoppingPoint,
    showToast,
  ]);

  // Execute Voice Command Intent
  const executeVoiceIntent = useCallback(
    async (intent: VoiceIntentResult) => {
      if (intent.spokenFeedback) {
        showToast(intent.spokenFeedback);
      }

      switch (intent.action) {
        case 'navigate_surah': {
          if (intent.surahNumber && intent.surahNumber >= 1 && intent.surahNumber <= 114) {
            if (intent.ayahNumber && intent.ayahNumber >= 1) {
              try {
                const ayah = await fetchAyahByRef(`${intent.surahNumber}:${intent.ayahNumber}`);
                if (ayah?.page) {
                  handleJumpToAyah(ayah.page, ayah.number, false);
                  return;
                }
              } catch {
                // fallback
              }
            }
            const surah = surahs.find((s) => s.number === intent.surahNumber);
            if (surah) {
              navigateToPage(surah.startPage);
            }
          }
          break;
        }
        case 'navigate_page': {
          if (intent.pageNumber) {
            navigateToPage(intent.pageNumber);
          }
          break;
        }
        case 'play_audio': {
          if (!isAudioPlaying) handleTogglePlay();
          break;
        }
        case 'pause_audio': {
          if (isAudioPlaying) pauseAudio();
          break;
        }
        case 'next_page':
          handleNextPage();
          break;
        case 'prev_page':
          handlePrevPage();
          break;
        case 'next_ayah':
          handleNextAyah();
          break;
        case 'prev_ayah':
          handlePrevAyah();
          break;
        case 'open_tafsir':
          if (!selectedAyah && visibleAyahs[0]) setSelectedAyah(visibleAyahs[0]);
          setTafsirOpen(true);
          break;
        case 'open_adhkar':
          setAdhkarOpen(true);
          break;
        case 'close_tafsir':
          setTafsirOpen(false);
          break;
        case 'set_theme':
          if (intent.theme && THEME_OPTIONS.some((t) => t.id === intent.theme)) {
            setTheme(intent.theme);
          }
          break;
        case 'font_increase':
          setFontSize((f) => Math.min(48, f + 4));
          break;
        case 'font_decrease':
          setFontSize((f) => Math.max(22, f - 4));
          break;
        case 'set_spread':
          if (intent.spread === 1 || intent.spread === 2) {
            setSpreadMode(intent.spread);
          }
          break;
        case 'autoscroll_start':
          autoScrollPausedByTapRef.current = false;
          setAutoScrollPausedByTap(false);
          setAutoScroll(true);
          break;
        case 'autoscroll_stop':
          autoScrollPausedByTapRef.current = false;
          setAutoScrollPausedByTap(false);
          setAutoScroll(false);
          break;
        case 'bookmark_save': {
          const targetAyah = playingAyah || selectedAyah || visibleAyahs[0];
          if (targetAyah) saveStoppingPoint(targetAyah);
          break;
        }
        case 'bookmark_resume':
          handleResumeStoppingPoint();
          break;
        case 'change_reciter':
          if (intent.reciterId && RECITER_OPTIONS.some((r) => r.id === intent.reciterId)) {
            setReciterId(intent.reciterId);
          }
          break;
        case 'search':
          if (intent.searchQuery) {
            setSearchInitialQuery(intent.searchQuery);
            setSearchOpen(true);
          }
          break;
        default:
          break;
      }
    },
    [
      showToast,
      surahs,
      handleJumpToAyah,
      navigateToPage,
      isAudioPlaying,
      handleTogglePlay,
      pauseAudio,
      handleNextPage,
      handlePrevPage,
      handleNextAyah,
      handlePrevAyah,
      selectedAyah,
      visibleAyahs,
      playingAyah,
      saveStoppingPoint,
      handleResumeStoppingPoint,
    ]
  );

  // Pair pages into 2-page spreads when spreadMode === 2
  const pageRows = useMemo(() => {
    if (spreadMode === 1) {
      return loadedPages.map((p) => [p]);
    }
    const rows: MushafPageData[][] = [];
    for (let i = 0; i < loadedPages.length; i += 2) {
      const pair = [loadedPages[i]];
      if (loadedPages[i + 1]) pair.push(loadedPages[i + 1]);
      rows.push(pair);
    }
    return rows;
  }, [loadedPages, spreadMode]);

  const speedInfo = getScrollSpeedInfo(scrollSpeed);
  const isDarkTheme = THEME_OPTIONS.find((t) => t.id === theme)?.isDark ?? false;

  const highlightedAyahNumber =
    ayahSaveMenu?.ayah.number ?? (tafsirOpen ? selectedAyah?.number ?? null : null);

  return (
    <NumeralProvider numeralStyle={numeralStyle}>
      <div className="min-h-screen flex flex-col select-none md:select-text" onClick={handleScreenAreaClick}>
        {/* Subtle Corner Account / Cloud Sync Trigger (Always below iOS safe area) */}
        {!autoScroll && (
          <div
            className="fixed z-30 flex items-center gap-1.5"
            style={{
              top: 'calc(env(safe-area-inset-top, 0px) + 12px)',
              left: 'calc(env(safe-area-inset-left, 0px) + 12px)',
            }}
            data-screen-ui="true"
          >
            <button
              type="button"
              data-screen-ui="true"
              onClick={(e) => {
                e.stopPropagation();
                autoScrollPausedByTapRef.current = false;
                setAutoScrollPausedByTap(false);
                setAyahSaveMenu(null);
                setAccountOpen(true);
              }}
              aria-label="حساب المشترك والمزامنة"
              className="tv-focusable inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold shadow-sm backdrop-blur-md cursor-pointer transition-opacity opacity-85 hover:opacity-100"
              style={{
                backgroundColor: authUser ? 'var(--accent-soft)' : 'var(--bg-surface)',
                color: authUser ? 'var(--accent)' : 'var(--text-primary)',
                border: authUser
                  ? '1px solid var(--accent)'
                  : '1px solid var(--border-hairline)',
              }}
            >
              <Cloud className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
              <span className="hidden sm:inline">
                {authUser
                  ? syncStatus === 'error'
                    ? 'حسابي (تعذر المزامنة)'
                    : 'حسابي · متصل'
                  : 'تسجيل الدخول للمزامنة'}
              </span>
              <span className="sm:hidden">{authUser ? 'حسابي' : 'الحساب'}</span>
            </button>
          </div>
        )}

        {/* Compact Bottom Control Bar ONLY when Auto-Scroll is Paused by Tap */}
        {!autoScroll && autoScrollPausedByTap && (
          <div
            dir="rtl"
            data-screen-ui="true"
            data-autoscroll-control="true"
            className="fixed left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-3 py-2 rounded-2xl shadow-2xl backdrop-blur-md max-w-[94vw]"
            style={{
              bottom: 'calc(env(safe-area-inset-bottom, 0px) + 18px)',
              backgroundColor: 'var(--bg-surface)',
              border: '1.5px solid var(--accent)',
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                resumeAutoScrollFromTap();
              }}
              className="tv-focusable inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>استئناف التمرير</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                autoScrollPausedByTapRef.current = false;
                setAutoScrollPausedByTap(false);
                suppressClicksUntilRef.current = 0;
                const targetAyah =
                  selectedAyah ||
                  visibleAyahs.find((a) => a.page === currentPageRef.current) ||
                  visibleAyahs[0];
                if (targetAyah) {
                  openCompactMenuAtPosition(targetAyah, window.innerWidth / 2, window.innerHeight / 2);
                } else {
                  setAppearanceOpen(true);
                }
              }}
              className="tv-focusable inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Settings className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>القائمة والإعدادات</span>
            </button>
          </div>
        )}

        {/* Main Reading Canvas */}
        <main
          id="top"
          className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-5 md:px-8 py-5 pb-14"
        >
          {/* Live Remote Sync Banner (when another device like TV saved a new position) */}
          {!autoScroll && remoteResumeBanner && (
            <div
              data-screen-ui="true"
              className="mb-5 max-w-[780px] mx-auto rounded-xl px-5 py-3 flex flex-wrap items-center justify-between gap-4"
              style={{
                backgroundColor: 'var(--accent-soft)',
                border: '1px solid var(--accent)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Cloud className="w-5 h-5 shrink-0" style={{ color: 'var(--accent)' }} />
                <p className="text-sm truncate">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    تم الحفظ من {getDeviceLabelAr(remoteResumeBanner.device)}:{' '}
                  </span>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {remoteResumeBanner.surahName
                      ? `${remoteResumeBanner.surahName} · الآية ${formatNum(
                          remoteResumeBanner.ayahNumber || 1
                        )} · `
                      : ''}
                    صفحة {formatNum(remoteResumeBanner.page)}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const b = remoteResumeBanner;
                    setRemoteResumeBanner(null);
                    navigateToPage(b.page);
                    if (b.globalAyahNumber) {
                      setPendingTargetAyah({ globalNumber: b.globalAyahNumber, openTafsir: false });
                    }
                  }}
                  className="tv-focusable px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-fg)',
                  }}
                >
                  إكمال القراءة من هنا
                </button>
                <button
                  type="button"
                  onClick={() => setRemoteResumeBanner(null)}
                  aria-label="تجاهل"
                  className="p-1.5 rounded-lg cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Vertical Mushaf Pages Stream (Tafsir hidden from page until requested) */}
          {loadedPages.length === 0 ? (
            <div className="max-w-[780px] mx-auto">
              <MushafPageView
                pageData={null}
                loading={loadingPage}
                error={pageError}
                fontSize={fontSize}
                mushafMode={mushafMode}
                isDarkTheme={isDarkTheme}
                frameStyle={frameStyle}
                frameColor={frameColor}
                highlightedAyahNumber={highlightedAyahNumber}
                playingAyahNumber={isAudioPlaying ? playingAyah?.number ?? null : null}
                stoppingPoint={stoppingPoint}
                bookmarkedNumbers={bookmarkedNumbers}
                bookmarkedByAyah={bookmarkedByAyah}
                defaultBookmarkShape={bookmarkShape}
                defaultBookmarkColor={bookmarkColor}
                onOpenAyahMenu={openCompactMenuAt}
                onPlayFromAyah={playAyah}
                onRetry={loadInitialStream}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {pageRows.map((row, rowIdx) => (
                <div
                  key={row.map((p) => p.page).join('-')}
                  className={`grid gap-5 items-stretch ${
                    spreadMode === 2 && row.length === 2
                      ? 'grid-cols-1 xl:grid-cols-2 max-w-[1400px] mx-auto w-full'
                      : 'grid-cols-1 max-w-[780px] mx-auto w-full'
                  }`}
                >
                  {row.map((pageItem) => (
                    <MushafPageView
                      key={pageItem.page}
                      pageData={pageItem}
                      loading={false}
                      error={null}
                      fontSize={fontSize}
                      mushafMode={mushafMode}
                      isDarkTheme={isDarkTheme}
                      frameStyle={frameStyle}
                      frameColor={frameColor}
                      highlightedAyahNumber={highlightedAyahNumber}
                      playingAyahNumber={isAudioPlaying ? playingAyah?.number ?? null : null}
                      stoppingPoint={stoppingPoint}
                      bookmarkedNumbers={bookmarkedNumbers}
                      bookmarkedByAyah={bookmarkedByAyah}
                      defaultBookmarkShape={bookmarkShape}
                      defaultBookmarkColor={bookmarkColor}
                      onOpenAyahMenu={openCompactMenuAt}
                      onPlayFromAyah={playAyah}
                      onRetry={loadInitialStream}
                      continuousMode={false}
                      isFirstContinuous={rowIdx === 0}
                      isLastContinuous={rowIdx === pageRows.length - 1}
                    />
                  ))}
                </div>
              ))}

              {loadingNextInStream && (
                <div className="py-4 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
                  جاري تحميل الصفحة التالية...
                </div>
              )}
            </div>
          )}
        </main>

        {/* Centered Tafsir Modal Dialog (Only shown when explicitly requested) */}
        <TafsirPanel
          open={tafsirOpen}
          ayah={selectedAyah}
          tafsirEdition={tafsirEdition}
          onChangeTafsirEdition={setTafsirEdition}
          isPlayingThisAyah={playingAyah?.number === selectedAyah?.number}
          isAudioPlaying={isAudioPlaying}
          stoppingPoint={stoppingPoint}
          isBookmarked={selectedAyah ? bookmarkedNumbers.has(selectedAyah.number) : false}
          onPlayAyah={playAyah}
          onPauseAudio={pauseAudio}
          onSaveStoppingPoint={(a) => saveStoppingPoint(a)}
          onToggleBookmark={handleToggleBookmark}
          onPrevAyah={handlePrevAyah}
          onNextAyah={handleNextAyah}
          onClose={() => setTafsirOpen(false)}
        />

        {/* Quick Options HUD (optional, opened via Settings if needed) */}
        <ScreenQuickOptions
          open={screenOptionsOpen}
          mushafMode={mushafMode}
          onToggleMushafMode={() =>
            setMushafMode((m) => {
              const idx = MUSHAF_MODE_OPTIONS.findIndex((o) => o.id === m);
              const next = MUSHAF_MODE_OPTIONS[(idx + 1) % MUSHAF_MODE_OPTIONS.length];
              return next.id;
            })
          }
          numeralStyle={numeralStyle}
          onToggleNumeralStyle={() =>
            setNumeralStyle((n) => (n === 'arabic' ? 'english' : 'arabic'))
          }
          frameStyle={frameStyle}
          onChangeFrameStyle={setFrameStyle}
          frameColor={frameColor}
          onChangeFrameColor={setFrameColor}
          autoScroll={autoScroll}
          scrollSpeed={scrollSpeed}
          fontSize={fontSize}
          spreadMode={spreadMode}
          theme={theme}
          tafsirOpen={tafsirOpen}
          isAudioPlaying={isAudioPlaying}
          isFullscreen={isFullscreen}
          isInstalled={isInstalled}
          onToggleAutoScroll={() => {
            autoScrollPausedByTapRef.current = false;
            setAutoScrollPausedByTap(false);
            setAutoScroll((a) => !a);
          }}
          onChangeScrollSpeed={setScrollSpeed}
          onChangeFontSize={(delta) =>
            setFontSize((f) => Math.max(18, Math.min(40, f + delta)))
          }
          onToggleSpread={() => setSpreadMode((m) => (m === 1 ? 2 : 1))}
          onChangeTheme={setTheme}
          onToggleTafsir={() => {
            if (!tafsirOpen && !selectedAyah && visibleAyahs[0]) {
              setSelectedAyah(visibleAyahs[0]);
            }
            setTafsirOpen((v) => !v);
          }}
          onTogglePlay={handleTogglePlay}
          onSaveStop={() => {
            const targetAyah = selectedAyah || playingAyah || visibleAyahs[0];
            if (targetAyah) saveStoppingPoint(targetAyah);
          }}
          onToggleFullscreen={toggleFullscreen}
          onOpenInstall={() => setInstallOpen(true)}
          accountUserLabel={authUser ? authUser.displayName || authUser.email || 'متصل' : null}
          onOpenAccount={() => setAccountOpen(true)}
          onClose={() => setScreenOptionsOpen(false)}
        />

        {/* Ayah Fasilah & Quick Actions Sheet (Image 2 style) */}
        {ayahSaveMenu && (() => {
          const currentMenuBookmark = bookmarkedByAyah.get(ayahSaveMenu.ayah.number);
          const replaceableBookmarks = [...enrichedBookmarks]
            .filter((b) => b.globalAyahNumber !== ayahSaveMenu.ayah.number)
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .slice(0, 1);
          const activeMarkerColor = currentMenuBookmark?.color || bookmarkColor;
          const activeMarkerShape = currentMenuBookmark?.shape || bookmarkShape;

          return (
            <div
              data-ayah-save-menu="true"
              role="dialog"
              aria-label="خيارات الآية والفواصل"
              dir="rtl"
              className="fixed z-50 w-[min(324px,calc(100vw-24px))] overflow-y-auto rounded-3xl p-3.5 shadow-2xl space-y-3"
              style={{
                top: `max(calc(env(safe-area-inset-top, 0px) + 12px), ${ayahSaveMenu.top}px)`,
                left: `${ayahSaveMenu.left}px`,
                maxHeight:
                  'calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 24px)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--accent)',
                color: 'var(--text-primary)',
              }}
            >
              {/* Top Bar: Tafsir | Surah Name | Audio & Close */}
              <div
                className="flex items-center justify-between gap-2 pb-2.5"
                style={{ borderBottom: '1px solid var(--border-hairline)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAyah(ayahSaveMenu.ayah);
                    setTafsirOpen(true);
                    setAyahSaveMenu(null);
                  }}
                  className="tv-focusable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <BookOpen className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                  <span>تفسير</span>
                </button>

                <span
                  className="font-quran text-base font-bold truncate text-center"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {ayahSaveMenu.ayah.surah.name}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (isAudioPlaying) {
                        pauseAudio();
                      } else {
                        playAyah(ayahSaveMenu.ayah);
                      }
                    }}
                    title={isAudioPlaying ? 'إيقاف التشغيل' : 'الاستماع للآية'}
                    aria-label={isAudioPlaying ? 'إيقاف التشغيل' : 'الاستماع للآية'}
                    className="tv-focusable p-1.5 rounded-xl cursor-pointer"
                    style={{
                      backgroundColor: isAudioPlaying ? '#dc2626' : 'var(--bg-elevated)',
                      color: isAudioPlaying ? '#ffffff' : 'var(--text-primary)',
                      border: isAudioPlaying
                        ? '1px solid #dc2626'
                        : '1px solid var(--border-hairline)',
                    }}
                  >
                    {isAudioPlaying ? (
                      <Square className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setAyahSaveMenu(null)}
                    aria-label="إغلاق"
                    className="p-1.5 rounded-xl cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Add Fasilah Section (Image 2 Layout) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {currentMenuBookmark ? 'الفاصلة على الآية' : 'أضف فاصلة للآية'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      handleSetColoredBookmark(
                        ayahSaveMenu.ayah,
                        activeMarkerColor,
                        activeMarkerShape,
                        true
                      );
                    }}
                    className="tv-focusable inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: currentMenuBookmark
                        ? `${getBookmarkColorHex(activeMarkerColor)}20`
                        : 'var(--accent-soft)',
                      color: currentMenuBookmark
                        ? getBookmarkColorHex(activeMarkerColor)
                        : 'var(--accent)',
                    }}
                  >
                    <BookmarkMarkerIcon
                      shape={activeMarkerShape}
                      hex={getBookmarkColorHex(activeMarkerColor)}
                      size={11}
                    />
                    <span>
                      {currentMenuBookmark ? 'إزالة الفاصلة' : 'تطبيق العلامة المحددة'}
                    </span>
                  </button>
                </div>

                <div
                  className="flex items-center justify-start gap-2.5 px-2.5 py-2 rounded-2xl"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      handleSetColoredBookmark(
                        ayahSaveMenu.ayah,
                        activeMarkerColor,
                        activeMarkerShape,
                        true
                      );
                    }}
                    title="إضافة أو إزالة العلامة المحددة مسبقاً"
                    className="tv-focusable shrink-0 cursor-pointer rounded-full p-0.5"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <OrnateAyahBadge label={formatNum(ayahSaveMenu.ayah.numberInSurah)} size={34} />
                  </button>

                  {(() => {
                    const activeHex = getBookmarkColorHex(activeMarkerColor);
                    const activeColorName =
                      BOOKMARK_COLOR_OPTIONS.find((c) => c.id === activeMarkerColor)?.name || '';
                    const isApplied = Boolean(currentMenuBookmark);
                    const existingOther = enrichedBookmarks.find(
                      (b) =>
                        b.globalAyahNumber !== ayahSaveMenu.ayah.number &&
                        b.color === activeMarkerColor
                    );
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          handleSetColoredBookmark(
                            ayahSaveMenu.ayah,
                            activeMarkerColor,
                            activeMarkerShape,
                            true
                          );
                        }}
                        title={
                          isApplied
                            ? `إزالة فاصلة ${activeColorName}`
                            : existingOther
                            ? `فاصلة ${activeColorName} (محفوظة في ${existingOther.surahName} - سيتم نقلها هنا)`
                            : `إضافة فاصلة ${activeColorName}`
                        }
                        aria-label={`فاصلة ${activeColorName}`}
                        className="tv-focusable relative flex items-center justify-center p-1.5 rounded-xl cursor-pointer transition-transform hover:scale-110"
                        style={{
                          backgroundColor: `${activeHex}22`,
                          outline: isApplied
                            ? `2px solid ${activeHex}`
                            : `1.5px dashed ${activeHex}`,
                        }}
                      >
                        <BookmarkMarkerIcon
                          shape={activeMarkerShape}
                          hex={activeHex}
                          size={20}
                        />
                      </button>
                    );
                  })()}
                </div>
              </div>

              {/* Replace Fasilah Section (Image 2 Layout) */}
              {replaceableBookmarks.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                    استبدل الفاصلة
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {replaceableBookmarks.map((b) => {
                      const bHex = getBookmarkColorHex(b.color || bookmarkColor);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            handleReplaceBookmark(b, ayahSaveMenu.ayah);
                            setAyahSaveMenu(null);
                          }}
                          className="tv-focusable relative rounded-2xl px-3 py-2.5 text-right cursor-pointer transition-colors"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            border: '1px solid var(--border-hairline)',
                          }}
                        >
                          <span className="absolute top-1.5 left-2 pointer-events-none">
                            <BookmarkMarkerIcon
                              shape={b.shape || bookmarkShape}
                              hex={bHex}
                              size={15}
                            />
                          </span>
                          <p className="text-xs font-bold truncate pl-4">{b.surahName}</p>
                          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                            صفحة {formatNum(b.page)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Compact Quick Tools Row */}
              <div
                className="grid grid-cols-2 gap-1.5 pt-2"
                style={{ borderTop: '1px solid var(--border-hairline)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setAyahSaveMenu(null);
                    setBookmarksOpen(true);
                  }}
                  className="tv-focusable flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: latestBookmark ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: latestBookmark
                      ? '1px solid var(--accent)'
                      : '1px solid var(--border-hairline)',
                  }}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <BookMarked className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                    <span className="truncate">العلامات</span>
                  </span>
                  {enrichedBookmarks.length > 0 && (
                    <span className="text-[10px] font-bold" style={{ color: 'var(--accent)' }}>
                      {formatNum(enrichedBookmarks.length)}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAyahSaveMenu(null);
                    setAccountOpen(true);
                  }}
                  className="tv-focusable flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: authUser ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                    color: authUser ? 'var(--accent)' : 'var(--text-primary)',
                    border: authUser
                      ? '1px solid var(--accent)'
                      : '1px solid var(--border-hairline)',
                  }}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Cloud className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                    <span className="truncate">{authUser ? 'حسابي' : 'الحساب'}</span>
                  </span>
                  <span className="text-[10px] shrink-0">
                    {authUser ? (syncStatus === 'error' ? 'إعادة' : 'متصل') : 'دخول'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAyahSaveMenu(null);
                    autoScrollPausedByTapRef.current = false;
                    setAutoScrollPausedByTap(false);
                    setAutoScroll(true);
                  }}
                  className="tv-focusable flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <ChevronsDown className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">التمرير التلقائي</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAyahSaveMenu(null);
                    setSearchInitialQuery('');
                    setSearchOpen(true);
                  }}
                  className="tv-focusable flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <Search className="w-3.5 h-3.5 shrink-0" />
                  <span>البحث</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAyahSaveMenu(null);
                    setAdhkarOpen(true);
                  }}
                  className="tv-focusable flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <BookHeart className="w-3.5 h-3.5 shrink-0" />
                  <span>الأذكار</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAyahSaveMenu(null);
                    setAppearanceOpen(true);
                  }}
                  className="tv-focusable flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <Settings className="w-3.5 h-3.5 shrink-0" />
                  <span>الإعدادات</span>
                </button>
              </div>
            </div>
          );
        })()}

        {/* Auto-Adhkar Floating Reminder */}
        {floatingDhikr && (
          <div
            data-screen-ui="true"
            role="status"
            aria-live="polite"
            dir="rtl"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-md w-[92vw] rounded-2xl px-4 py-3 shadow-2xl flex items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1.5px solid var(--accent)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <BookHeart className="w-5 h-5 shrink-0" style={{ color: 'var(--accent)' }} />
              <p className="font-adhkar text-base leading-relaxed">{floatingDhikr}</p>
            </div>
            <button
              type="button"
              onClick={() => setFloatingDhikr(null)}
              aria-label="إغلاق الذكر"
              className="p-1 rounded-lg cursor-pointer shrink-0"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Feedback Toast */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed left-1/2 -translate-x-1/2 z-[150] px-5 py-2.5 rounded-xl text-sm font-medium shadow-xl pointer-events-none"
            style={{
              top: 'calc(env(safe-area-inset-top, 0px) + 16px)',
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-fg)',
            }}
          >
            {toast}
          </div>
        )}

        {/* Modals & Overlays */}
        <NavigationDrawer
          open={navOpen}
          surahs={surahs}
          currentPage={currentPage}
          onSelectPage={(page) => navigateToPage(page)}
          onClose={() => setNavOpen(false)}
        />

        <AppearanceModal
          open={appearanceOpen}
          mushafMode={mushafMode}
          onChangeMushafMode={setMushafMode}
          numeralStyle={numeralStyle}
          onChangeNumeralStyle={setNumeralStyle}
          frameStyle={frameStyle}
          onChangeFrameStyle={setFrameStyle}
          frameColor={frameColor}
          onChangeFrameColor={setFrameColor}
          bookmarkShape={bookmarkShape}
          onChangeBookmarkShape={setBookmarkShape}
          bookmarkColor={bookmarkColor}
          onChangeBookmarkColor={setBookmarkColor}
          theme={theme}
          onChangeTheme={setTheme}
          fontSize={fontSize}
          onChangeFontSize={(delta) =>
            setFontSize((f) => Math.max(18, Math.min(40, f + delta)))
          }
          spreadMode={spreadMode}
          onChangeSpreadMode={setSpreadMode}
          autoScroll={autoScroll}
          onToggleAutoScroll={() => {
            autoScrollPausedByTapRef.current = false;
            setAutoScrollPausedByTap(false);
            setAutoScroll((a) => !a);
          }}
          scrollSpeed={scrollSpeed}
          onChangeScrollSpeed={setScrollSpeed}
          reciterId={reciterId}
          onChangeReciter={setReciterId}
          tafsirEdition={tafsirEdition}
          onChangeTafsirEdition={setTafsirEdition}
          tafsirOpen={tafsirOpen}
          onToggleTafsir={() => {
            if (!tafsirOpen && !selectedAyah && visibleAyahs[0]) {
              setSelectedAyah(visibleAyahs[0]);
            }
            setTafsirOpen((v) => !v);
          }}
          isAudioPlaying={isAudioPlaying}
          onTogglePlay={handleTogglePlay}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          isInstalled={isInstalled}
          bookmarksCount={bookmarks.length}
          onOpenNav={() => setNavOpen(true)}
          onOpenSearch={() => {
            setSearchInitialQuery('');
            setSearchOpen(true);
          }}
          onOpenBookmarks={() => setBookmarksOpen(true)}
          onOpenAdhkar={() => setAdhkarOpen(true)}
          onOpenVoice={() => setVoiceOpen(true)}
          onOpenInstall={() => setInstallOpen(true)}
          accountUserLabel={authUser ? authUser.displayName || authUser.email || 'متصل' : null}
          onOpenAccount={() => setAccountOpen(true)}
          onClose={() => setAppearanceOpen(false)}
        />

        <SmartSearchModal
          open={searchOpen}
          initialQuery={searchInitialQuery}
          surahs={surahs}
          currentSurah={currentSurahSummary}
          onSelectPage={(page) => navigateToPage(page)}
          onJumpToAyah={handleJumpToAyah}
          onClose={() => setSearchOpen(false)}
        />

        <BookmarksModal
          open={bookmarksOpen}
          bookmarks={enrichedBookmarks}
          defaultBookmarkShape={bookmarkShape}
          defaultBookmarkColor={bookmarkColor}
          onJumpToBookmark={(b) => handleJumpToAyah(b.page, b.globalAyahNumber, false)}
          onRemoveBookmark={(id) => {
            const removed = bookmarks.find((item) => item.id === id);
            setBookmarks((prev) => prev.filter((item) => item.id !== id));
            if (removed) {
              setBookmarkStylesMap((prev) => {
                const next = { ...prev };
                delete next[String(removed.globalAyahNumber)];
                return next;
              });
            }
            if (authUser && accountProvisionedUid === authUser.uid) {
              void deleteBookmarkFromCloud(authUser.uid, id).catch(() => {});
            }
          }}
          onClose={() => setBookmarksOpen(false)}
        />

        <AdhkarModal
          open={adhkarOpen}
          autoAdhkarEnabled={autoAdhkarEnabled}
          onToggleAutoAdhkar={() => setAutoAdhkarEnabled((v) => !v)}
          onShowToast={showToast}
          onClose={() => setAdhkarOpen(false)}
        />

        <VoiceControlOverlay
          open={voiceOpen}
          surahs={surahs}
          onExecuteIntent={executeVoiceIntent}
          onClose={() => setVoiceOpen(false)}
        />

        <TVInstallModal
          open={installOpen}
          isInstallable={isInstallable}
          isInstalled={isInstalled}
          isFullscreen={isFullscreen}
          platform={platform}
          onInstall={async () => {
            const accepted = await installPWA();
            if (accepted) {
              showToast('تم تثبيت تطبيق المصحف بنجاح');
            }
            return accepted;
          }}
          onToggleFullscreen={toggleFullscreen}
          accountUserLabel={authUser ? authUser.displayName || authUser.email || 'متصل' : null}
          onOpenAccount={() => setAccountOpen(true)}
          onClose={() => setInstallOpen(false)}
        />

        <AccountModal
          open={accountOpen}
          user={authUser}
          authReady={authReady}
          syncStatus={syncStatus}
          syncError={syncError}
          initialAuthError={authRedirectError}
          deviceKind={deviceKind}
          onChangeDeviceKind={handleChangeDeviceKind}
          currentPage={currentPage}
          stoppingPoint={stoppingPoint}
          cloudState={cloudState}
          onSignIn={async (mode = 'auto') => {
            setAuthRedirectError(null);
            const outcome = await signInWithGoogleAccount(mode);
            if (outcome.status === 'signed_in') {
              showToast('تم تسجيل الدخول وتفعيل المزامنة السحابية');
            }
            return outcome;
          }}
          onSignOut={async () => {
            await signOutAccount();
            showToast('تم تسجيل الخروج من الحساب');
          }}
          onRetrySync={async () => {
            if (!authUser) return;
            const ok = await provisionSubscriberAccount(authUser, deviceKind);
            if (ok) {
              showToast('تمت مزامنة الحساب بنجاح');
            }
          }}
          onSaveCurrentNow={handleSaveCurrentCloudPosition}
          onResumeCloudPosition={handleResumeCloudPosition}
          onClose={() => setAccountOpen(false)}
        />

        <OfflineIndicator />
      </div>
    </NumeralProvider>
  );
}

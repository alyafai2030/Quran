import { useEffect, useState } from 'react';

const fontLoadPromises = new Map<number, Promise<boolean>>();
const loadedPageFonts = new Set<number>();

export function getMadinahPageFontFamily(pageNum: number): string {
  return `QCF_P${String(pageNum).padStart(3, '0')}`;
}

export function isMadinahPageFontLoaded(pageNum: number): boolean {
  return loadedPageFonts.has(pageNum);
}

export function loadMadinahPageFont(pageNum: number): Promise<boolean> {
  if (typeof window === 'undefined' || typeof FontFace === 'undefined') {
    return Promise.resolve(false);
  }
  if (loadedPageFonts.has(pageNum)) {
    return Promise.resolve(true);
  }
  const existing = fontLoadPromises.get(pageNum);
  if (existing) {
    return existing;
  }

  const fontFamily = getMadinahPageFontFamily(pageNum);
  const url = `https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/p${pageNum}.woff2`;

  const promise = (async () => {
    try {
      const face = new FontFace(fontFamily, `url(${url})`, {
        display: 'swap',
      });
      const loaded = await face.load();
      document.fonts.add(loaded);
      loadedPageFonts.add(pageNum);
      return true;
    } catch {
      fontLoadPromises.delete(pageNum);
      return false;
    }
  })();

  fontLoadPromises.set(pageNum, promise);
  return promise;
}

export function useMadinahPageFont(pageNum: number | undefined): {
  ready: boolean;
  fontFamily: string;
} {
  const validPage = pageNum && pageNum >= 1 && pageNum <= 604 ? pageNum : 1;
  const [ready, setReady] = useState<boolean>(() => isMadinahPageFontLoaded(validPage));

  useEffect(() => {
    if (!pageNum || pageNum < 1 || pageNum > 604) {
      setReady(false);
      return;
    }
    if (isMadinahPageFontLoaded(pageNum)) {
      setReady(true);
      return;
    }
    let cancelled = false;
    setReady(false);
    loadMadinahPageFont(pageNum).then((ok) => {
      if (!cancelled) {
        setReady(ok);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pageNum]);

  return {
    ready,
    fontFamily: getMadinahPageFontFamily(validPage),
  };
}

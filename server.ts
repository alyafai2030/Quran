import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ALQURAN_BASE = 'https://api.alquran.cloud/v1';

// In-memory cache for fast Mushaf page & metadata delivery
const apiCache = new Map<string, { data: unknown; expiresAt: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function getCached<T>(key: string): T | null {
  const entry = apiCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    apiCache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached(key: string, data: unknown) {
  if (apiCache.size > 2000) {
    const firstKey = apiCache.keys().next().value;
    if (firstKey) apiCache.delete(firstKey);
  }
  apiCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

async function fetchQuranJson<T>(endpoint: string): Promise<T> {
  const cached = getCached<T>(endpoint);
  if (cached) return cached;

  const res = await fetch(`${ALQURAN_BASE}${endpoint}`, {
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    throw new Error(`Quran API error (${res.status}) for ${endpoint}`);
  }
  const json = (await res.json()) as { code: number; status: string; data: T };
  if (json.code !== 200 || !json.data) {
    throw new Error(`Quran API returned invalid payload for ${endpoint}`);
  }
  setCached(endpoint, json.data);
  return json.data;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Authentic Madani Mushaf starting page for each Surah (1..114)
const SURAH_START_PAGES: number[] = [
  1, 2, 50, 77, 106, 128, 151, 177, 187, 208, 221, 235, 249, 255, 262, 267, 282,
  293, 305, 312, 322, 332, 342, 350, 359, 367, 377, 385, 396, 404, 411, 415,
  418, 428, 434, 440, 446, 453, 458, 467, 477, 483, 489, 496, 499, 502, 507,
  511, 515, 518, 520, 523, 526, 528, 531, 534, 537, 542, 545, 549, 551, 553,
  554, 556, 558, 560, 562, 564, 566, 568, 570, 572, 574, 575, 577, 578, 580,
  582, 583, 585, 586, 587, 587, 589, 590, 591, 591, 592, 593, 594, 595, 595,
  596, 596, 597, 597, 598, 598, 599, 599, 600, 600, 601, 601, 601, 602, 602,
  602, 603, 603, 603, 604, 604, 604,
];

interface RawAyah {
  number: number;
  text: string;
  audio?: string;
  audioSecondary?: string[];
  surah: {
    number: number;
    name: string;
    englishName: string;
    englishNameTranslation: string;
    numberOfAyahs: number;
    revelationType: string;
  };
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

interface RawSurah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 1. Surah Directory (114 Surahs with startPage)
  app.get('/api/quran/surahs', async (_req, res) => {
    try {
      const surahs = await fetchQuranJson<RawSurah[]>('/surah');
      const enriched = surahs.map((s) => ({
        ...s,
        startPage: SURAH_START_PAGES[s.number - 1] || 1,
      }));
      res.json({ surahs: enriched });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch surahs';
      res.status(502).json({ error: message });
    }
  });

  // 2. Mushaf Page bundle (Uthmani text + Madinah 15-line QCF layout + Tafsir + Reciter audio)
  app.get('/api/quran/page/:page', async (req, res) => {
    const pageNum = Number(req.params.page);
    if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > 604) {
      res.status(400).json({ error: 'رقم الصفحة غير صالح (1 إلى 604)' });
      return;
    }

    const reciter = String(req.query.reciter || 'ar.alafasy');
    const tafsir = String(req.query.tafsir || 'ar.muyassar');
    const includeTajweed = String(req.query.tajweed || '') === '1';

    try {
      const quranComEndpoint = `https://api.quran.com/api/v4/verses/by_page/${pageNum}?per_page=50&words=true&word_fields=code_v1,line_number,text_uthmani`;

      const fetchMadinahVerses = async () => {
        const cacheKey = `qcom_v1_page_${pageNum}`;
        const cached = getCached<Array<{
          id: number;
          verse_key: string;
          words: Array<{
            id: number;
            position: number;
            char_type_name: string;
            code_v1?: string;
            text_uthmani?: string;
            line_number: number;
          }>;
        }>>(cacheKey);
        if (cached) return cached;
        try {
          const r = await fetch(quranComEndpoint, { signal: AbortSignal.timeout(10000) });
          if (!r.ok) return null;
          const j = (await r.json()) as {
            verses?: Array<{
              id: number;
              verse_key: string;
              words: Array<{
                id: number;
                position: number;
                char_type_name: string;
                code_v1?: string;
                text_uthmani?: string;
                line_number: number;
              }>;
            }>;
          };
          if (Array.isArray(j.verses) && j.verses.length > 0) {
            setCached(cacheKey, j.verses);
            return j.verses;
          }
          return null;
        } catch {
          return null;
        }
      };

      const [uthmaniData, tafsirData, audioData, tajweedData, qcomVerses] = await Promise.all([
        fetchQuranJson<RawPageResponse>(`/page/${pageNum}/quran-uthmani`),
        fetchQuranJson<RawPageResponse>(`/page/${pageNum}/${encodeURIComponent(tafsir)}`),
        fetchQuranJson<RawPageResponse>(`/page/${pageNum}/${encodeURIComponent(reciter)}`),
        includeTajweed
          ? fetchQuranJson<RawPageResponse>(`/page/${pageNum}/quran-tajweed`)
          : Promise.resolve(null),
        fetchMadinahVerses(),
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

      const mergedAyahs = uthmaniData.ayahs.map((ayah) => {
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

      let madinahLines;
      if (qcomVerses && qcomVerses.length > 0) {
        const ayahByKey = new Map<string, (typeof mergedAyahs)[number]>();
        for (const a of mergedAyahs) {
          ayahByKey.set(`${a.surah.number}:${a.numberInSurah}`, a);
        }

        const lineMap = new Map<number, Array<{
          id: number;
          position: number;
          charType: string;
          codeV1: string;
          textUthmani: string;
          lineNumber: number;
          verseKey: string;
          ayahGlobalNumber: number;
          surahNumber: number;
          numberInSurah: number;
        }>>();

        for (const verse of qcomVerses) {
          const matched = ayahByKey.get(verse.verse_key);
          const [sStr, aStr] = verse.verse_key.split(':');
          const surahNumber = matched?.surah.number ?? Number(sStr);
          const numberInSurah = matched?.numberInSurah ?? Number(aStr);
          const ayahGlobalNumber = matched?.number ?? verse.id;

          for (const w of verse.words || []) {
            if (!w.line_number) continue;
            const wordItem = {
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

        madinahLines = Array.from(lineMap.entries())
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
            return { lineNumber, words, isSurahLastLine };
          });
      }

      res.json({
        page: pageNum,
        reciter,
        tafsirEdition: tafsir,
        ayahs: mergedAyahs,
        madinahLines,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load Mushaf page';
      res.status(502).json({ error: message });
    }
  });

  // 3. Resolve a specific Ayah reference (e.g. "2:255" or global number)
  app.get('/api/quran/ayah/:ref', async (req, res) => {
    const ref = String(req.params.ref || '').trim();
    if (!ref) {
      res.status(400).json({ error: 'Missing ayah reference' });
      return;
    }
    try {
      const data = await fetchQuranJson<RawAyah>(`/ayah/${encodeURIComponent(ref)}/quran-uthmani`);
      res.json({ ayah: data });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ayah not found';
      res.status(404).json({ error: message });
    }
  });

  // 4. Direct Arabic Keyword Search across all Quran verses
  app.get('/api/quran/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q || q.length < 2) {
      res.json({ count: 0, matches: [] });
      return;
    }

    try {
      const searchData = await fetchQuranJson<{
        count: number;
        matches: Array<{
          number: number;
          text: string;
          surah: RawSurah;
          numberInSurah: number;
        }>;
      }>(`/search/${encodeURIComponent(q)}/all/quran-simple-clean`);

      const topMatches = (searchData.matches || []).slice(0, 20);
      // Resolve Mushaf page numbers in parallel for quick navigation
      const enriched = await Promise.all(
        topMatches.map(async (m) => {
          try {
            const uthmani = await fetchQuranJson<RawAyah>(`/ayah/${m.number}/quran-uthmani`);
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

      res.json({
        count: searchData.count || enriched.length,
        matches: enriched,
      });
    } catch {
      // alquran.cloud returns 404 when 0 matches are found
      res.json({ count: 0, matches: [] });
    }
  });

  // 5. Gemini Smart Semantic Search within Quran verses
  app.post('/api/smart-search', async (req, res) => {
    const query = String(req.body?.query || '').trim();
    if (!query || query.length < 2) {
      res.status(400).json({ error: 'يرجى إدخال عبارة للبحث الذكي' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `أنت باحث متخصص في القرآن الكريم. يبحث المستخدم عن: "${query}".
أعد قائمة بأدق الآيات القرآنية التي تتناول هذا الموضوع أو القصة أو المعنى أو الكلمة أو الاسم المشهور (مثل آية الكرسي أو سورة معينة).
أعد رقم السورة (1-114) ورقم الآية الدقيق فقط، مع شرح موجز باللغة العربية لسبب الصلة بالبحث.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'ملخص موجز وهادئ لنتائج البحث الدلالي باللغة العربية',
              },
              references: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    surah: { type: Type.INTEGER, description: 'Surah number 1..114' },
                    ayah: { type: Type.INTEGER, description: 'Ayah number in surah' },
                    reason: { type: Type.STRING, description: 'سبب صلة الآية بموضوع البحث' },
                  },
                  required: ['surah', 'ayah', 'reason'],
                },
              },
            },
            required: ['summary', 'references'],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim()) as {
        summary?: string;
        references?: Array<{ surah: number; ayah: number; reason: string }>;
      };

      const refs = (parsed.references || []).slice(0, 10);

      // Hydrate every reference from authentic Uthmani API so zero verse text is ever generated by LLM
      const hydratedResults = (
        await Promise.all(
          refs.map(async (ref) => {
            try {
              const uthmani = await fetchQuranJson<RawAyah>(
                `/ayah/${ref.surah}:${ref.ayah}/quran-uthmani`
              );
              return {
                number: uthmani.number,
                numberInSurah: uthmani.numberInSurah,
                text: uthmani.text,
                page: uthmani.page,
                juz: uthmani.juz,
                surah: uthmani.surah,
                reason: ref.reason,
              };
            } catch {
              return null;
            }
          })
        )
      ).filter((item): item is NonNullable<typeof item> => item !== null);

      res.json({
        summary: parsed.summary || '',
        matches: hydratedResults,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'تعذر إجراء البحث الذكي حالياً';
      res.status(500).json({ error: message });
    }
  });

  // 6. Gemini Natural Voice Command Intent Interpreter for Google TV
  app.post('/api/voice-intent', async (req, res) => {
    const transcript = String(req.body?.transcript || '').trim();
    if (!transcript) {
      res.status(400).json({ error: 'لم يتم التقاط أمر صوتي' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `المستخدم يتحكم بتطبيق القرآن الكريم على شاشة تلفاز Google TV بالأمر الصوتي التالي:
"${transcript}"

حلل نية المستخدم وأرجع الإجراء الأنسب مع المعاملات الدقيقة:
- navigate_surah: للانتقال إلى سورة (حدد surahNumber من 1 إلى 114، واختيارياً ayahNumber)
- navigate_page: للانتقال إلى صفحة معينة (حدد pageNumber من 1 إلى 604)
- play_audio: لتشغيل التلاوة
- pause_audio: لإيقاف التلاوة مؤقتاً
- next_page / prev_page: لتقليب الصفحة
- next_ayah / prev_ayah: للانتقال للآية التالية أو السابقة
- open_tafsir / close_tafsir: لفتح أو إغلاق التفسير
- set_theme: لتغيير لون الخلفية ('parchment' ورق المصحف، 'soft-green' أخضر هادئ، 'emerald' أخضر زمردي ليلي، 'soft-blue' أزرق سماوي مريح، 'deep-blue' أزرق ليلي عميق، 'midnight' داكن هادئ، 'daylight' أبيض ناصع)
- font_increase / font_decrease: لتكبير أو تصغير الخط
- set_spread: لعرض صفحة واحدة (1) أو صفحتين (2)
- autoscroll_start / autoscroll_stop: لتشغيل أو إيقاف التمرير التلقائي
- bookmark_save / bookmark_resume: لحفظ نقطة التوقف أو العودة إلى آخر نقطة توقف
- change_reciter: لتغيير القارئ (ar.alafasy العفاسي، ar.husary الحصري، ar.abdulsamad عبدالباسط، ar.abdurrahmaansudais السديس، ar.mahermuaiqly المعيقلي، ar.saoodshuraym الشريم)
- search: للبحث عن موضوع أو آية (ضع searchQuery)
- unknown: إذا لم يتضح الأمر.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              action: { type: Type.STRING },
              surahNumber: { type: Type.INTEGER },
              ayahNumber: { type: Type.INTEGER },
              pageNumber: { type: Type.INTEGER },
              theme: { type: Type.STRING },
              spread: { type: Type.INTEGER },
              reciterId: { type: Type.STRING },
              searchQuery: { type: Type.STRING },
              spokenFeedback: {
                type: Type.STRING,
                description: 'جملة عربية قصيرة تؤكد تنفيذ الأمر',
              },
            },
            required: ['action', 'spokenFeedback'],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json(parsed);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'تعذر تحليل الأمر الصوتي';
      res.status(500).json({ error: message });
    }
  });

  // Ensure unmatched /api/* routes always return JSON instead of SPA HTML fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  const httpServer = http.createServer(app);

  // Mount Vite in dev or serve built dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use('/Quran', express.static(distDir));
    app.use('/Holy_Quran', express.static(distDir));
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Al-Noor Digital Mushaf running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

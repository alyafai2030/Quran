import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, X } from 'lucide-react';
import type { SurahSummary, VoiceIntentResult } from '../types/quran';
import { isStaticHost, postJsonSafe } from '../data/quranApi';
import {
  fromArabicDigits,
  normalizeArabicText,
  RECITER_OPTIONS,
  THEME_OPTIONS,
} from '../data/quranConfig';

interface VoiceControlOverlayProps {
  open: boolean;
  surahs?: SurahSummary[];
  onExecuteIntent: (intent: VoiceIntentResult) => void;
  onClose: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionResultEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
      isFinal: boolean;
    };
    length: number;
  };
}

const SAMPLE_VOICE_COMMANDS = [
  'افتح سورة الكهف',
  'شغّل التلاوة بصوت الحصري',
  'افتح التفسير',
  'اعرض صفحتين على الشاشة',
  'كبّر الخط',
  'غير الخلفية إلى ورق المصحف',
  'ابدأ التمرير التلقائي',
  'عد إلى آخر نقطة توقف',
];

export const VoiceControlOverlay: React.FC<VoiceControlOverlayProps> = ({
  open,
  surahs = [],
  onExecuteIntent,
  onClose,
}) => {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [manualCommand, setManualCommand] = useState('');
  const [statusMessage, setStatusMessage] = useState(
    'اضغط على الميكروفون وتحدث بأمرك باللغة العربية، أو اختر أمراً جاهزاً'
  );
  const [processing, setProcessing] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  };

  useEffect(() => {
    if (!open) {
      stopListening();
    }
    return () => {
      stopListening();
    };
  }, [open]);

  const tryFastLocalCommand = (text: string): VoiceIntentResult | null => {
    const t = text.trim();
    if (t === 'التالي' || t === 'الصفحة التالية') {
      return { action: 'next_page', spokenFeedback: 'تم الانتقال إلى الصفحة التالية' };
    }
    if (t === 'السابق' || t === 'الصفحة السابقة') {
      return { action: 'prev_page', spokenFeedback: 'تم الانتقال إلى الصفحة السابقة' };
    }
    if (t === 'إيقاف' || t === 'أوقف التلاوة' || t === 'توقف') {
      return { action: 'pause_audio', spokenFeedback: 'تم إيقاف التلاوة مؤقتاً' };
    }
    if (t === 'شغل التلاوة' || t === 'استماع' || t === 'اقرأ') {
      return { action: 'play_audio', spokenFeedback: 'جاري تشغيل التلاوة' };
    }
    if (t === 'افتح التفسير' || t === 'التفسير') {
      return { action: 'open_tafsir', spokenFeedback: 'تم فتح نافذة التفسير' };
    }
    if (t === 'الأذكار' || t === 'افتح الأذكار' || t === 'حصن المسلم') {
      return { action: 'open_adhkar', spokenFeedback: 'تم فتح أذكار المسلم' };
    }
    if (t === 'أغلق التفسير') {
      return { action: 'close_tafsir', spokenFeedback: 'تم إغلاق التفسير' };
    }
    if (t === 'كبر الخط' || t === 'كبّر الخط' || t === 'تكبير الخط') {
      return { action: 'font_increase', spokenFeedback: 'تم تكبير حجم الخط' };
    }
    if (t === 'صغر الخط' || t === 'صغّر الخط' || t === 'تصغير الخط') {
      return { action: 'font_decrease', spokenFeedback: 'تم تصغير حجم الخط' };
    }
    if (t === 'صفحة واحدة') {
      return { action: 'set_spread', spread: 1, spokenFeedback: 'تم التبديل إلى عرض صفحة واحدة' };
    }
    if (t === 'صفحتين' || t === 'اعرض صفحتين على الشاشة') {
      return { action: 'set_spread', spread: 2, spokenFeedback: 'تم التبديل إلى عرض صفحتين' };
    }
    if (t === 'ابدأ التمرير التلقائي' || t === 'شغل التمرير') {
      return { action: 'autoscroll_start', spokenFeedback: 'تم تشغيل التمرير التلقائي' };
    }
    if (t === 'أوقف التمرير' || t === 'إيقاف التمرير') {
      return { action: 'autoscroll_stop', spokenFeedback: 'تم إيقاف التمرير التلقائي' };
    }
    if (t === 'احفظ نقطة التوقف' || t === 'احفظ هذه الآية') {
      return { action: 'bookmark_save', spokenFeedback: 'تم حفظ نقطة التوقف الحالية' };
    }
    if (t === 'عد إلى آخر نقطة توقف' || t === 'استئناف القراءة') {
      return { action: 'bookmark_resume', spokenFeedback: 'تمت العودة إلى آخر نقطة توقف' };
    }

    const norm = normalizeArabicText(t);

    if (norm.includes('دعاء') && (norm.includes('ختم') || norm.includes('الختم'))) {
      return {
        action: 'navigate_page',
        pageNumber: 605,
        spokenFeedback: 'تم الانتقال إلى دعاء ختم القرآن الكريم صفحة 605',
      };
    }

    // Page navigation: "صفحة 255" / "افتح صفحة 255"
    const pageMatch = norm.match(/(?:صفحه|صفحة)\s+(\d{1,3})/);
    if (pageMatch) {
      const p = Math.max(1, Math.min(605, Number(pageMatch[1])));
      return {
        action: 'navigate_page',
        pageNumber: p,
        spokenFeedback: `تم الانتقال إلى صفحة ${pageMatch[1]}`,
      };
    }

    // Reciter selection: "بصوت الحصري" / "شغل التلاوة بصوت العفاسي"
    for (const r of RECITER_OPTIONS) {
      const rNorm = normalizeArabicText(r.name);
      const lastWord = rNorm.split(' ').pop() || '';
      if (lastWord && norm.includes(lastWord)) {
        return {
          action: 'change_reciter',
          reciterId: r.id,
          spokenFeedback: `تم اختيار القارئ ${r.name}`,
        };
      }
    }

    // Theme selection
    for (const th of THEME_OPTIONS) {
      const thNorm = normalizeArabicText(th.name);
      if (norm.includes(thNorm)) {
        return {
          action: 'set_theme',
          theme: th.id,
          spokenFeedback: `تم تغيير الخلفية إلى ${th.name}`,
        };
      }
    }

    // Surah navigation: "افتح سورة الكهف" / "سورة الرحمن"
    if (surahs.length > 0) {
      const cleaned = norm
        .replace(/^(افتح|اذهب الي|انتقل الي|اقرا|شغل)\s+/, '')
        .replace(/^سوره\s+/, '')
        .trim();
      const ayahTail = cleaned.match(/^(.+?)\s+(?:ايه\s+)?(\d{1,3})$/);
      const surahQuery = ayahTail ? ayahTail[1].trim() : cleaned;
      const ayahNum = ayahTail ? Number(ayahTail[2]) : undefined;
      if (surahQuery.length >= 2) {
        const matchedSurah = surahs.find((s) => {
          const sNorm = normalizeArabicText(s.name).replace(/^سوره\s+/, '');
          return sNorm === surahQuery || sNorm.includes(surahQuery);
        });
        if (matchedSurah) {
          return {
            action: 'navigate_surah',
            surahNumber: matchedSurah.number,
            ayahNumber: ayahNum,
            spokenFeedback: `تم فتح ${matchedSurah.name}`,
          };
        }
      }
    }

    // Search fallback: "ابحث عن ..."
    const searchMatch = norm.match(/^(?:ابحث عن|بحث عن|ابحث)\s+(.+)$/);
    if (searchMatch && searchMatch[1].trim().length >= 2) {
      return {
        action: 'search',
        searchQuery: searchMatch[1].trim(),
        spokenFeedback: `جاري البحث عن ${searchMatch[1].trim()}`,
      };
    }

    return null;
  };

  const processCommandText = async (text: string) => {
    const clean = fromArabicDigits(text).trim();
    if (!clean) return;

    setTranscript(text.trim());
    const localIntent = tryFastLocalCommand(clean);
    if (localIntent) {
      setStatusMessage(localIntent.spokenFeedback);
      onExecuteIntent(localIntent);
      setTimeout(() => onClose(), 750);
      return;
    }

    if (isStaticHost()) {
      setStatusMessage('جرّب أوامر مثل: افتح سورة الكهف، صفحة 255، شغّل التلاوة، افتح التفسير');
      return;
    }

    setProcessing(true);
    setStatusMessage('جاري فهم الأمر الصوتي...');

    try {
      const intent = await postJsonSafe<VoiceIntentResult>(
        '/api/voice-intent',
        { transcript: clean },
        'تعذر تنفيذ الأمر الصوتي'
      );
      setStatusMessage(intent.spokenFeedback || 'تم تنفيذ الأمر');
      onExecuteIntent(intent);
      if (intent.action !== 'unknown') {
        setTimeout(() => onClose(), 850);
      }
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'تعذر فهم الأمر الصوتي، يرجى المحاولة مرة أخرى'
      );
    } finally {
      setProcessing(false);
    }
  };

  const startListening = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setStatusMessage(
        'متصفحك الحالي لا يدعم التقاط الميكروفون مباشرة. يمكنك كتابة الأمر الصوتي أدناه أو اختيار أحد الأوامر الجاهزة.'
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'ar-SA';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const last = event.results[event.results.length - 1];
        const spoken = last?.[0]?.transcript || '';
        setTranscript(spoken);
        if (last?.isFinal) {
          setListening(false);
          processCommandText(spoken);
        }
      };

      recognition.onerror = (ev) => {
        setListening(false);
        if (ev.error === 'not-allowed') {
          setStatusMessage('يرجى السماح بالوصول إلى الميكروفون، أو كتابة الأمر أدناه.');
        } else {
          setStatusMessage('لم يتم التقاط الصوت بوضوح، حاول مرة أخرى أو اكتب الأمر.');
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      setTranscript('');
      setStatusMessage('جاري الاستماع... تحدث الآن');
      recognition.start();
    } catch {
      setListening(false);
      setStatusMessage('تعذر تشغيل الميكروفون، يمكنك استخدام الإدخال المباشر أدناه.');
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="التحكم بالأوامر الصوتية"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between gap-4 pb-4 mb-6"
          style={{ borderBottom: '1px solid var(--border-hairline)' }}
        >
          <div>
            <h2 className="text-xl font-bold">التحكم الصوتي لجوجل تي في</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              تحكم بالتنقل، التلاوة، التفسير، الخط، والألوان بصوتك بالكامل
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق التحكم الصوتي"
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

        {/* Mic Trigger & Live Transcript */}
        <div className="flex flex-col items-center text-center py-4 mb-6">
          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            className="tv-focusable w-20 h-20 rounded-full flex items-center justify-center mb-4 cursor-pointer transition-transform"
            style={{
              backgroundColor: listening ? '#dc2626' : 'var(--accent)',
              color: listening ? '#ffffff' : 'var(--accent-fg)',
            }}
            aria-label={listening ? 'إيقاف الاستماع' : 'بدء الاستماع الصوتي'}
          >
            {listening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
          </button>

          <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
            {statusMessage}
          </p>
          {transcript && (
            <p
              className="mt-2 px-4 py-2 rounded-lg text-base font-semibold"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--accent)',
              }}
            >
              "{transcript}"
            </p>
          )}
        </div>

        {/* Direct Text Fallback Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            processCommandText(manualCommand);
            setManualCommand('');
          }}
          className="flex gap-2 mb-5"
        >
          <input
            type="text"
            value={manualCommand}
            onChange={(e) => setManualCommand(e.target.value)}
            placeholder="أو اكتب الأمر الصوتي هنا (مثال: افتح سورة الرحمن)..."
            className="tv-focusable flex-1 px-4 py-2.5 rounded-xl text-sm"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          />
          <button
            type="submit"
            disabled={processing || !manualCommand.trim()}
            className="tv-focusable px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-fg)',
            }}
          >
            <Send className="w-4 h-4" />
            <span>تنفيذ</span>
          </button>
        </form>

        {/* Quick Sample Commands */}
        <div>
          <p className="text-xs font-medium mb-2.5" style={{ color: 'var(--text-secondary)' }}>
            أمثلة أوامر صوتية سريعة:
          </p>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_VOICE_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                disabled={processing}
                onClick={() => processCommandText(cmd)}
                className="tv-focusable px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

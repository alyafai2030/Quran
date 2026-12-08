import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { SurahSummary } from '../types/quran';
import { JUZ_START_PAGES } from '../data/quranConfig';
import { useNumeralFormat } from '../context/NumeralContext';

interface NavigationDrawerProps {
  open: boolean;
  surahs: SurahSummary[];
  currentPage: number;
  onSelectPage: (page: number) => void;
  onClose: () => void;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  open,
  surahs,
  currentPage,
  onSelectPage,
  onClose,
}) => {
  const [tab, setTab] = useState<'surah' | 'juz' | 'page'>('surah');
  const [filter, setFilter] = useState('');
  const [pageInput, setPageInput] = useState(String(currentPage));
  const { formatNum } = useNumeralFormat();

  const filteredSurahs = useMemo(() => {
    const q = filter.trim();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.name.includes(q) ||
        s.englishName.toLowerCase().includes(q.toLowerCase()) ||
        String(s.number) === q
    );
  }, [surahs, filter]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="فهرس القرآن الكريم"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[85vh] flex flex-col rounded-2xl p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between gap-4 pb-4 mb-5"
          style={{ borderBottom: '1px solid var(--border-hairline)' }}
        >
          <div>
            <h2 className="text-xl font-bold">فهرس المصحف الشريف</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              تنقل سريع حسب السورة، الجزء، أو رقم الصفحة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الفهرس"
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

        {/* Segmented Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg"
            style={{ backgroundColor: 'var(--bg-elevated)' }}
          >
            {[
              { id: 'surah' as const, label: `السور (${formatNum(114)})` },
              { id: 'juz' as const, label: `الأجزاء (${formatNum(30)})` },
              { id: 'page' as const, label: 'انتقال لصفحة' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className="tv-focusable px-4 py-2 rounded-md text-xs md:text-sm font-medium whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: tab === item.id ? 'var(--accent)' : 'transparent',
                  color: tab === item.id ? 'var(--accent-fg)' : 'var(--text-secondary)',
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'surah' && (
            <div className="relative flex-1 min-w-[220px] max-w-xs">
              <Search
                className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="تصفية باسم السورة أو رقمها..."
                className="tv-focusable w-full pr-9 pl-3 py-2 rounded-lg text-sm"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              />
            </div>
          )}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto pl-1">
          {tab === 'surah' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredSurahs.map((s) => (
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
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums shrink-0"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent)',
                      }}
                    >
                      {formatNum(s.number)}
                    </span>
                    <div className="min-w-0">
                      <p className="font-quran text-lg font-bold truncate">{s.name}</p>
                      <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                        {s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} ·{' '}
                        {formatNum(s.numberOfAyahs)} آية
                      </p>
                    </div>
                  </div>
                  <span
                    className="text-xs tabular-nums shrink-0"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {formatNum(s.startPage)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {tab === 'juz' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {JUZ_START_PAGES.map((j) => (
                <button
                  key={j.juz}
                  type="button"
                  onClick={() => {
                    onSelectPage(j.page);
                    onClose();
                  }}
                  className="tv-focusable flex flex-col items-start gap-1 p-4 rounded-xl text-right cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <span className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>
                    {j.name}
                  </span>
                  <span className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    تبدأ من صفحة {formatNum(j.page)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {tab === 'page' && (
            <div className="max-w-md mx-auto py-8 space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const target = Math.max(1, Math.min(605, Number(pageInput) || 1));
                  onSelectPage(target);
                  onClose();
                }}
                className="flex flex-col sm:flex-row items-center gap-4"
              >
                <input
                  type="number"
                  min={1}
                  max={605}
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  aria-label="رقم الصفحة من 1 إلى 605"
                  className="tv-focusable w-full px-4 py-3 rounded-xl text-lg tabular-nums text-center"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                />
                <button
                  type="submit"
                  className="tv-focusable px-6 py-3 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer w-full sm:w-auto"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-fg)',
                  }}
                >
                  انتقال للصفحة
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  onSelectPage(605);
                  onClose();
                }}
                className="tv-focusable w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--accent)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <span>دعاء ختم القرآن الكريم</span>
                <span className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  صفحة {formatNum(605)}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

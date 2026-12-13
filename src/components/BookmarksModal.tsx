import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Check, Trash2, X } from 'lucide-react';
import type {
  BookmarkColorId,
  BookmarkItem,
  BookmarkShapeId,
} from '../types/quran';
import { getBookmarkColorHex } from '../data/quranConfig';
import { useNumeralFormat } from '../context/NumeralContext';
import { BookmarkMarkerIcon } from './BookmarkMarkerIcon';

interface BookmarksModalProps {
  open: boolean;
  bookmarks: BookmarkItem[];
  defaultBookmarkShape: BookmarkShapeId;
  defaultBookmarkColor: BookmarkColorId;
  onJumpToBookmark: (b: BookmarkItem) => void;
  onRemoveBookmark: (id: string) => void;
  onClose: () => void;
}

export const BookmarksModal: React.FC<BookmarksModalProps> = ({
  open,
  bookmarks,
  defaultBookmarkShape,
  defaultBookmarkColor,
  onJumpToBookmark,
  onRemoveBookmark,
  onClose,
}) => {
  const { formatNum } = useNumeralFormat();

  const sortedBookmarks = useMemo(
    () => [...bookmarks].sort((a, b) => b.updatedAt - a.updatedAt),
    [bookmarks]
  );

  const [selectedId, setSelectedId] = useState<string | null>(
    () => sortedBookmarks[0]?.id ?? null
  );
  const firstSelectedBtnRef = useRef<HTMLButtonElement | null>(null);

  // Always auto-select the latest bookmark when the modal opens
  useEffect(() => {
    if (open) {
      const latestId = sortedBookmarks[0]?.id ?? null;
      setSelectedId(latestId);
      if (latestId) {
        window.setTimeout(() => {
          firstSelectedBtnRef.current?.focus();
        }, 40);
      }
    }
  }, [open, sortedBookmarks]);

  if (!open) return null;

  const formatTime = (ts: number) => {
    try {
      return new Intl.DateTimeFormat('ar-SA', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(ts));
    } catch {
      return '';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الفواصل والعلامات المرجعية"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        dir="rtl"
        className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl p-6 shadow-2xl"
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
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Bookmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold">
                الفواصل والعلامات المرجعية ({formatNum(sortedBookmarks.length)})
              </h2>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                يتم تحديد آخر فاصلة مضافة تلقائياً للانتقال إليها بسرعة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق العلامات"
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

        {/* Saved Bookmarks List */}
        <div className="flex-1 overflow-y-auto">
          {sortedBookmarks.length === 0 ? (
            <p className="text-sm py-10 text-center" style={{ color: 'var(--text-secondary)' }}>
              لا توجد فواصل أو علامات مرجعية محفوظة بعد. اضغط على أي آية لإضافة فاصلة بلونك المفضل.
            </p>
          ) : (
            <div className="space-y-3">
              {sortedBookmarks.map((b, idx) => {
                const isLatest = idx === 0;
                const isSelected = selectedId ? selectedId === b.id : isLatest;
                const markerColorHex = getBookmarkColorHex(b.color || defaultBookmarkColor);
                const markerShape = b.shape || defaultBookmarkShape;

                return (
                  <div
                    key={b.id}
                    onClick={() => setSelectedId(b.id)}
                    className="relative rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--accent-soft)'
                        : 'var(--bg-elevated)',
                      border: isSelected
                        ? `2px solid ${markerColorHex}`
                        : '1px solid var(--border-hairline)',
                    }}
                  >
                    <div className="text-right flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center justify-center shrink-0">
                          <BookmarkMarkerIcon
                            shape={markerShape}
                            hex={markerColorHex}
                            size={18}
                          />
                        </span>
                        {isSelected && (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold"
                            style={{
                              backgroundColor: markerColorHex,
                              color: '#ffffff',
                            }}
                          >
                            <Check className="w-3 h-3" />
                            <span>{isLatest ? 'آخر علامة (مختارة)' : 'مختارة'}</span>
                          </span>
                        )}
                        <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                          {b.surahName} · الآية {formatNum(b.ayahNumberInSurah)} · صفحة{' '}
                          {formatNum(b.page)}
                        </p>
                      </div>
                      <p className="font-quran text-lg truncate">{b.versePreview}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        تاريخ الحفظ: {formatTime(b.updatedAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        ref={isLatest ? firstSelectedBtnRef : undefined}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onJumpToBookmark(b);
                          onClose();
                        }}
                        className="tv-focusable px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
                        style={{
                          backgroundColor: isSelected
                            ? 'var(--accent)'
                            : 'var(--bg-surface)',
                          color: isSelected ? 'var(--accent-fg)' : 'var(--text-primary)',
                          border: isSelected ? 'none' : '1px solid var(--border-hairline)',
                        }}
                      >
                        الانتقال للآية
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveBookmark(b.id);
                        }}
                        aria-label="حذف العلامة"
                        className="tv-focusable p-2 rounded-lg cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

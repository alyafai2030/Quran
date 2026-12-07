import React from 'react';
import { Bookmark, BookmarkCheck, Trash2, X } from 'lucide-react';
import type { BookmarkItem, StoppingPoint } from '../types/quran';
import { useNumeralFormat } from '../context/NumeralContext';

interface BookmarksModalProps {
  open: boolean;
  stoppingPoint: StoppingPoint | null;
  bookmarks: BookmarkItem[];
  onResumeStoppingPoint: () => void;
  onJumpToBookmark: (b: BookmarkItem) => void;
  onRemoveBookmark: (id: string) => void;
  onClose: () => void;
}

export const BookmarksModal: React.FC<BookmarksModalProps> = ({
  open,
  stoppingPoint,
  bookmarks,
  onResumeStoppingPoint,
  onJumpToBookmark,
  onRemoveBookmark,
  onClose,
}) => {
  const { formatNum } = useNumeralFormat();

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
      aria-label="نقطة التوقف والعلامات المرجعية"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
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
          <div>
            <h2 className="text-xl font-bold">الحفظ ونقطة التوقف الأخيرة</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              يتم حفظ موضع قراءتك تلقائياً لتتمكن من العودة إليه بضغطة واحدة
            </p>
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

        {/* Last Stopping Point */}
        <div className="mb-6">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <BookmarkCheck className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <span>آخر نقطة توقف تم الوصول إليها</span>
          </h3>

          {stoppingPoint ? (
            <div
              className="rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--accent)',
              }}
            >
              <div className="space-y-1.5 min-w-0">
                <p className="text-sm font-bold" style={{ color: 'var(--accent)' }}>
                  {stoppingPoint.surahName} · الآية{' '}
                  {formatNum(stoppingPoint.ayahNumberInSurah)} · صفحة{' '}
                  {formatNum(stoppingPoint.page)}
                </p>
                <p className="font-quran text-lg truncate">{stoppingPoint.versePreview}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  آخر تحديث: {formatTime(stoppingPoint.updatedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onResumeStoppingPoint();
                  onClose();
                }}
                className="tv-focusable px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-fg)',
                }}
              >
                متابعة القراءة
              </button>
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              لم يتم تسجيل نقطة توقف بعد. اضغط على أي آية أو شغّل التلاوة ليتم الحفظ تلقائياً.
            </p>
          )}
        </div>

        {/* Saved Custom Bookmarks */}
        <div className="flex-1 overflow-y-auto">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Bookmark className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <span>العلامات المرجعية المحفوظة ({formatNum(bookmarks.length)})</span>
          </h3>

          {bookmarks.length === 0 ? (
            <p className="text-sm py-6 text-center" style={{ color: 'var(--text-secondary)' }}>
              لا توجد علامات مرجعية إضافية. يمكنك إضافة علامة من نافذة تفسير أي آية.
            </p>
          ) : (
            <div className="space-y-2.5">
              {bookmarks.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl p-4 flex items-center justify-between gap-4"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToBookmark(b);
                      onClose();
                    }}
                    className="tv-focusable text-right flex-1 min-w-0 cursor-pointer rounded-lg p-1"
                  >
                    <p className="text-xs font-semibold mb-1" style={{ color: 'var(--accent)' }}>
                      {b.surahName} · الآية {formatNum(b.ayahNumberInSurah)} · صفحة{' '}
                      {formatNum(b.page)}
                    </p>
                    <p className="font-quran text-lg truncate">{b.versePreview}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(b.id)}
                    aria-label="حذف العلامة"
                    className="tv-focusable p-2 rounded-lg cursor-pointer shrink-0"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

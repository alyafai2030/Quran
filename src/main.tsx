import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'caches' in window) {
  window.caches.delete('quran-pages-cache').catch(() => {});
}

try {
  registerSW({
    immediate: true,
  });
} catch {
  // Ignore SW registration failure in restricted environments
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex flex-col items-center justify-center p-6 text-center"
          style={{
            backgroundColor: 'var(--bg-canvas, #f6efe0)',
            color: 'var(--text-primary, #1c1917)',
          }}
        >
          <h1 className="font-quran text-3xl font-bold mb-3">المصحف الرقمي</h1>
          <p className="text-sm mb-6 max-w-md" style={{ color: 'var(--text-secondary, #57534e)' }}>
            حدث خطأ غير متوقع أثناء عرض الصفحة. يمكنك إعادة تحميل التطبيق أو إعادة ضبط الإعدادات المحفوظة.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent, #8c5a2b)',
                color: 'var(--accent-fg, #ffffff)',
              }}
            >
              إعادة تحميل الصفحة
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.clear();
                } catch {
                  // ignore
                }
                window.location.reload();
              }}
              className="px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface, #ede4d0)',
                color: 'var(--text-primary, #1c1917)',
                border: '1px solid var(--border-hairline, rgba(0,0,0,0.12))',
              }}
            >
              إعادة ضبط الإعدادات
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);

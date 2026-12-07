import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'caches' in window) {
  window.caches.delete('quran-pages-cache').catch(() => {});
}

registerSW({
  immediate: true,
});

createRoot(document.getElementById('root')!).render(<App />);

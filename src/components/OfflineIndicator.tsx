import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-screen-ui="true"
      className="fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold shadow-lg"
      style={{
        backgroundColor: '#b45309',
        color: '#ffffff',
      }}
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>وضع عدم الاتصال — يتم عرض الصفحات المحفوظة</span>
    </div>
  );
};

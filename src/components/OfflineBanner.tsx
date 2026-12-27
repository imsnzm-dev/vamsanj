import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-40 inline-flex items-center justify-center gap-2 max-w-[calc(100vw-2rem)] px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold shadow-lg text-center no-print"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>حالت آفلاین — تمام محاسبات بدون اینترنت فعال است</span>
    </div>
  );
};

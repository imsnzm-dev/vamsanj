import React, { useEffect, useRef } from 'react';
import { CheckCircle2, RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

const LAST_CHECK_KEY = 'vamsanj_last_update_check_ts';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const HOURLY_POLL_MS = 60 * 60 * 1000;

function readLastCheck(): number {
  try {
    const raw = localStorage.getItem(LAST_CHECK_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeLastCheck(ts: number) {
  try {
    localStorage.setItem(LAST_CHECK_KEY, String(ts));
  } catch {
    // ignore storage quota errors
  }
}

export const PWAUpdatePrompt: React.FC = () => {
  const regRef = useRef<ServiceWorkerRegistration | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      regRef.current = registration;

      const checkForUpdate = async (force = false) => {
        if (!navigator.onLine || !regRef.current) return;
        const now = Date.now();
        const last = readLastCheck();
        if (!force && now - last < ONE_DAY_MS) return;

        writeLastCheck(now);
        try {
          await regRef.current.update();
        } catch {
          // ignore transient network errors
        }
      };

      // Check once on every app open when online
      void checkForUpdate(true);

      // Re-check once a day while the app stays open or when returning online/foreground
      const intervalId = window.setInterval(() => {
        void checkForUpdate(false);
      }, HOURLY_POLL_MS);

      const handleOnline = () => {
        void checkForUpdate(false);
      };

      const handleVisibility = () => {
        if (document.visibilityState === 'visible') {
          void checkForUpdate(false);
        }
      };

      window.addEventListener('online', handleOnline);
      document.addEventListener('visibilitychange', handleVisibility);

      cleanupRef.current = () => {
        window.clearInterval(intervalId);
        window.removeEventListener('online', handleOnline);
        document.removeEventListener('visibilitychange', handleVisibility);
      };
    },
    onRegisterError() {
      // fail silently so the calculator always remains usable
    },
  });

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  // Auto-dismiss one-time offline-ready notification after 4.5s
  useEffect(() => {
    if (!offlineReady) return;
    const timer = window.setTimeout(() => {
      setOfflineReady(false);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [offlineReady, setOfflineReady]);

  if (needRefresh) {
    return (
      <div
        role="alert"
        aria-live="polite"
        className="fixed bottom-20 md:bottom-5 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-full sm:max-w-md z-50 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 p-4 shadow-xl no-print"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <RefreshCw className="h-5 w-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
            <div className="space-y-1 min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
                نسخه جدید وام‌سنج آماده است
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                برای دریافت آخرین امکانات و بهبودها، برنامه را به‌روزرسانی کنید.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNeedRefresh(false)}
            aria-label="بستن پیام به‌روزرسانی"
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 mt-3.5">
          <button
            type="button"
            onClick={() => setNeedRefresh(false)}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer min-h-[38px]"
          >
            بعداً
          </button>
          <button
            type="button"
            onClick={() => void updateServiceWorker(true)}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 transition-colors cursor-pointer min-h-[38px]"
          >
            به‌روزرسانی الان
          </button>
        </div>
      </div>
    );
  }

  if (offlineReady) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 inline-flex items-center justify-center gap-2 max-w-[calc(100vw-2rem)] px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold shadow-lg text-center no-print"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>وام‌سنج ذخیره شد و بدون اینترنت هم کار می‌کند</span>
      </div>
    );
  }

  return null;
};

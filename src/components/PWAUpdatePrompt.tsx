import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, RefreshCw, X } from 'lucide-react';

const LAST_CHECK_KEY = 'vamsanj_last_update_check_ts';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const HOURLY_POLL_MS = 60 * 60 * 1000;
const PAGES_CACHE_NAME = 'pages-cache';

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

async function warmPagesCache() {
  if (!('caches' in window) || !navigator.onLine) return;
  try {
    const cache = await caches.open(PAGES_CACHE_NAME);
    const response = await fetch('/', { cache: 'no-store' });
    if (response.ok) {
      await cache.put('/', response.clone());
    }
  } catch {
    // ignore transient offline/network errors
  }
}

async function clearAppCachesAndReload() {
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== 'google-fonts-cache' && key !== 'gstatic-fonts-cache')
          .map((key) => caches.delete(key))
      );
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
    }
  } catch {
    // proceed to reload even if cache cleanup fails
  }
  const url = new URL(window.location.href);
  url.searchParams.set('v', String(Date.now()));
  window.location.replace(url.toString());
}

export const PWAUpdatePrompt: React.FC = () => {
  const regRef = useRef<ServiceWorkerRegistration | null>(null);
  const hadControllerRef = useRef<boolean>(false);
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const showTempStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const checkForUpdate = useCallback(async (force = false) => {
    if (!navigator.onLine || !regRef.current) return false;
    const now = Date.now();
    const last = readLastCheck();
    if (!force && now - last < ONE_DAY_MS) return false;

    writeLastCheck(now);
    try {
      await regRef.current.update();
      return Boolean(regRef.current.waiting || regRef.current.installing);
    } catch {
      return false;
    }
  }, []);

  const handleApplyUpdate = useCallback(async () => {
    if (isUpdating) return;
    setIsUpdating(true);

    const waiting = regRef.current?.waiting;
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
      // Fallback reload if controllerchange doesn't fire quickly on mobile Chrome
      window.setTimeout(() => {
        void clearAppCachesAndReload();
      }, 600);
      return;
    }

    await clearAppCachesAndReload();
  }, [isUpdating]);

  useEffect(() => {
    // Clean up temporary cache-bust query param (?v=...) after a forced reload
    try {
      const current = new URL(window.location.href);
      if (current.searchParams.has('v')) {
        current.searchParams.delete('v');
        window.history.replaceState({}, '', current.pathname + current.search + current.hash);
      }
    } catch {
      // ignore URL parsing issues
    }

    if (!('serviceWorker' in navigator)) return;

    // Only register production sw.js with updateViaCache: 'none' to prevent Chrome from serving stale sw.js
    if (!import.meta.env.PROD) return;

    hadControllerRef.current = Boolean(navigator.serviceWorker.controller);
    let disposed = false;

    const handleControllerChange = () => {
      if (disposed) return;
      if (hadControllerRef.current) {
        setNeedRefresh(true);
      } else {
        hadControllerRef.current = true;
        setOfflineReady(true);
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => {
        if (disposed) return;
        regRef.current = registration;

        // If an updated worker is already waiting when opened, prompt immediately
        if (registration.waiting && navigator.serviceWorker.controller) {
          setNeedRefresh(true);
        }

        registration.addEventListener('updatefound', () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed') {
              if (navigator.serviceWorker.controller) {
                setNeedRefresh(true);
              } else {
                setOfflineReady(true);
                void warmPagesCache();
              }
            }
          });
        });

        // Ensure current HTML is cached for offline usage & immediately check server for updates
        void warmPagesCache();
        void checkForUpdate(true);
      })
      .catch(() => {
        // fail silently so the calculator always stays usable
      });

    const intervalId = window.setInterval(() => {
      void checkForUpdate(false);
    }, HOURLY_POLL_MS);

    const handleOnline = () => {
      void warmPagesCache();
      void checkForUpdate(false);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate(false);
      }
    };

    const handleManualCheck = () => {
      if (!navigator.onLine) {
        showTempStatus('برای بررسی به‌روزرسانی، اتصال اینترنت لازم است');
        return;
      }
      showTempStatus('در حال بررسی و بارگذاری آخرین نسخه...');
      void clearAppCachesAndReload();
    };

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('vamsanj:force-update', handleManualCheck);

    return () => {
      disposed = true;
      window.clearInterval(intervalId);
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('vamsanj:force-update', handleManualCheck);
    };
  }, [checkForUpdate, showTempStatus]);

  useEffect(() => {
    if (!offlineReady) return;
    const timer = window.setTimeout(() => {
      setOfflineReady(false);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [offlineReady]);

  if (needRefresh) {
    return (
      <div
        role="alert"
        aria-live="polite"
        className="fixed bottom-20 md:bottom-5 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-full sm:max-w-md z-50 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 p-4 shadow-xl no-print"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <RefreshCw
              className={`h-5 w-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5 ${
                isUpdating ? 'animate-spin' : ''
              }`}
            />
            <div className="space-y-1 min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
                نسخه جدید وام‌سنج آماده است
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                برای دریافت آخرین امکانات و ظاهر جدید، برنامه را به‌روزرسانی کنید.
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
            disabled={isUpdating}
            onClick={() => void handleApplyUpdate()}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-70 transition-colors cursor-pointer min-h-[38px]"
          >
            {isUpdating ? 'در حال به‌روزرسانی...' : 'به‌روزرسانی الان'}
          </button>
        </div>
      </div>
    );
  }

  if (statusMessage) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 inline-flex items-center justify-center gap-2 max-w-[calc(100vw-2rem)] px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shadow-lg text-center no-print"
      >
        <RefreshCw className="h-3.5 w-3.5 shrink-0" />
        <span>{statusMessage}</span>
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

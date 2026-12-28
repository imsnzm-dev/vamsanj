import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    __VAMSANJ_READY__?: boolean;
  }
}

window.__VAMSANJ_READY__ = true;

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  private handleRecover = async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // ignore cleanup failures
    }
    try {
      localStorage.removeItem('vamsanj_scenarios_v1');
      localStorage.removeItem('vamsanj_prefs_v1');
    } catch {
      // ignore storage failures
    }
    const url = new URL(window.location.href);
    url.searchParams.set('v', String(Date.now()));
    window.location.replace(url.toString());
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center p-6 bg-slate-50 text-slate-900"
        >
          <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-center space-y-4">
            <h1 className="text-lg font-bold text-slate-900">
              خطا در بارگذاری صفحه وام‌سنج
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              ممکن است کش قدیمی مرورگر یا داده‌های ذخیره‌شده قبلی باعث بروز این مشکل شده باشد. با زدن دکمه زیر برنامه با نسخه تازه باز می‌شود.
            </p>
            <button
              type="button"
              onClick={() => void this.handleRecover()}
              className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
            >
              پاک‌سازی کش و باز کردن مجدد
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

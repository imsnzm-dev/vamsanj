import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    __VAMSANJ_READY__?: boolean;
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isRecovering: boolean;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '', isRecovering: false };
  private didNavigate = false;

  static getDerivedStateFromError(error: unknown): Partial<ErrorBoundaryState> {
    const msg =
      error instanceof Error
        ? `${error.name}: ${error.message}`
        : String(error || 'Unknown error');
    return { hasError: true, errorMessage: msg.slice(0, 180) };
  }

  componentDidCatch() {
    // Prevent the index.html boot timeout from overwriting our recovery UI.
    window.__VAMSANJ_READY__ = true;
  }

  private navigateOnce = () => {
    if (this.didNavigate) return;
    this.didNavigate = true;
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('v_rec');
      url.searchParams.set('v', String(Date.now()));
      window.location.assign(url.toString());
    } catch {
      try {
        window.location.reload();
      } catch {
        window.location.href = '/';
      }
    }
    window.setTimeout(() => {
      this.didNavigate = false;
      this.setState({ isRecovering: false });
    }, 3000);
  };

  private handleRecover = () => {
    if (this.state.isRecovering) return;
    this.setState({ isRecovering: true });

    try {
      localStorage.removeItem('vamsanj_scenarios_v1');
      localStorage.removeItem('vamsanj_prefs_v1');
      sessionStorage.removeItem('vamsanj_boot_recover');
    } catch {
      // ignore storage failures
    }

    // Hard 600ms ceiling so hanging caches/SW APIs can never freeze the recovery button
    const navTimer = window.setTimeout(this.navigateOnce, 600);
    const tasks: Promise<unknown>[] = [];

    try {
      if (window.caches && typeof window.caches.keys === 'function') {
        tasks.push(
          window.caches
            .keys()
            .then((keys) => Promise.all(keys.map((k) => window.caches.delete(k).catch(() => undefined))))
            .catch(() => undefined)
        );
      }
    } catch {
      // ignore cache errors
    }

    try {
      if (
        window.navigator &&
        window.navigator.serviceWorker &&
        typeof window.navigator.serviceWorker.getRegistrations === 'function'
      ) {
        tasks.push(
          window.navigator.serviceWorker
            .getRegistrations()
            .then((regs) => Promise.all(regs.map((r) => r.unregister().catch(() => undefined))))
            .catch(() => undefined)
        );
      }
    } catch {
      // ignore SW errors
    }

    if (tasks.length > 0) {
      Promise.all(tasks).then(
        () => {
          window.clearTimeout(navTimer);
          this.navigateOnce();
        },
        () => {
          window.clearTimeout(navTimer);
          this.navigateOnce();
        }
      );
    } else {
      window.clearTimeout(navTimer);
      this.navigateOnce();
    }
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
            {this.state.errorMessage && (
              <p
                dir="ltr"
                className="text-[11px] font-mono text-slate-500 bg-slate-100 rounded-lg px-3 py-2 break-words"
              >
                {this.state.errorMessage}
              </p>
            )}
            <button
              type="button"
              disabled={this.state.isRecovering}
              onClick={this.handleRecover}
              className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-70 text-white text-sm font-semibold cursor-pointer"
            >
              {this.state.isRecovering
                ? 'در حال پاک‌سازی و بارگذاری مجدد...'
                : 'پاک‌سازی کش و باز کردن مجدد'}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}

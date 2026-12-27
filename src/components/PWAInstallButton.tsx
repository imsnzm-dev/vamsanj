import React, { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'toolbar' | 'promo';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'toolbar',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'promo' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-3 text-sm font-bold rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
        >
          <Smartphone className="h-4 w-4 shrink-0" />
          <span>نصب وب‌اپ (بدون دانلود)</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          title="افزودن فوری به صفحه اصلی گوشی بدون دانلود فایل نصبی"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-teal-600/40 dark:border-teal-500/40 bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span>نصب وب‌اپ</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl space-y-4 safe-pb"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="آیکون وام‌سنج"
                  className="h-11 w-11 rounded-xl shrink-0"
                />
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    نصب وب‌اپ وام‌سنج
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    بدون نیاز به دانلود فایل و بدون اشغال حافظه
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="بستن"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-teal-800 dark:text-teal-300 bg-teal-50/80 dark:bg-teal-950/40 rounded-lg px-3 py-2 leading-relaxed">
              این یک <strong>وب‌اپلیکیشن سبک</strong> است؛ هیچ فایلی دانلود نمی‌شود، حجم گوشی شما پر نمی‌شود و حتی بدون اینترنت هم تمام محاسبات بانکی در دسترس شماست.
            </p>

            {isIOS ? (
              <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="h-6 w-6 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    ۱
                  </span>
                  <span>
                    در نوار پایین مرورگر سافاری، دکمه اشتراک‌گذاری{' '}
                    <Share className="inline h-4 w-4 text-teal-700 dark:text-teal-400 align-text-bottom mx-0.5" />{' '}
                    را لمس کنید.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="h-6 w-6 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    ۲
                  </span>
                  <span>
                    منو را به پایین اسکرول کنید و گزینه افزودن به صفحه اصلی{' '}
                    <PlusSquare className="inline h-4 w-4 text-teal-700 dark:text-teal-400 align-text-bottom mx-0.5" />{' '}
                    را انتخاب کنید.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="h-6 w-6 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    ۳
                  </span>
                  <span>روی تأیید (افزودن) بزنید تا آیکون وام‌سنج کنار برنامه‌هایتان قرار بگیرد.</span>
                </li>
              </ol>
            ) : (
              <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                <p>
                  در مرورگر کروم یا اج، روی منوی سه‌نقطه بالای صفحه بزنید و گزینه نصب برنامه یا افزودن به صفحه اصلی را انتخاب کنید.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  در یک ثانیه مثل یک اپلیکیشن واقعی، تمام‌صفحه و آفلاین روی گوشی شما باز می‌شود.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
};

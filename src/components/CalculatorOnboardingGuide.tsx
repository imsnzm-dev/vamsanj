import React, { useState } from 'react';
import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Landmark,
  Lightbulb,
  ShoppingBag,
} from 'lucide-react';
import { DigitMode, formatDigits } from '../utils/formatters';
import { PresetCategoryId } from '../utils/loanMath';

interface CalculatorOnboardingGuideProps {
  activeCategory: PresetCategoryId;
  digits: DigitMode;
}

interface TipSlide {
  title: string;
  body: string;
}

const USEFUL_TIPS: TipSlide[] = [
  {
    title: 'فریب کارمزد کم را نخورید',
    body: 'وام ۴ درصد همراه با هزینه خرید امتیاز یا اوراق تسه، اغلب از وام ۲۳ درصد بانکی گران‌تر تمام می‌شود. همیشه «نرخ واقعی (APR)» را معیار تصمیم‌گیری قرار دهید.',
  },
  {
    title: 'اختلاف قیمت نقد و قسطی، سود پنهان است',
    body: 'در خرید اقساطی اگر قیمت کالا در پلتفرم بالاتر از بازار نقد باشد، این اختلاف عملاً بخشی از سود شماست. با ثبت قیمت نقد بازار، هزینه واقعی را دقیق ببینید.',
  },
  {
    title: 'زمان آزادسازی سپرده همه‌چیز را عوض می‌کند',
    body: 'اگر پول شما تا پایان اقساط مسدود بماند، سود از دست‌رفته آن بسیار بیشتر از حالتی است که سپرده هنگام دریافت وام آزاد می‌شود.',
  },
  {
    title: 'قسط اول در روز خرید را لحاظ کنید',
    body: 'در بیشتر پلتفرم‌های خرید قسطی، اولین قسط همان لحظه خرید کسر می‌شود؛ بنابراین مدت واقعی بازپرداخت کوتاه‌تر و نرخ واقعی بالاتر از ظاهر قضیه است.',
  },
  {
    title: 'قبل از امضا، چند گزینه را کنار هم بگذارید',
    body: 'هر پیشنهاد را با دکمه «ذخیره سناریو» ثبت کنید و در بخش مقایسه کنار هم ببینید تا ارزان‌ترین راه تأمین مالی را بدون حدس و گمان انتخاب کنید.',
  },
  {
    title: 'کارمزدهای ریز را دست‌کم نگیرید',
    body: 'کارمزد کسرشده در ابتدا، هزینه اشتراک، اعتبارسنجی یا بیمه از خالص دریافتی شما کم می‌کنند. وام‌سنج همه این موارد را با روش استاندارد IRR در یک نرخ واحد جمع می‌کند.',
  },
];

export const CalculatorOnboardingGuide: React.FC<CalculatorOnboardingGuideProps> = ({
  activeCategory,
  digits,
}) => {
  const isFintech = activeCategory === 'fintech';
  const [tipIndex, setTipIndex] = useState<number>(() =>
    Math.floor(Math.random() * USEFUL_TIPS.length)
  );

  const currentTip = USEFUL_TIPS[tipIndex];

  const handleNext = () => {
    setTipIndex((prev) => (prev + 1) % USEFUL_TIPS.length);
  };

  const handlePrev = () => {
    setTipIndex((prev) => (prev - 1 + USEFUL_TIPS.length) % USEFUL_TIPS.length);
  };

  return (
    <div className="space-y-5 no-print">
      {/* Main Selection Prompt Card */}
      <section
        aria-label="راهنمای انتخاب نوع وام یا پلتفرم"
        className="rounded-2xl border border-dashed border-teal-300 dark:border-teal-800/80 bg-white dark:bg-slate-900 px-5 py-8 sm:px-8 sm:py-10 text-center shadow-xs"
      >
        <div className="max-w-2xl mx-auto space-y-5">
          {/* Graphic Pointer Icon */}
          <div className="flex flex-col items-center gap-2">
            <span className="inline-flex items-center justify-center h-9 w-9 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 animate-bounce">
              <ArrowUp className="h-5 w-5" strokeWidth={2.5} />
            </span>
            <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-gradient-to-br from-teal-600 to-teal-800 dark:from-teal-500 dark:to-teal-700 text-white shadow-md">
              {isFintech ? (
                <ShoppingBag className="h-8 w-8" strokeWidth={1.8} />
              ) : (
                <Landmark className="h-8 w-8" strokeWidth={1.8} />
              )}
            </div>
          </div>

          {/* Bold Clear Headline */}
          <div className="space-y-3">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-slate-50 leading-snug tracking-tight [text-wrap:balance]">
              {isFintech
                ? 'پلتفرم خرید قسطی موردنظرتان را از بالا انتخاب کنید'
                : 'نوع وام موردنظرتان را از بالا انتخاب کنید'}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto">
              {isFintech
                ? 'اگر نام پلتفرم دقیقاً در فهرست نیست، نزدیک‌ترین پلتفرم به شرایط مدنظرتان را انتخاب کنید. پس از باز شدن فرم، قادر به ویرایش کلیه شرایط و جزئیات (قیمت کالا، قیمت نقد بازار، تعداد و مبلغ اقساط، کارمزد و هزینه‌های جانبی) هستید.'
                : 'اگر طرح دقیقاً در فهرست نیست، نزدیک‌ترین وام یا بانک به شرایط مدنظرتان را انتخاب کنید. پس از باز شدن فرم، قادر به ویرایش کلیه شرایط و جزئیات (مبلغ وام، مدت بازپرداخت، نرخ کارمزد، هزینه امتیاز، دوره تنفس و سپرده مسدودی) هستید.'}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-teal-700 dark:text-teal-300">
              {isFintech
                ? 'همچنین از دکمه «مقایسه همزمان ۲ پلتفرم» در بالا می‌توانید دو پیشنهاد را کنار هم بسنجید.'
                : 'هیچ عددی ثابت و قفل‌شده نیست؛ تمام مقادیر مطابق شرایط واقعی شما تنظیم می‌شوند.'}
            </p>
          </div>

          {/* Concise 3-Step Data Entry Guide */}
          <div className="pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-right">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 p-4 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-extrabold shrink-0">
                  {formatDigits(1, digits)}
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isFintech ? 'نزدیک‌ترین پلتفرم را بزنید' : 'نزدیک‌ترین وام را بزنید'}
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {isFintech
                  ? 'پلتفرم دلخواه یا نزدیک‌ترین گزینه به شرایط خودتان را از ردیف بالا انتخاب کنید.'
                  : 'نوع وام دلخواه یا نزدیک‌ترین طرح بانکی به شرایط خودتان را از ردیف بالا انتخاب کنید.'}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 p-4 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-extrabold shrink-0">
                  {formatDigits(2, digits)}
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  شرایط واقعی را بنویسید
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {isFintech
                  ? 'قیمت کالا در پلتفرم، قیمت نقد بازار، تعداد اقساط و کارمزد اعلام‌شده را دقیق وارد کنید.'
                  : 'مبلغ وام، مدت بازپرداخت، نرخ کارمزد و هزینه امتیاز یا سپرده مسدودی را وارد کنید.'}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 p-4 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-extrabold shrink-0">
                  {formatDigits(3, digits)}
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  سود واقعی را بسنجید
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                قسط ماهانه، نرخ واقعی (APR)، نمودار ترکیب پرداخت‌ها و جدول اقساط شمسی را فوراً ببینید.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Single-Tip Slide Card */}
      <section
        aria-label="نکات کاربردی وام‌سنج"
        className="rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 px-4 py-4 sm:px-6 sm:py-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="inline-flex items-center justify-center h-9 w-9 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5">
              <Lightbulb className="h-5 w-5" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  نکته {formatDigits(tipIndex + 1, digits)} از {formatDigits(USEFUL_TIPS.length, digits)}
                </span>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {currentTip.title}
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {currentTip.body}
              </p>
            </div>
          </div>

          {/* Slide Navigation Controls */}
          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-amber-200/60 dark:border-amber-900/40">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="اسلاید نکات">
              {USEFUL_TIPS.map((tip, idx) => {
                const active = idx === tipIndex;
                return (
                  <button
                    key={tip.title}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`نکته ${formatDigits(idx + 1, digits)}`}
                    onClick={() => setTipIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      active
                        ? 'w-5 bg-amber-600 dark:bg-amber-400'
                        : 'w-2 bg-amber-300/80 dark:bg-amber-800 hover:bg-amber-400'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-1 mr-1">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="نکته قبلی"
                className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-amber-300/80 dark:border-amber-800 bg-white/80 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="نکته بعدی"
                className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-amber-300/80 dark:border-amber-800 bg-white/80 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

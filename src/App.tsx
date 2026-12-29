import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Calculator,
  ChevronDown,
  ChevronUp,
  Moon,
  Percent,
  PiggyBank,
  RotateCcw,
  Scale,
  Sun,
} from 'lucide-react';
import {
  CurrencyUnit,
  DigitMode,
  formatDigits,
  formatMoney,
  formatPercent,
  parseNumericInput,
} from './utils/formatters';
import {
  calculateLoan,
  DEFAULT_LOAN_INPUT,
  GRACE_MODE_LABELS,
  GraceMode,
  LoanInput,
  LOAN_METHOD_LABELS,
  LoanMethod,
  LoanPreset,
  PRESET_PLATFORMS,
  PresetCategoryId,
  resolveScoreCost,
  SavedScenario,
} from './utils/loanMath';
import { MoneyInput } from './components/MoneyInput';
import {
  BalanceCurveChart,
  PaymentBreakdownBar,
  RateComparisonChart,
} from './components/Charts';
import { AmortizationTable } from './components/AmortizationTable';
import { ScoreEquivalenceTab } from './components/ScoreEquivalenceTab';
import { ReverseSolverTab } from './components/ReverseSolverTab';
import { DepositLoanTab } from './components/DepositLoanTab';
import { ToolsAndCompareTab } from './components/ToolsAndCompareTab';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';
import { PWAUpdatePrompt } from './components/PWAUpdatePrompt';
import { DepositLockControls } from './components/DepositLockControls';
import { PresetPicker } from './components/PresetPicker';
import { PlatformCompareCard } from './components/PlatformCompareCard';
import { CalculatorOnboardingGuide } from './components/CalculatorOnboardingGuide';

type AppTab = 'calculator' | 'score' | 'reverse' | 'deposit' | 'compare';

const STORAGE_SCENARIOS_KEY = 'vamsanj_scenarios_v1';
const STORAGE_PREFS_KEY = 'vamsanj_prefs_v1';

const NAV_ITEMS: { id: AppTab; label: string; shortLabel: string; icon: typeof Calculator }[] = [
  { id: 'calculator', label: 'ماشین‌حساب وام', shortLabel: 'وام', icon: Calculator },
  { id: 'score', label: 'امتیاز و سود واقعی', shortLabel: 'امتیاز', icon: Percent },
  { id: 'reverse', label: 'محاسبه معکوس', shortLabel: 'معکوس', icon: ArrowLeftRight },
  { id: 'deposit', label: 'خواب سپرده', shortLabel: 'سپرده', icon: PiggyBank },
  { id: 'compare', label: 'مقایسه و ابزارها', shortLabel: 'مقایسه', icon: Scale },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('calculator');
  const [input, setInput] = useState<LoanInput>(DEFAULT_LOAN_INPUT);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showScoreSectionInFintech, setShowScoreSectionInFintech] = useState(false);
  const [activeCategory, setActiveCategory] = useState<PresetCategoryId>('qarz');
  const [activePlatformId, setActivePlatformId] = useState<string | null>(null);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [loadedFromScenario, setLoadedFromScenario] = useState(false);
  const [comparePlatformsMode, setComparePlatformsMode] = useState(false);
  const [chartView, setChartView] = useState<'rates' | 'balance'>('rates');

  const [unit, setUnit] = useState<CurrencyUnit>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_PREFS_KEY) || '{}');
      return saved.unit === 'rial' ? 'rial' : 'toman';
    } catch {
      return 'toman';
    }
  });

  const [digits, setDigits] = useState<DigitMode>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_PREFS_KEY) || '{}');
      return saved.digits === 'en' ? 'en' : 'fa';
    } catch {
      return 'fa';
    }
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_PREFS_KEY) || '{}');
      return Boolean(saved.isDark);
    } catch {
      return false;
    }
  });

  const [scenarios, setScenarios] = useState<SavedScenario[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SCENARIOS_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item): item is SavedScenario => {
          if (!item || typeof item !== 'object') return false;
          const sc = item as Partial<SavedScenario>;
          if (typeof sc.id !== 'string' || typeof sc.name !== 'string') return false;
          if (!sc.summary || typeof sc.summary !== 'object') return false;
          if (!sc.input || typeof sc.input !== 'object') return false;
          const s = sc.summary as Partial<SavedScenario['summary']>;
          return (
            Number.isFinite(s.amount) &&
            Number.isFinite(s.installmentCount) &&
            Number.isFinite(s.regularInstallment) &&
            typeof s.method === 'string' &&
            s.method in LOAN_METHOD_LABELS
          );
        })
        .slice(0, 12);
    } catch {
      return [];
    }
  });

  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    (window as unknown as { __VAMSANJ_READY__?: boolean }).__VAMSANJ_READY__ = true;
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeColor = isDark ? '#0b1120' : '#0f766e';
    const metaTags = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
    for (let i = 0; i < metaTags.length; i++) {
      metaTags[i].content = themeColor;
    }
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify({ unit, digits, isDark }));
    } catch {
      // ignore storage quota errors
    }
  }, [unit, digits, isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SCENARIOS_KEY, JSON.stringify(scenarios));
    } catch {
      // ignore storage quota errors
    }
  }, [scenarios]);

  // Keep canonical URL and OpenGraph absolute URLs synced with deployed origin
  useEffect(() => {
    const currentUrl = window.location.origin + window.location.pathname;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = currentUrl;

    const setMeta = (attr: 'property' | 'name', key: string, value: string) => {
      let tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      tag.content = value;
    };

    const ogImgAbs = `${window.location.origin}/src/assets/images/vamsanj_og_banner_1798361569490.jpg`;
    setMeta('property', 'og:url', currentUrl);
    setMeta('property', 'og:image', ogImgAbs);
    setMeta('name', 'twitter:image', ogImgAbs);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const result = useMemo(() => calculateLoan(input), [input]);
  const currentScoreCost = resolveScoreCost(input);

  const updateInput = (patch: Partial<LoanInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const applyPresetObject = (
    preset: LoanPreset,
    platformId: string,
    category: PresetCategoryId
  ) => {
    setActiveCategory(category);
    setActivePlatformId(platformId);
    setActivePresetId(preset.id);
    setLoadedFromScenario(false);
    if (category === 'fintech') {
      setShowScoreSectionInFintech(false);
    }
    setInput((prev) => ({
      ...DEFAULT_LOAN_INPUT,
      benchmarkRate: prev.benchmarkRate,
      ...preset.config,
    }));
    showToast(`قالب «${preset.name}» بارگذاری شد.`);
  };

  const handleSelectCategory = (category: PresetCategoryId) => {
    setActiveCategory(category);
    setActivePlatformId(null);
    setActivePresetId(null);
    setLoadedFromScenario(false);
    if (category !== 'fintech') {
      setComparePlatformsMode(false);
    }
  };

  const handleSelectPlatform = (platformId: string) => {
    const platform = PRESET_PLATFORMS.find((p) => p.id === platformId);
    if (!platform || platform.variants.length === 0) return;
    setComparePlatformsMode(false);
    setLoadedFromScenario(false);
    applyPresetObject(platform.variants[0], platform.id, platform.category);
  };

  const handleSaveScenario = () => {
    if (activeTab === 'calculator' && activePlatformId === null && !loadedFromScenario) {
      showToast('ابتدا نوع وام یا پلتفرم را از ردیف بالا انتخاب کنید.');
      return;
    }
    const baseName = input.title?.trim() || 'وام';
    const scoreTag =
      currentScoreCost > 0
        ? ` (امتیاز ${formatPercent((currentScoreCost / Math.max(1, input.amount)) * 100, digits, 0)})`
        : '';
    const item: SavedScenario = {
      id: `${Date.now()}`,
      name: `${baseName}${scoreTag}`,
      createdAt: new Date().toISOString(),
      input: { ...input },
      summary: {
        amount: input.amount,
        nominalRate: result.nominalRate,
        scoreCost: result.scoreCost,
        equivalentNominalAPR: result.equivalentNominalAPR,
        effectiveAnnualRate: result.effectiveAnnualRate,
        regularInstallment: result.regularInstallment,
        netCashReceived: result.netCashReceived,
        totalCostOfBorrowing: result.totalCostOfBorrowing,
        installmentCount: input.installmentCount,
        method: input.method,
        aprValid: result.aprValid,
        hasMultipleIRRRoots: result.hasMultipleIRRRoots,
      },
    };
    setScenarios((prev) => [item, ...prev].slice(0, 12));
    showToast('سناریو در بخش مقایسه ذخیره شد.');
  };

  const handleLoadScenario = (sc: SavedScenario) => {
    setInput({ ...DEFAULT_LOAN_INPUT, ...sc.input });
    setActivePlatformId(null);
    setActivePresetId(null);
    setLoadedFromScenario(true);
    setActiveTab('calculator');
    showToast(`سناریوی «${sc.name}» بارگذاری شد.`);
  };

  const isFintechFocused = activeCategory === 'fintech';
  const showCalculatorPanel = activePlatformId !== null || loadedFromScenario;
  const hasActiveScoreSettings =
    input.scoreCostMode !== 'amount' || input.scoreCostAmount > 0;
  const shouldShowScoreControls =
    !isFintechFocused || showScoreSectionInFintech || hasActiveScoreSettings;
  const showInlineUpfrontFee = isFintechFocused || input.upfrontFee > 0;
  const canUseFirstAtPurchase =
    input.method === 'annuity' || input.method === 'zero_fee';

  return (
    <div className="min-h-screen min-h-dvh overflow-x-clip flex flex-col bg-[#F6F8FA] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 safe-pt bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('calculator')}
            className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            وام‌سنج
          </button>

          {/* Zone 2: 5 concise single-line nav links (desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'text-teal-700 dark:text-teal-400 border-teal-700 dark:border-teal-400 font-semibold'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleSaveScenario}
              className="px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
            >
              ذخیره سناریو
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3.5 sm:px-6 pt-4 pb-24 md:py-6 space-y-4 md:space-y-6">
        {/* Workspace Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 md:gap-4 no-print">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight [text-wrap:balance]">
              {activeTab === 'calculator' && 'محاسبه دقیق اقساط وام و سود واقعی'}
              {activeTab === 'score' && 'معادل‌سازی هزینه خرید امتیاز و اوراق'}
              {activeTab === 'reverse' && 'محاسبه معکوس و کشف نرخ سود پنهان'}
              {activeTab === 'deposit' && 'محاسبه خواب سپرده و هزینه فرصت'}
              {activeTab === 'compare' && 'مقایسه سناریوها و ابزارهای بانکی'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {activeTab === 'calculator' &&
                'پلتفرم‌های اقساطی، قرض‌الحسنه و بانکی با قابلیت ویرایش کامل هر شرط'}
              {activeTab === 'score' &&
                'تحلیل دقیق جهش درصد سود وام با خرید امتیاز و اوراق'}
              {activeTab === 'reverse' &&
                'کشف نرخ واقعی از روی قسط و مقایسه خرید نقدی و اقساطی'}
              {activeTab === 'deposit' &&
                'مقایسه خواباندن سپرده و خرید امتیاز آماده بر اساس سود بانکی'}
              {activeTab === 'compare' &&
                `${formatDigits(scenarios.length, digits)} سناریو · تسویه زودهنگام · پرداخت اضافه · جریمه دیرکرد · مبدل نرخ`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Unit toggle */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setUnit('toman')}
                className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer ${
                  unit === 'toman'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                تومان
              </button>
              <button
                type="button"
                onClick={() => setUnit('rial')}
                className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer ${
                  unit === 'rial'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                ریال
              </button>
            </div>

            {/* Digit toggle */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setDigits('fa')}
                className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer ${
                  digits === 'fa'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                ۱۲۳
              </button>
              <button
                type="button"
                onClick={() => setDigits('en')}
                className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer ${
                  digits === 'en'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                123
              </button>
            </div>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label="تغییر تم روشن و تاریک"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <PWAInstallButton />

            {activeTab === 'calculator' && (
              <button
                type="button"
                onClick={() => {
                  setInput(DEFAULT_LOAN_INPUT);
                  setActivePlatformId(null);
                  setActivePresetId(null);
                  setLoadedFromScenario(false);
                  setShowScoreSectionInFintech(false);
                  showToast('مقادیر به حالت پیش‌فرض بازگشت.');
                }}
                aria-label="بازنشانی"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Toast */}
        {toast && (
          <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] text-center px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shadow-lg no-print">
            {toast}
          </div>
        )}

        {/* TAB 1: Main Loan Calculator */}
        {activeTab === 'calculator' && (
          <div className="space-y-5">
            {/* 2-Level Main Branch -> Sub-Branch Platform Picker */}
            <PresetPicker
              activeCategory={activeCategory}
              activePlatformId={activePlatformId}
              activePresetId={activePresetId}
              onSelectCategory={handleSelectCategory}
              onSelectPlatform={handleSelectPlatform}
              onSelectPreset={applyPresetObject}
            />

            {/* Fintech Mode Toggle: Single vs Side-by-Side 2-Platform Comparison */}
            {isFintechFocused && (
              <div className="flex items-center justify-start no-print">
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 max-w-full overflow-x-auto clean-scroll text-[11px] sm:text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setComparePlatformsMode(false)}
                    className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                      !comparePlatformsMode
                        ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    محاسبه یک پلتفرم
                  </button>
                  <button
                    type="button"
                    onClick={() => setComparePlatformsMode(true)}
                    className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                      comparePlatformsMode
                        ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    مقایسه همزمان ۲ پلتفرم
                  </button>
                </div>
              </div>
            )}

            {isFintechFocused && comparePlatformsMode ? (
              <PlatformCompareCard
                unit={unit}
                digits={digits}
                initialMarketPrice={input.marketCashPrice}
              />
            ) : !showCalculatorPanel ? (
              <CalculatorOnboardingGuide
                activeCategory={activeCategory}
                digits={digits}
              />
            ) : (
            <>
            {/* 2-Column Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Simplified Inputs Panel */}
              <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 no-print">
                {/* Loan / Purchase Amount */}
                <MoneyInput
                  id="loan-amount"
                  label={isFintechFocused ? 'قیمت کالا در پلتفرم' : 'مبلغ وام'}
                  value={input.amount}
                  onChange={(val) => updateInput({ amount: val })}
                  unit={unit}
                  digits={digits}
                  showSlider
                  min={isFintechFocused ? 1_000_000 : 10_000_000}
                  max={isFintechFocused ? 500_000_000 : 2_000_000_000}
                  sliderStep={isFintechFocused ? 1_000_000 : 10_000_000}
                  quickValues={
                    isFintechFocused
                      ? [
                          { label: '۱۰ م', value: 10_000_000 },
                          { label: '۲۰ م', value: 20_000_000 },
                          { label: '۵۰ م', value: 50_000_000 },
                          { label: '۱۰۰ م', value: 100_000_000 },
                        ]
                      : [
                          { label: '۵۰ م', value: 50_000_000 },
                          { label: '۱۰۰ م', value: 100_000_000 },
                          { label: '۳۰۰ م', value: 300_000_000 },
                          { label: '۵۰۰ م', value: 500_000_000 },
                        ]
                  }
                />

                {/* Optional Market Cash Price for goods/BNPL */}
                {isFintechFocused && (
                  <MoneyInput
                    id="market-cash-price"
                    label="قیمت نقدی همین کالا در بازار یا سایت دیگر (اختیاری)"
                    value={input.marketCashPrice || 0}
                    onChange={(val) => updateInput({ marketCashPrice: val })}
                    unit={unit}
                    digits={digits}
                    showWords={false}
                    hint={
                      result.marketPriceDiff > 0
                        ? `+${formatMoney(result.marketPriceDiff, unit, digits)} گران‌تر از بازار`
                        : result.marketPriceDiff < 0
                        ? `${formatMoney(Math.abs(result.marketPriceDiff), unit, digits)} ارزان‌تر از بازار`
                        : 'برای کشف سود واقعی اختلاف قیمت'
                    }
                    quickValues={[
                      { label: 'حذف مقایسه', value: 0 },
                      { label: 'برابر قیمت پلتفرم', value: input.amount },
                    ]}
                  />
                )}

                {/* Core 2-column row: Rate + Installments */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="loan-rate"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      سود / کارمزد سالانه (٪)
                    </label>
                    <input
                      id="loan-rate"
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      disabled={input.method === 'zero_fee'}
                      value={input.method === 'zero_fee' ? '۰' : formatDigits(input.annualRate, digits)}
                      onChange={(e) =>
                        updateInput({
                          annualRate: Math.min(200, parseNumericInput(e.target.value, true)),
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2.5 px-3 text-right text-sm font-semibold tabular-nums disabled:opacity-50 focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="loan-count"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      تعداد اقساط (ماه)
                    </label>
                    <input
                      id="loan-count"
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={formatDigits(input.installmentCount, digits)}
                      onChange={(e) =>
                        updateInput({
                          installmentCount: Math.max(1, Math.min(600, parseNumericInput(e.target.value))),
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2.5 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Compact quick chips */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-slate-400">نرخ:</span>
                    {[0, 2, 4, 23].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() =>
                          updateInput({
                            annualRate: r,
                            method:
                              r === 0
                                ? 'zero_fee'
                                : input.method === 'zero_fee'
                                ? 'annuity'
                                : input.method,
                          })
                        }
                        className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-600 cursor-pointer"
                      >
                        {formatPercent(r, digits, 0)}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-slate-400">قسط:</span>
                    {[1, 4, 12, 24, 36].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => updateInput({ installmentCount: m })}
                        className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-600 cursor-pointer"
                      >
                        {formatDigits(m, digits)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Calculation Formula */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label
                    htmlFor="loan-method"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-300 block"
                  >
                    فرمول محاسبه اقساط
                  </label>
                  <select
                    id="loan-method"
                    value={input.method}
                    onChange={(e) => {
                      const nextMethod = e.target.value as LoanMethod;
                      updateInput({
                        method: nextMethod,
                        ...(nextMethod !== 'annuity' && nextMethod !== 'zero_fee'
                          ? { firstInstallmentAtPurchase: false }
                          : {}),
                      });
                    }}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2.5 px-3 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                  >
                    {Object.entries(LOAN_METHOD_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>

                  {canUseFirstAtPurchase && (
                    <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer select-none">
                      <span className="text-xs text-slate-600 dark:text-slate-300">
                        قسط اول در لحظه خرید پرداخت می‌شود (مدل ۴ قسطه)
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(input.firstInstallmentAtPurchase)}
                        onChange={(e) =>
                          updateInput({ firstInstallmentAtPurchase: e.target.checked })
                        }
                        className="h-4 w-4 accent-teal-700 rounded shrink-0"
                      />
                    </label>
                  )}
                </div>

                {/* Inline Platform / Upfront Fee (prominent for fintech BNPL & leasing) */}
                {showInlineUpfrontFee && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <MoneyInput
                      label="کارمزد / زیرساخت / تفاوت قیمت نقد و اقساط"
                      value={input.upfrontFee}
                      onChange={(v) => updateInput({ upfrontFee: v })}
                      unit={unit}
                      digits={digits}
                      showWords={false}
                      hint={
                        input.upfrontFee > 0 && input.amount > 0
                          ? formatPercent((input.upfrontFee / input.amount) * 100, digits, 1)
                          : undefined
                      }
                      quickValues={[
                        { label: '۰', value: 0 },
                        { label: '۵٪', value: Math.round(input.amount * 0.05) },
                        { label: '۱۰٪', value: Math.round(input.amount * 0.1) },
                      ]}
                    />
                  </div>
                )}

                {/* Graduated Loan Options */}
                {(input.method === 'graduated_pct' || input.method === 'graduated_fixed') && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {input.method === 'graduated_pct'
                          ? 'افزایش هر پله (٪)'
                          : `افزایش هر پله (${unit === 'toman' ? 'تومان' : 'ریال'})`}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        dir="ltr"
                        value={formatDigits(input.stepValue, digits)}
                        onChange={(e) =>
                          updateInput({ stepValue: parseNumericInput(e.target.value, true) })
                        }
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        هر چند قسط یک پله؟
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        value={formatDigits(input.stepEveryInstallments, digits)}
                        onChange={(e) =>
                          updateInput({
                            stepEveryInstallments: Math.max(1, parseNumericInput(e.target.value)),
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums"
                      />
                    </div>
                  </div>
                )}

                {/* Score Purchase / Deposit Lock Section (open in Qarz/Bank, 1-tap toggle in Fintech) */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  {isFintechFocused && !hasActiveScoreSettings ? (
                    <button
                      type="button"
                      onClick={() => setShowScoreSectionInFintech((s) => !s)}
                      className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 cursor-pointer py-1"
                    >
                      <span>هزینه خرید امتیاز / مسدودی سپرده (اختیاری)</span>
                      {showScoreSectionInFintech ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        هزینه خرید امتیاز / مسدودی سپرده
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('score')}
                        className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                      >
                        تحلیل کامل
                      </button>
                    </div>
                  )}

                  {shouldShowScoreControls && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                        {(
                          [
                            { id: 'amount', label: 'مبلغ ثابت' },
                            { id: 'deposit_lock', label: 'مسدودی سپرده' },
                            { id: 'percent', label: 'درصد از وام' },
                            { id: 'units', label: 'تعداد × قیمت' },
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => updateInput({ scoreCostMode: m.id })}
                            className={`py-2 px-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                              input.scoreCostMode === m.id
                                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>

                      {input.scoreCostMode === 'deposit_lock' && (
                        <DepositLockControls
                          input={input}
                          result={result}
                          onUpdate={updateInput}
                          unit={unit}
                          digits={digits}
                        />
                      )}

                      {input.scoreCostMode === 'amount' && (
                        <MoneyInput
                          label="مبلغ پرداختی بابت امتیاز / اوراق"
                          value={input.scoreCostAmount}
                          onChange={(val) => updateInput({ scoreCostAmount: val })}
                          unit={unit}
                          digits={digits}
                          showWords={false}
                          hint={
                            currentScoreCost > 0 && input.amount > 0
                              ? formatPercent((currentScoreCost / input.amount) * 100, digits, 1)
                              : undefined
                          }
                          quickValues={[
                            { label: '۰', value: 0 },
                            { label: '۱۰٪', value: Math.round(input.amount * 0.1) },
                            { label: '۲۰٪', value: Math.round(input.amount * 0.2) },
                            { label: '۳۰٪', value: Math.round(input.amount * 0.3) },
                          ]}
                        />
                      )}

                      {input.scoreCostMode === 'percent' && (
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs tabular-nums">
                            <span className="text-slate-600 dark:text-slate-300">
                              درصد هزینه خرید امتیاز
                            </span>
                            <span className="font-bold text-amber-700 dark:text-amber-400">
                              {formatPercent(input.scoreCostPercent, digits, 1)} ·{' '}
                              {formatMoney(currentScoreCost, unit, digits, true)}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={50}
                            step={0.5}
                            value={Math.min(50, input.scoreCostPercent)}
                            onChange={(e) => updateInput({ scoreCostPercent: Number(e.target.value) })}
                            className="bank-slider w-full"
                          />
                        </div>
                      )}

                      {input.scoreCostMode === 'units' && (
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              تعداد برگ اوراق
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              dir="ltr"
                              value={formatDigits(input.scoreUnitCount, digits)}
                              onChange={(e) =>
                                updateInput({ scoreUnitCount: parseNumericInput(e.target.value) })
                              }
                              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              قیمت هر برگ ({unit === 'toman' ? 'تومان' : 'ریال'})
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              dir="ltr"
                              value={formatDigits(
                                unit === 'rial'
                                  ? Math.round(input.scoreUnitPrice * 10)
                                  : Math.round(input.scoreUnitPrice),
                                digits
                              )}
                              onChange={(e) => {
                                const raw = parseNumericInput(e.target.value);
                                updateInput({ scoreUnitPrice: unit === 'rial' ? raw / 10 : raw });
                              }}
                              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums"
                            />
                          </div>
                          <p className="col-span-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            مجموع: <strong className="text-amber-700 dark:text-amber-400">{formatMoney(currentScoreCost, unit, digits, true)}</strong>
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Expandable Advanced Options */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((s) => !s)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 cursor-pointer py-1"
                  >
                    <span>تنظیمات پیشرفته (فاصله اقساط، تنفس، بیمه، مسدودی وام)</span>
                    {showAdvanced ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>

                  {showAdvanced && (
                    <div className="pt-4 space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label
                            htmlFor="loan-interval"
                            className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            فاصله بین اقساط (ماه)
                          </label>
                          <input
                            id="loan-interval"
                            type="text"
                            inputMode="numeric"
                            dir="ltr"
                            value={formatDigits(input.intervalMonths, digits)}
                            onChange={(e) =>
                              updateInput({
                                intervalMonths: Math.max(1, Math.min(24, parseNumericInput(e.target.value))),
                              })
                            }
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            دوره تنفس (ماه)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            dir="ltr"
                            value={formatDigits(input.graceMonths, digits)}
                            onChange={(e) => {
                              const gm = Math.max(0, Math.min(60, parseNumericInput(e.target.value)));
                              updateInput({
                                graceMonths: gm,
                                graceMode:
                                  gm > 0 && input.graceMode === 'none'
                                    ? 'compound'
                                    : gm === 0
                                    ? 'none'
                                    : input.graceMode,
                              });
                            }}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums"
                          />
                        </div>
                      </div>

                      {input.graceMonths > 0 && (
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            نحوه محاسبه سود تنفس
                          </label>
                          <select
                            value={input.graceMode}
                            onChange={(e) =>
                              updateInput({ graceMode: e.target.value as GraceMode })
                            }
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-2 text-xs"
                          >
                            {Object.entries(GRACE_MODE_LABELS).map(([k, lbl]) => (
                              <option key={k} value={k}>
                                {lbl}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {!showInlineUpfrontFee && (
                        <MoneyInput
                          label="کارمزد تشکیل پرونده، اعتبارسنجی و سفته"
                          value={input.upfrontFee}
                          onChange={(v) => updateInput({ upfrontFee: v })}
                          unit={unit}
                          digits={digits}
                          showWords={false}
                        />
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        <MoneyInput
                          label="بیمه یکجا اولیه"
                          value={input.insuranceUpfront}
                          onChange={(v) => updateInput({ insuranceUpfront: v })}
                          unit={unit}
                          digits={digits}
                          showWords={false}
                        />
                        <MoneyInput
                          label="هزینه/اشتراک ماهانه"
                          value={input.monthlyFee}
                          onChange={(v) => updateInput({ monthlyFee: v })}
                          unit={unit}
                          digits={digits}
                          showWords={false}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            مسدودی از خود وام تا پایان اقساط (٪)
                          </span>
                          <span className="font-bold tabular-nums">
                            {formatPercent(input.blockedPercent, digits, 0)} (
                            {formatMoney(result.blockedAmount, unit, digits)})
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={50}
                          step={1}
                          value={input.blockedPercent}
                          onChange={(e) => updateInput({ blockedPercent: Number(e.target.value) })}
                          className="bank-slider w-full"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Summary-First Results Panel */}
              <div className="lg:col-span-7 space-y-5">
                {/* Primary KPI Card */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pb-5 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {result.paidAtPurchase > 0
                          ? `مبلغ هر قسط (${formatDigits(input.installmentCount, digits)} قسط مساوی)`
                          : input.method === 'qarz_11_1'
                          ? 'مبلغ قسط اصل ماهانه (۱۱ ماه)'
                          : input.method === 'graduated_pct' || input.method === 'graduated_fixed'
                          ? 'قسط شروع (پله اول)'
                          : input.method === 'equal_principal'
                          ? 'قسط اول (کاهنده)'
                          : 'مبلغ هر قسط'}
                      </p>
                      <p className="text-3xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums mt-1.5">
                        {formatMoney(result.regularInstallment, unit, digits)}
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1.5">
                          {unit === 'toman' ? 'تومان' : 'ریال'}
                        </span>
                      </p>
                      {result.paidAtPurchase > 0 && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                          قسط اول در لحظه خرید + {formatDigits(Math.max(0, input.installmentCount - 1), digits)} قسط ماهانه بعدی
                        </p>
                      )}
                      {input.method === 'qarz_11_1' && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                          قسط کارمزد سال اول: {formatMoney(result.firstInstallment, unit, digits, true)}
                        </p>
                      )}
                      {(input.method === 'graduated_pct' ||
                        input.method === 'graduated_fixed' ||
                        input.method === 'equal_principal') && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                          از {formatMoney(result.minInstallment, unit, digits)} تا{' '}
                          {formatMoney(result.maxInstallment, unit, digits)}
                        </p>
                      )}
                    </div>

                    <div className="sm:border-r sm:border-slate-100 dark:sm:border-slate-800 sm:pr-6">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {result.marketPriceDiff !== 0
                          ? 'نرخ واقعی نسبت به قیمت نقد بازار (APR)'
                          : 'نرخ واقعی سالانه (APR)'}
                      </p>
                      {result.hasNegativeCashFlowError ? (
                        <p className="text-lg font-bold text-rose-600 mt-2">
                          هزینه‌ها از اصل مبلغ بیشتر است!
                        </p>
                      ) : !result.aprValid && result.totalCostOfBorrowing >= 0 ? (
                        <>
                          <p className="text-2xl font-extrabold text-amber-700 dark:text-amber-400 mt-1.5">
                            نامشخص
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            نرخ داخلی معتبر برای این جریان نقدی پیدا نشد
                          </p>
                        </>
                      ) : (
                        <>
                          <p
                            className={`text-3xl font-extrabold tabular-nums mt-1.5 ${
                              result.totalCostOfBorrowing < 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : result.equivalentNominalAPR > input.benchmarkRate
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-teal-700 dark:text-teal-400'
                            }`}
                          >
                            {result.totalCostOfBorrowing < 0
                              ? 'ارزان‌تر از بازار'
                              : formatPercent(result.equivalentNominalAPR, digits, 2)}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                            {result.totalCostOfBorrowing < 0
                              ? `${formatMoney(Math.abs(result.totalCostOfBorrowing), unit, digits, true)} کمتر از خرید نقدی بازار`
                              : result.equivalentNominalAPR < 0.01 && result.totalCostOfBorrowing <= 1
                              ? 'بدون سود و بدون کارمزد اضافی'
                              : result.marketPriceDiff > 0
                              ? `شامل ${formatMoney(result.marketPriceDiff, unit, digits, true)} اختلاف قیمت با بازار`
                              : result.depositLockInfo
                              ? `شامل اثر ${formatDigits(result.depositLockInfo.totalLockMonths, digits)} ماه مسدودی سپرده`
                              : result.scoreRatePremium > 0.15
                              ? `+${formatPercent(result.scoreRatePremium, digits, 1)} بیشتر از نرخ اسمی به خاطر کارمزد/امتیاز`
                              : `نرخ مؤثر مرکب (EAR): ${formatPercent(result.effectiveAnnualRate, digits, 2)}`}
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Compact 4-column summary strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-4 tabular-nums">
                    {result.paidAtPurchase > 0 ? (
                      <>
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">پرداخت زمان خرید</p>
                          <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                            {formatMoney(result.paidAtPurchase + result.otherUpfrontFees, unit, digits)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">خالص اعتبار دریافتی</p>
                          <p className="text-base font-bold text-teal-700 dark:text-teal-400 mt-0.5">
                            {formatMoney(Math.max(0, result.netCashReceived), unit, digits)}
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">خالص دریافتی</p>
                          <p className="text-base font-bold text-teal-700 dark:text-teal-400 mt-0.5">
                            {formatMoney(Math.max(0, result.netCashReceived), unit, digits)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">سود و کارمزد بانک</p>
                          <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                            {formatMoney(result.totalInterestBank, unit, digits)}
                          </p>
                        </div>
                      </>
                    )}
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">کل هزینه اضافه</p>
                      <p className="text-base font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                        {formatMoney(result.totalCostOfBorrowing, unit, digits)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">هزینه به ازای ۱۰۰ م</p>
                      <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                        {formatMoney(result.costPer100M, unit, digits)}
                      </p>
                    </div>
                  </div>

                  {result.cashFlowWarnings && result.cashFlowWarnings.length > 0 && (
                    <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed space-y-1">
                      {result.cashFlowWarnings.map((w) => (
                        <p key={w}>{w}</p>
                      ))}
                    </div>
                  )}
                </div>

                {/* Compact Breakdown Bar */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <PaymentBreakdownBar result={result} unit={unit} digits={digits} />
                </div>

                {/* Unified Tabbed Charts Card (less clutter, faster mobile scan) */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      تحلیل تصویری
                    </span>
                    <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 max-w-full overflow-x-auto clean-scroll text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setChartView('rates')}
                        className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                          chartView === 'rates'
                            ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        مقایسه نرخ‌ها
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartView('balance')}
                        className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                          chartView === 'balance'
                            ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        روند مانده بدهی
                      </button>
                    </div>
                  </div>

                  {chartView === 'rates' ? (
                    <RateComparisonChart
                      nominalRate={result.nominalRate}
                      bankOnlyAPR={result.bankOnlyAPR}
                      equivalentAPR={result.equivalentNominalAPR}
                      effectiveAnnualRate={result.effectiveAnnualRate}
                      benchmarkRate={input.benchmarkRate}
                      aprValid={result.aprValid}
                      digits={digits}
                    />
                  ) : (
                    <BalanceCurveChart result={result} unit={unit} digits={digits} />
                  )}
                </div>
              </div>
            </div>

            {/* Full-width Amortization Table */}
            <AmortizationTable
              result={result}
              unit={unit}
              digits={digits}
              loanTitle={input.title}
            />
            </>
            )}

            {/* Why VamSanj + Instant Web App Spotlight */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 space-y-6 no-print">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-1.5 max-w-2xl">
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-50 [text-wrap:balance]">
                    فراتر از یک ماشین‌حساب اقساط ساده؛ قبل از هر وام و خرید اقساطی، عدد واقعی را ببینید
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    وام‌سنج مثل یک مشاور مالی دقیق در جیب شماست — رایگان، بدون تبلیغات مزاحم و قابل نصب به عنوان وب‌اپ، یعنی <strong className="text-slate-800 dark:text-slate-200">بدون نیاز به دانلود فایل نصبی</strong> و بدون اشغال حافظه گوشی.
                  </p>
                </div>
                <PWAInstallButton variant="promo" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    معادل‌سازی دقیق خرید امتیاز
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    با محاسبه جریان نقدی واقعی (IRR) دقیقاً می‌فهمید وام ۴٪ با خرید امتیاز یا اوراق تسه معادل چند درصد سود بانکی است.
                  </p>
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    کشف نرخ سود پنهان
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    فقط مبلغ قسط و تعداد ماه را بدهید یا خرید نقدی و اقساطی را مقایسه کنید تا درصد واقعی پشت هر قرارداد رو شود.
                  </p>
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    پوشش همه مدل‌های بانکی ایران
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    از قرض‌الحسنه ۱۱+۱، رسالت و مهربانی تا پلکانی، دوره تنفس، خواب سپرده، مسدودی، تسویه زودهنگام و جدول اقساط شمسی.
                  </p>
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    وب‌اپ فوری و کاملاً آفلاین
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    بدون نصب از استور و بدون مصرف حافظه گوشی روی صفحه اصلی قرار می‌گیرد و حتی بدون اینترنت، سریع و خصوصی کار می‌کند.
                  </p>
                </div>
              </div>
            </section>

            {/* Crawlable FAQ matching FAQPage JSON-LD */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 no-print">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                پرسش‌های متداول درباره محاسبه وام، سود واقعی و خرید امتیاز
              </h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                <details className="py-3 group" open>
                  <summary className="font-semibold text-slate-800 dark:text-slate-100 cursor-pointer list-none flex items-center justify-between gap-2">
                    <span>اگر برای وام قرض‌الحسنه ۴ درصد هزینه خرید امتیاز بپردازم، معادل وام چند درصد است؟</span>
                    <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mt-2">
                    با وارد کردن مبلغ وام، مدت بازپرداخت، کارمزد بانک و هزینه خرید امتیاز (مبلغ ثابت، درصد از وام یا تعداد برگ اوراق تسه)، نرخ واقعی معادل بانک مرکزی (APR) و نرخ مؤثر مرکب (EAR) دقیقاً با روش جریان نقدی داخلی (IRR) محاسبه می‌شود.
                  </p>
                </details>
                <details className="py-3 group">
                  <summary className="font-semibold text-slate-800 dark:text-slate-100 cursor-pointer list-none flex items-center justify-between gap-2">
                    <span>تفاوت روش جدید و قدیم بانک مرکزی در محاسبه اقساط چیست؟</span>
                    <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mt-2">
                    در روش جدید (سالواره یا مرکب)، اقساط مساوی هستند و در ماه‌های اول سهم سود بیشتر و سهم اصل کمتر است. در روش قدیم (سود ساده)، سود بر اساس فرمول سنتی محاسبه و به شکل مساوی بین کل اقساط تقسیم می‌شود.
                  </p>
                </details>
                <details className="py-3 group">
                  <summary className="font-semibold text-slate-800 dark:text-slate-100 cursor-pointer list-none flex items-center justify-between gap-2">
                    <span>چطور بفهمم خرید امتیاز آماده به‌صرفه‌تر است یا خواباندن سپرده؟</span>
                    <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mt-2">
                    در تب «خواب سپرده» مبلغ و مدت خواب پول، ضریب وام و نرخ سود بانکی جایگزین را وارد کنید تا هزینه فرصت سود از دست‌رفته و قیمت سر‌به‌سر منطقی خرید امتیاز آماده محاسبه شود.
                  </p>
                </details>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: Score Purchase Equivalence */}
        {activeTab === 'score' && (
          <ScoreEquivalenceTab
            input={input}
            onChange={setInput}
            unit={unit}
            digits={digits}
          />
        )}

        {/* TAB 3: Reverse Loan Solver */}
        {activeTab === 'reverse' && <ReverseSolverTab unit={unit} digits={digits} />}

        {/* TAB 4: Deposit & Opportunity Cost */}
        {activeTab === 'deposit' && <DepositLoanTab unit={unit} digits={digits} />}

        {/* TAB 5: Scenario Comparison & Practical Tools */}
        {activeTab === 'compare' && (
          <ToolsAndCompareTab
            scenarios={scenarios}
            onDeleteScenario={(id) => setScenarios((prev) => prev.filter((s) => s.id !== id))}
            onLoadScenario={handleLoadScenario}
            onClearScenarios={() => setScenarios([])}
            currentResult={result}
            currentRate={input.annualRate}
            currentInstallmentCount={input.installmentCount}
            unit={unit}
            digits={digits}
          />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 mt-6 md:mt-10 pb-20 md:pb-0 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>
            وام‌سنج · محاسبات بر اساس فرمول‌های استاندارد بانک مرکزی و نرخ بازده داخلی واقعی (IRR) انجام می‌شود.
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>تمامی محاسبات روی مرورگر خودتان نگهداری می‌شوند.</span>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('vamsanj:force-update'))}
              className="text-teal-700 dark:text-teal-400 hover:underline font-semibold cursor-pointer whitespace-nowrap"
            >
              بررسی و بارگذاری آخرین نسخه
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Native Bottom Navigation Bar */}
      <nav
        aria-label="منوی موبایل"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 safe-pb bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 no-print"
      >
        <div className="grid grid-cols-5 h-[60px]">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer min-h-[44px] ${
                  active
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.3 : 1.8} />
                <span className="leading-tight whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineBanner />
      <PWAUpdatePrompt />
    </div>
  );
}

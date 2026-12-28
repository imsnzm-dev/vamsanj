import { addMonthsToJalali, getTodayJalali } from './formatters';

export type LoanMethod =
  | 'annuity'          // روش جدید بانک مرکزی (سالواره / مرکب)
  | 'simple'           // روش قدیم بانک مرکزی (سود ساده)
  | 'qarz_11_1'        // قرض‌الحسنه سنتی (۱ قسط کارمزد اول هر سال + ۱۱ قسط اصل)
  | 'qarz_spread'      // قرض‌الحسنه (تقسیط کارمزد سالانه در کل اقساط سال)
  | 'qarz_upfront'     // قرض‌الحسنه (کسر کارمزد سال اول در ابتدا و بقیه سالانه)
  | 'graduated_pct'    // پلکانی درصدی
  | 'graduated_fixed'  // پلکانی مبلغی
  | 'equal_principal'  // اصل ثابت (سود کاهنده)
  | 'discount'         // سود یکجا / تنزیلی در ابتدا
  | 'zero_fee';        // قرض‌الحسنه ۰٪ بدون کارمزد

export type GraceMode =
  | 'none'
  | 'compound'       // سود تنفس به اصل اضافه می‌شود
  | 'spread'         // سود تنفس روی اقساط بازپرداخت سرشکن می‌شود
  | 'interest_only'; // پرداخت ماهانه فقط سود در دوره تنفس

export type ScoreCostMode =
  | 'amount'         // مبلغ ثابت
  | 'deposit_lock'   // مسدودی سپرده برای کسب امتیاز
  | 'percent'        // درصدی از کل وام
  | 'units';         // تعداد برگ اوراق/امتیاز × قیمت هر برگ

export type LockAfterMode =
  | 'none'           // آزادسازی هنگام دریافت وام
  | 'full_term'      // مسدود تا پایان بازپرداخت اقساط
  | 'custom';        // مدت مسدودی دلخواه پس از دریافت وام

export interface LoanInput {
  title?: string;
  amount: number;              // تومان
  annualRate: number;          // درصد سالانه (0 to 200)
  installmentCount: number;    // تعداد اقساط
  intervalMonths: number;      // فاصله بین هر قسط (ماه) - معمولاً 1
  method: LoanMethod;

  // پلکانی
  stepValue: number;           // درصد افزایش (مثلا 10) یا مبلغ ثابت افزایش (تومان)
  stepEveryInstallments: number; // هر چند قسط یک پله (معمولاً 12 قسط = سالانه)

  // دوره تنفس / مشارکت مدنی
  graceMonths: number;
  graceMode: GraceMode;

  // هزینه خرید امتیاز / اوراق (تسه)
  scoreCostMode: ScoreCostMode;
  scoreCostAmount: number;     // تومان
  scoreCostPercent: number;    // درصد از اصل وام
  scoreUnitCount: number;      // تعداد برگ اوراق یا امتیاز
  scoreUnitPrice: number;      // قیمت هر برگ (تومان)

  // حالت مسدودی سپرده برای کسب امتیاز (deposit_lock)
  lockDepositAmount: number;   // مبلغ مسدودی / پس‌انداز (تومان)
  lockMonthsBefore: number;    // مدت مسدودی قبل از دریافت وام (ماه)
  lockAfterMode: LockAfterMode; // وضعیت پول پس از دریافت وام
  lockMonthsAfter: number;     // مدت مسدودی پس از دریافت وام (در حالت دلخواه)
  lockOpportunityRate: number; // نرخ سود سالانه بانک مدنظر (مثلاً ۲۳ یا ۳۵ درصد)
  lockResalatMode: boolean;    // فعال‌سازی راهنمای فرمول واقعی بانک رسالت
  lockDepositOwnRate?: number; // سود سالانه خود سپرده مسدودی (پیش‌فرض ۰٪ برای قرض‌الحسنه)
  lockDepositInterestWithdrawable?: boolean; // آیا سود خود سپرده ماهانه قابل برداشت است؟
  lockCompoundingMode?: 'simple' | 'compound'; // روش محاسبه هزینه فرصت (پیش‌فرض ساده)

  // هزینه‌های جانبی و سپرده مسدودی
  upfrontFee: number;          // تشکیل پرونده، اعتبارسنجی، سفته، تمبر، ضامن
  insuranceUpfront: number;    // بیمه عمر / تضمین یکجا
  monthlyFee: number;          // کارمزد / بیمه / نگهداری حساب ماهانه
  blockedPercent: number;      // درصد از خود وام که تا پایان مسدود می‌شود

  // خرید اعتباری ۴ قسطه / BNPL (پرداخت قسط اول در لحظه خرید)
  firstInstallmentAtPurchase?: boolean;

  // قیمت نقدی همین کالا در بازار یا سایت دیگر (برای کشف هزینه واقعی اختلاف قیمت)
  marketCashPrice?: number;

  // نرخ معیار برای مقایسه (سود سپرده یا تورم)
  benchmarkRate: number;
}

export interface ScheduleRow {
  index: number;             // شماره قسط (0 = دریافت وام، negative/grace label optional)
  monthNumber: number;       // ماه از لحظه دریافت وام
  jalaliYear: number;
  jalaliMonth: number;
  isGrace: boolean;
  label: string;             // e.g. قسط عادی، قسط کارمزد سال اول، دوره تنفس
  payment: number;           // مجموع پرداختی در این ماه
  principal: number;         // سهم اصل
  interest: number;          // سهم سود/کارمزد بانکی
  fee: number;               // کارمزد/بیمه ماهانه جانبی
  cumulativePaid: number;    // مجموع پرداختی اقساط تا این لحظه
  remainingBalance: number;  // مانده اصل بدهی
}

export interface LoanResult {
  schedule: ScheduleRow[];
  firstInstallment: number;
  regularInstallment: number;
  maxInstallment: number;
  minInstallment: number;
  averageInstallment: number;

  principal: number;
  effectivePrincipalAfterGrace: number;
  totalInterestBank: number;     // سود/کارمزد پرداختی به بانک
  totalGraceInterest: number;    // سود دوره تنفس
  scoreCost: number;             // هزینه خرید امتیاز / اوراق
  otherUpfrontFees: number;      // تشکیل پرونده + بیمه یکجا
  totalMonthlyFees: number;      // جمع هزینه‌های ماهانه
  blockedAmount: number;         // مبلغ مسدودی از خود وام
  totalHiddenAndScoreCost: number; // امتیاز + پرونده + بیمه یکجا + هزینه‌های ماهانه

  netCashReceived: number;       // مبلغ خالصی که در لحظه صفر دستتان را می‌گیرد (یا خالص اعتبار پس از قسط اول در BNPL)
  paidAtPurchase: number;        // مبلغ قسط اول که در لحظه خرید پرداخت می‌شود (مدل ۴ قسطه / BNPL)
  effectiveBaseValue: number;    // مبنای ارزش واقعی دریافتی (قیمت نقد بازار اگر وارد شود، وگرنه اصل وام/خرید)
  marketPriceDiff: number;       // اختلاف قیمت پلتفرم با قیمت نقد بازار (مثبت = گران‌تر از بازار)
  totalPaidAll: number;          // کل پولی که از جیب شما خارج می‌شود (با احتساب آزادسازی مسدودی)
  totalPaidInstallments: number; // جمع اقساط بانکی (بدون هزینه‌های اولیه)
  totalCostOfBorrowing: number;  // کل هزینه وام = مجموع سود + کارمزد + امتیاز + هزینه‌ها + اختلاف با بازار نقد
  costPer100M: number;           // هزینه کل به ازای هر ۱۰۰ میلیون وام
  costRatioPercent: number;      // نسبت کل هزینه به اصل وام (درصد)

  // نرخ‌های سود کلیدی
  nominalRate: number;           // نرخ اسمی واردشده
  equivalentNominalAPR: number;  // معادل نرخ سود اسمی فرمول جدید بانک مرکزی (ماهانه × 12)
  effectiveAnnualRate: number;   // نرخ سود مؤثر سالانه مرکب (EAR)
  equivalentSimpleRate: number;  // نرخ سود ساده معادل (فرمول قدیم)
  flatAnnualRate: number;        // نرخ فلت (کل هزینه / مبلغ خالص / سال‌ها)
  bankOnlyAPR: number;           // نرخ واقعی فقط با لحاظ ساختار بانک (بدون خرید امتیاز)
  scoreRatePremium: number;      // چند درصد به نرخ سود وام فقط به خاطر امتیاز/هزینه‌ها اضافه شده؟
  monthlyIRR: number;            // نرخ داخلی ماهانه (درصد)

  totalDurationMonths: number;
  hasNegativeCashFlowError: boolean;
  aprValid: boolean;
  irrReason?: IRRInvalidReason;
  hasMultipleIRRRoots?: boolean;
  cashFlowWarnings?: string[];

  depositLockInfo?: {
    depositAmount: number;
    monthsBefore: number;
    monthsAfter: number;
    totalLockMonths: number;
    opportunityRate: number;
    depositOwnRate: number;
    depositInterestWithdrawable: boolean;
    compoundingMode: 'simple' | 'compound';
    monthlyLostProfit: number;
    lostProfitBefore: number;
    lostProfitAfter: number;
    earnedDepositInterest: number;
    totalLostProfit: number; // net lost profit after subtracting any deposit own interest
    grossLostProfit: number; // gross forgone profit before deposit own interest
    resalatMode: boolean;
  };
}

export type IRRInvalidReason =
  | 'empty'
  | 'no_sign_change'
  | 'no_root'
  | 'non_finite';

export interface IRRSolveResult {
  rate: number;                // نرخ ماهانه اعشاری (مثلاً 0.02 یعنی ۲٪ ماهانه)
  valid: boolean;              // آیا نرخ معتبر عددی پیدا شد؟
  multipleRoots: boolean;      // آیا بیش از یک ریشه در بازه (0, 5.0] وجود دارد؟
  descartesSignChanges: number;
  reason?: IRRInvalidReason;
}

export type PresetCategoryId = 'fintech' | 'qarz' | 'bank';

export interface PresetCategory {
  id: PresetCategoryId;
  label: string;
  description: string;
}

export interface LoanPreset {
  id: string;
  name: string;
  bank: string;
  summary: string;
  note?: string;
  config: Partial<LoanInput>;
}

export interface PresetPlatform {
  id: string;
  category: PresetCategoryId;
  name: string;
  note: string;
  variants: LoanPreset[];
}

export const LOAN_METHOD_LABELS: Record<LoanMethod, string> = {
  annuity: 'روش جدید بانک مرکزی (اقساط مساوی / مرکب)',
  simple: 'روش قدیم بانک مرکزی (سود ساده)',
  qarz_11_1: 'قرض‌الحسنه سنتی (۱۱ قسط اصل + ۱ قسط کارمزد)',
  qarz_spread: 'قرض‌الحسنه (تقسیط کارمزد در کل اقساط)',
  qarz_upfront: 'قرض‌الحسنه (کسر کارمزد سال اول در ابتدا)',
  graduated_pct: 'وام پلکانی (افزایش درصدی)',
  graduated_fixed: 'وام پلکانی (افزایش مبلغی)',
  equal_principal: 'اصل ثابت (سود کاهنده)',
  discount: 'سود یکجا / تنزیلی (کسر سود در ابتدا)',
  zero_fee: 'قرض‌الحسنه بدون کارمزد (۰٪)',
};

export const GRACE_MODE_LABELS: Record<GraceMode, string> = {
  none: 'بدون تنفس',
  compound: 'افزودن سود تنفس به اصل وام',
  spread: 'سرشکن شدن سود تنفس در اقساط',
  interest_only: 'پرداخت ماهانه فقط سود در دوره تنفس',
};

export const PRESET_CATEGORIES: PresetCategory[] = [
  {
    id: 'qarz',
    label: 'وام قرض‌الحسنه',
    description: 'رسالت، مهربانی ملی، مهر ایران، ازدواج و فرزندآوری با مسدودی سپرده یا خرید امتیاز',
  },
  {
    id: 'bank',
    label: 'وام بانکی و مسکن',
    description: 'تسهیلات مرابحه ۲۳٪، اوراق مسکن (تسه)، مشارکت مدنی با تنفس و بازپرداخت پلکانی',
  },
  {
    id: 'fintech',
    label: 'پلتفرم‌های اقساطی',
    description: 'ازکی‌وام، دیجی‌پی، اسنپ‌پی، ترب‌پی، تپسی‌پی، جت‌پی و سایر سرویس‌های BNPL و خرید کالا',
  },
];

export const PRESET_PLATFORMS: PresetPlatform[] = [
  // شاخه اصلی ۱: پلتفرم‌های اقساطی و اعتباری
  {
    id: 'azkivam',
    category: 'fintech',
    name: 'ازکی‌وام',
    note: 'نرخ متداول حدود ۲۳٪ سالانه (سقف رایج تا ۳۰۰ تا ۴۰۰ میلیون، ۶ تا ۳۶ ماه با چک صیادی؛ دیرکرد حدود ۰٫۲۲٪ روزانه). مبلغ اعتبارسنجی یا کارمزد عملیات اعلام‌شده را مطابق پیش‌فاکتور ویرایش کنید.',
    variants: [
      {
        id: 'azkivam_long',
        name: 'خرید کالا و خدمات (۲۴ ماهه)',
        bank: 'ازکی‌وام',
        summary: '۱۰۰ م · ۲۳٪ · ۲۴ ماه · قابل ویرایش',
        config: {
          title: 'ازکی‌وام (خرید کالا و خدمات)',
          amount: 100_000_000,
          annualRate: 23,
          installmentCount: 24,
          intervalMonths: 1,
          method: 'annuity',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 1_000_000,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
      {
        id: 'azkivam_short',
        name: 'کوتاه‌مدت (۱۲ ماهه)',
        bank: 'ازکی‌وام',
        summary: '۵۰ م · ۲۳٪ · ۱۲ ماه · قابل ویرایش',
        config: {
          title: 'ازکی‌وام (طرح ۱۲ ماهه)',
          amount: 50_000_000,
          annualRate: 23,
          installmentCount: 12,
          intervalMonths: 1,
          method: 'annuity',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 500_000,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },
  {
    id: 'digipay',
    category: 'fintech',
    name: 'دیجی‌پی',
    note: 'در وام کالایی و لیزینگ دیجی‌پی، هزینه زیرساخت، اشتراک و سفته الکترونیک معمولاً نرخ واقعی را بالاتر از ۲۳٪ (اغلب حدود ۳۵ تا ۴۶٪) می‌برد. رقم دقیق کسرشده در اپلیکیشن را در کارمزد اولیه وارد کنید.',
    variants: [
      {
        id: 'digipay_loan',
        name: 'وام بانکی / لیزینگ کالا',
        bank: 'دیجی‌پی',
        summary: '۱۰۰ م · ۲۳٪ · ۱۲ ماه + کارمزد زیرساخت',
        config: {
          title: 'دیجی‌پی (وام کالایی / لیزینگ)',
          amount: 100_000_000,
          annualRate: 23,
          installmentCount: 12,
          intervalMonths: 1,
          method: 'annuity',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 6_000_000,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
      {
        id: 'digipay_bnpl4',
        name: '۴ قسطه بدون سود',
        bank: 'دیجی‌پی',
        summary: '۱۵ م · ۰٪ · قسط اول زمان خرید + ۳ قسط',
        config: {
          title: 'دیجی‌پی (۴ قسطه اعتباری)',
          amount: 15_000_000,
          annualRate: 0,
          installmentCount: 4,
          intervalMonths: 1,
          method: 'zero_fee',
          firstInstallmentAtPurchase: true,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
      {
        id: 'digipay_single',
        name: 'اعتبار پایان ماه (تک‌قسطه)',
        bank: 'دیجی‌پی',
        summary: '۵ م · ۰٪ · تسویه ۱ ماهه',
        config: {
          title: 'دیجی‌پی (اعتبار تک‌قسطه)',
          amount: 5_000_000,
          annualRate: 0,
          installmentCount: 1,
          intervalMonths: 1,
          method: 'zero_fee',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },
  {
    id: 'snapppay',
    category: 'fintech',
    name: 'اسنپ‌پی',
    note: 'خرید ۴ قسطه اسنپ‌پی برای خریدار بدون سود و کارمزد (۰٪) و بدون چک و ضامن است. اگر فروشنده قیمت را نسبت به خرید نقدی بالاتر اعلام کرده، مابه‌التفاوت را در کارمزد اولیه وارد کنید تا درصد واقعی مشخص شود.',
    variants: [
      {
        id: 'snapppay_4',
        name: '۴ قسطه بدون سود (BNPL)',
        bank: 'اسنپ‌پی',
        summary: '۲۰ م · ۰٪ · ۲۵٪ زمان خرید + ۳ قسط',
        config: {
          title: 'اسنپ‌پی (۴ قسطه بدون سود)',
          amount: 20_000_000,
          annualRate: 0,
          installmentCount: 4,
          intervalMonths: 1,
          method: 'zero_fee',
          firstInstallmentAtPurchase: true,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
      {
        id: 'snapppay_long',
        name: 'اقساط بلندمدت کالایی',
        bank: 'اسنپ‌پی',
        summary: '۱۰۰ م · ۲۳٪ · ۱۲ ماه · قابل ویرایش',
        config: {
          title: 'اسنپ‌پی (طرح اقساطی بلندمدت)',
          amount: 100_000_000,
          annualRate: 23,
          installmentCount: 12,
          intervalMonths: 1,
          method: 'annuity',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },
  {
    id: 'torobpay',
    category: 'fintech',
    name: 'ترب‌پی',
    note: 'مدل استاندارد ترب‌پی ۴ قسط مساوی است: ۲۵٪ در لحظه خرید و ۳ قسط ماهانه بعدی بدون سود و ضامن. اگر تفاوت قیمت نقد و اقساطی وجود دارد، مبلغ اضافه را در کارمزد اولیه ثبت کنید.',
    variants: [
      {
        id: 'torobpay_4',
        name: '۴ قسطه بدون سود',
        bank: 'ترب‌پی',
        summary: '۲۰ م · ۰٪ · ۲۵٪ زمان خرید + ۳ قسط',
        config: {
          title: 'ترب‌پی (۴ قسطه بدون سود)',
          amount: 20_000_000,
          annualRate: 0,
          installmentCount: 4,
          intervalMonths: 1,
          method: 'zero_fee',
          firstInstallmentAtPurchase: true,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
      {
        id: 'torobpay_markup',
        name: '۴ قسطه با تفاوت قیمت فروشگاه',
        bank: 'ترب‌پی',
        summary: '۲۰ م · ۱ م مابه‌التفاوت (مثال)',
        config: {
          title: 'ترب‌پی (۴ قسطه با تفاوت قیمت)',
          amount: 20_000_000,
          annualRate: 0,
          installmentCount: 4,
          intervalMonths: 1,
          method: 'zero_fee',
          firstInstallmentAtPurchase: true,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 1_000_000,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },
  {
    id: 'tapsipay',
    category: 'fintech',
    name: 'تپسی‌پی',
    note: 'اعتبار سفر تپسی‌پی با تسویه پایان ماه بدون کارمزد است (دیرکرد معمول حدود ۵٪ ماهانه). در طرح‌های اقساطی کالا و سفیران، نرخ سود و کارمزد قرارداد خود را دقیق جایگزین کنید.',
    variants: [
      {
        id: 'tapsipay_monthly',
        name: 'اعتبار سفر (تسویه پایان ماه)',
        bank: 'تپسی‌پی',
        summary: '۵ م · ۰٪ · ۱ قسط ماهانه',
        config: {
          title: 'تپسی‌پی (اعتبار پایان ماه)',
          amount: 5_000_000,
          annualRate: 0,
          installmentCount: 1,
          intervalMonths: 1,
          method: 'zero_fee',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
      {
        id: 'tapsipay_installment',
        name: 'اقساطی کالا / سفیران',
        bank: 'تپسی‌پی',
        summary: '۵۰ م · ۲۳٪ · ۱۲ ماه · قابل ویرایش',
        config: {
          title: 'تپسی‌پی (طرح اقساطی)',
          amount: 50_000_000,
          annualRate: 23,
          installmentCount: 12,
          intervalMonths: 1,
          method: 'annuity',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },
  {
    id: 'jetpay',
    category: 'fintech',
    name: 'جت‌پی',
    note: 'شرایط جت‌پی بسته به فروشگاه و تامین‌کننده اعتبار متفاوت است (۴ قسطه یا اقساط چندماهه بانکی). نرخ، تعداد اقساط و کارمزد اعلام‌شده در صفحه خرید را عیناً وارد کنید.',
    variants: [
      {
        id: 'jetpay_4',
        name: '۴ قسطه اعتباری',
        bank: 'جت‌پی',
        summary: '۲۰ م · ۰٪ · قسط اول زمان خرید + ۳ قسط',
        config: {
          title: 'جت‌پی (۴ قسطه اعتباری)',
          amount: 20_000_000,
          annualRate: 0,
          installmentCount: 4,
          intervalMonths: 1,
          method: 'zero_fee',
          firstInstallmentAtPurchase: true,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
      {
        id: 'jetpay_loan',
        name: 'خرید اقساطی چندماهه',
        bank: 'جت‌پی',
        summary: '۵۰ م · ۲۳٪ · ۱۲ ماه · قابل ویرایش',
        config: {
          title: 'جت‌پی (اقساط چندماهه)',
          amount: 50_000_000,
          annualRate: 23,
          installmentCount: 12,
          intervalMonths: 1,
          method: 'annuity',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },
  {
    id: 'other_bnpl',
    category: 'fintech',
    name: 'تارا و لندو',
    note: 'قالب‌های پرکاربرد سایر پلتفرم‌های اعتباری (تارا ۴ قسطه، لندو وام کالایی و خرید اقساطی). همه مبالغ، نرخ و هزینه‌های اشتراک و سفته قابل ویرایش است.',
    variants: [
      {
        id: 'tara_4',
        name: 'تارا (۴ قسطه بدون سود)',
        bank: 'تارا',
        summary: '۱۵ م · ۰٪ · قسط اول زمان خرید + ۳ قسط',
        config: {
          title: 'تارا (۴ قسطه بدون سود)',
          amount: 15_000_000,
          annualRate: 0,
          installmentCount: 4,
          intervalMonths: 1,
          method: 'zero_fee',
          firstInstallmentAtPurchase: true,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
      {
        id: 'lendo_loan',
        name: 'لندو (خرید اقساطی کالا)',
        bank: 'لندو',
        summary: '۵۰ م · ۲۳٪ · ۱۲ ماه + کارمزد اشتراک',
        config: {
          title: 'لندو (وام خرید کالا)',
          amount: 50_000_000,
          annualRate: 23,
          installmentCount: 12,
          intervalMonths: 1,
          method: 'annuity',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 3_500_000,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },

  // شاخه اصلی ۲: قرض‌الحسنه و امتیاز
  {
    id: 'resalat_group',
    category: 'qarz',
    name: 'بانک رسالت',
    note: 'برآورد رایج رسالت (تخمینی و نیازمند بررسی با بخشنامه رسمی): به ازای هر ماه خواب سپرده حدود ۲۰٪ وام ۱۰ ماهه در نظر گرفته شده است (۵ ماه خواب = ۱۰۰٪ وام ۱۰ ماهه). هر دو حالت مسدودی سپرده و خرید امتیاز آماده قابل ویرایش است.',
    variants: [
      {
        id: 'resalat_lock',
        name: 'مسدودی و امتیاز (برآورد تخمینی)',
        bank: 'بانک رسالت',
        summary: '۱۰۰ م · ۲٪ · ۱۰ ماهه · ۵ ماه خواب سپرده (تخمینی)',
        config: {
          title: 'قرض‌الحسنه رسالت (با مسدودی سپرده)',
          amount: 100_000_000,
          annualRate: 2,
          installmentCount: 10,
          intervalMonths: 1,
          method: 'qarz_spread',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'deposit_lock',
          lockDepositAmount: 100_000_000,
          lockMonthsBefore: 5,
          lockAfterMode: 'none',
          lockMonthsAfter: 0,
          lockOpportunityRate: 30,
          lockResalatMode: true,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
      {
        id: 'resalat',
        name: 'با خرید امتیاز آماده',
        bank: 'بانک رسالت',
        summary: '۲۰۰ م · ۲٪ · ۲۴ ماهه · ۲۰٪ امتیاز مثال',
        config: {
          title: 'قرض‌الحسنه رسالت (با خرید امتیاز)',
          amount: 200_000_000,
          annualRate: 2,
          installmentCount: 24,
          intervalMonths: 1,
          method: 'qarz_spread',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'percent',
          scoreCostPercent: 20,
          scoreCostAmount: 40_000_000,
          upfrontFee: 800_000,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },
  {
    id: 'melli_mehr',
    category: 'qarz',
    name: 'مهربانی و مهر ایران',
    note: 'وام‌های قرض‌الحسنه امتیازی بانک ملی و مهر ایران؛ هزینه واقعی خرید امتیاز یا خواب سپرده را می‌توانید مستقیماً روی سود واقعی ببینید.',
    variants: [
      {
        id: 'mehrabani',
        name: 'مهربانی ملی (با امتیاز)',
        bank: 'بانک ملی',
        summary: '۳۰۰ م · ۴٪ · ۱۸ ماهه · ۲۵٪ امتیاز مثال',
        config: {
          title: 'طرح مهربانی ملی (با خرید امتیاز)',
          amount: 300_000_000,
          annualRate: 4,
          installmentCount: 18,
          intervalMonths: 1,
          method: 'qarz_spread',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'percent',
          scoreCostPercent: 25,
          scoreCostAmount: 75_000_000,
          upfrontFee: 1_500_000,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
      {
        id: 'mehr_iran',
        name: 'طرح مهر ایران',
        bank: 'مهر ایران',
        summary: '۲۵۰ م · ۴٪ · ۳۶ ماهه',
        config: {
          title: 'قرض‌الحسنه مهر ایران',
          amount: 250_000_000,
          annualRate: 4,
          installmentCount: 36,
          intervalMonths: 1,
          method: 'qarz_11_1',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 500_000,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },
  {
    id: 'taklifi',
    category: 'qarz',
    name: 'ازدواج و فرزندآوری',
    note: 'وام‌های تکلیفی بانک مرکزی با کارمزد ۴٪ سالانه و ساختار سنتی قرض‌الحسنه (۱ قسط کارمزد در ابتدای هر سال + ۱۱ قسط اصل).',
    variants: [
      {
        id: 'ezdevaj',
        name: 'وام ازدواج',
        bank: 'بانک مرکزی',
        summary: '۳۰۰ م · ۴٪ · ۱۰ ساله',
        config: {
          title: 'وام ازدواج',
          amount: 300_000_000,
          annualRate: 4,
          installmentCount: 120,
          intervalMonths: 1,
          method: 'qarz_11_1',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
      {
        id: 'farzand',
        name: 'وام فرزندآوری',
        bank: 'بانک مرکزی',
        summary: '۸۰ م · ۴٪ · ۴۸ ماهه',
        config: {
          title: 'وام فرزندآوری',
          amount: 80_000_000,
          annualRate: 4,
          installmentCount: 48,
          intervalMonths: 1,
          method: 'qarz_11_1',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 0,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },

  // شاخه اصلی ۳: بانکی و مسکن
  {
    id: 'maskan_group',
    category: 'bank',
    name: 'مسکن (اوراق تسه)',
    note: 'وام خرید مسکن با محاسبه دقیق قیمت و تعداد برگ اوراق تسه در کنار سود اسمی بانک مسکن.',
    variants: [
      {
        id: 'maskan_oragh',
        name: 'خرید مسکن (اوراق تسه)',
        bank: 'بانک مسکن',
        summary: '۴۸۰ م · ۲۲.۵٪ · ۱۲ ساله · ۹۶۰ برگ اوراق',
        config: {
          title: 'وام خرید مسکن با اوراق تسه',
          amount: 480_000_000,
          annualRate: 22.5,
          installmentCount: 144,
          intervalMonths: 1,
          method: 'annuity',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'units',
          scoreUnitCount: 960,
          scoreUnitPrice: 120_000,
          upfrontFee: 2_500_000,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },
  {
    id: 'commercial_group',
    category: 'bank',
    name: 'مرابحه ۲۳٪',
    note: 'تسهیلات استاندارد بانکی با فرمول جدید بانک مرکزی (سالواره / اقساط مساوی).',
    variants: [
      {
        id: 'standard_23',
        name: 'تسهیلات مرابحه ۲۳٪',
        bank: 'بانک‌های تجاری',
        summary: '۵۰۰ م · ۲۳٪ · ۳۶ ماهه',
        config: {
          title: 'تسهیلات مرابحه ۲۳٪',
          amount: 500_000_000,
          annualRate: 23,
          installmentCount: 36,
          intervalMonths: 1,
          method: 'annuity',
          firstInstallmentAtPurchase: false,
          graceMonths: 0,
          graceMode: 'none',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 1_500_000,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },
  {
    id: 'mosharekat_group',
    category: 'bank',
    name: 'تنفس و پلکانی',
    note: 'مناسب وام‌های مشارکت مدنی، ساخت مسکن و تسهیلات تولیدی دارای دوره تنفس و اقساط پلکانی.',
    variants: [
      {
        id: 'graduated_grace',
        name: 'مشارکت مدنی + تنفس و پلکانی',
        bank: 'تولیدی / مسکن',
        summary: '۵۰۰ م · ۲۳٪ · ۶ ماه تنفس · پلکانی ۱۰٪',
        config: {
          title: 'مشارکت مدنی با تنفس و بازپرداخت پلکانی',
          amount: 500_000_000,
          annualRate: 23,
          installmentCount: 48,
          intervalMonths: 1,
          method: 'graduated_pct',
          firstInstallmentAtPurchase: false,
          stepValue: 10,
          stepEveryInstallments: 12,
          graceMonths: 6,
          graceMode: 'compound',
          scoreCostMode: 'amount',
          scoreCostAmount: 0,
          upfrontFee: 2_000_000,
          insuranceUpfront: 0,
          monthlyFee: 0,
          blockedPercent: 0,
        },
      },
    ],
  },
];

export const LOAN_PRESETS: LoanPreset[] = PRESET_PLATFORMS.flatMap((p) => p.variants);

export const DEFAULT_LOAN_INPUT: LoanInput = {
  title: 'محاسبه وام',
  amount: 300_000_000,
  annualRate: 4,
  installmentCount: 24,
  intervalMonths: 1,
  method: 'qarz_spread',
  stepValue: 10,
  stepEveryInstallments: 12,
  graceMonths: 0,
  graceMode: 'none',
  scoreCostMode: 'amount',
  scoreCostAmount: 0,
  scoreCostPercent: 20,
  scoreUnitCount: 500,
  scoreUnitPrice: 120_000,
  lockDepositAmount: 100_000_000,
  lockMonthsBefore: 5,
  lockAfterMode: 'none',
  lockMonthsAfter: 0,
  lockOpportunityRate: 30,
  lockResalatMode: false,
  upfrontFee: 0,
  insuranceUpfront: 0,
  monthlyFee: 0,
  blockedPercent: 0,
  firstInstallmentAtPurchase: false,
  marketCashPrice: 0,
  benchmarkRate: 23,
};

/**
 * Real Bank Resalat Qarz-ul-Hasaneh scoring formula:
 * Official 1-month average deposit coefficient:
 *   10 mo → 20% / mo  (5 months wait = 100% of deposit as a 10-month loan)
 *   20 mo → 15% / mo
 *   30 mo → 10% / mo
 *   40 mo → 5% / mo
 */
export function getResalatMonthlyCoefficient(installmentCount: number): number {
  const n = Math.max(1, installmentCount);
  if (n <= 10) return 0.2 * (10 / n);
  if (n <= 20) return 0.2 - ((n - 10) / 10) * 0.05;
  if (n <= 30) return 0.15 - ((n - 20) / 10) * 0.05;
  if (n <= 40) return 0.1 - ((n - 30) / 10) * 0.05;
  return Math.max(0.02, 0.05 - ((n - 40) / 20) * 0.02);
}

export function calculateResalatEstimate(
  loanAmount: number,
  installmentCount: number,
  depositAmount: number,
  waitMonths: number
) {
  const safeLoan = Math.max(0, Number.isFinite(loanAmount) ? loanAmount : 0);
  const safeDeposit = Math.max(0, Number.isFinite(depositAmount) ? depositAmount : 0);
  const n = Math.max(1, Math.round(Number.isFinite(installmentCount) ? installmentCount : 1));
  const w = Math.max(0, Number.isFinite(waitMonths) ? waitMonths : 0);
  const coeffPerMonth = getResalatMonthlyCoefficient(n);
  const score10Month = (safeLoan * n) / 10;
  const depositNeededForLoan =
    coeffPerMonth > 0 && w > 0 ? safeLoan / (coeffPerMonth * w) : 0;
  const waitMonthsForEqualLoan =
    coeffPerMonth > 0 ? Math.ceil((1 / coeffPerMonth) * 10) / 10 : 0;
  const maxLoanFromDeposit = safeDeposit * coeffPerMonth * w;
  const depositFor10MoIn5Months = safeLoan; // در رسالت: وام ۱۰ ماهه = ۱۰۰٪ سپرده ۵ ماهه
  const max10MonthLoanFromDeposit = safeDeposit * 0.2 * w;
  const exactMonthsForDepositToMatchLoan =
    safeDeposit > 0 && coeffPerMonth > 0
      ? Math.ceil((safeLoan / (safeDeposit * coeffPerMonth)) * 10) / 10
      : 0;

  return {
    coeffPerMonth,
    score10Month,
    depositNeededForLoan,
    waitMonthsForEqualLoan,
    maxLoanFromDeposit,
    depositFor10MoIn5Months,
    max10MonthLoanFromDeposit,
    exactMonthsForDepositToMatchLoan,
  };
}

/**
 * Shared monthly opportunity-cost stream builder for both deposit_lock and calculateDepositLoan.
 * Positive values in `netLostByMonth[m]` mean the borrower loses money at month m relative to the alternative account.
 */
function buildDepositOpportunityStream(params: {
  depositAmount: number;
  monthsBefore: number;
  monthsAfter: number;
  opportunityRate: number;
  depositOwnRate: number;
  depositInterestWithdrawable: boolean;
  compoundingMode: 'simple' | 'compound';
}) {
  const d = Math.max(0, Number.isFinite(params.depositAmount) ? params.depositAmount : 0);
  const mb = Math.max(0, Math.min(600, Math.round(params.monthsBefore || 0)));
  const ma = Math.max(0, Math.min(600, Math.round(params.monthsAfter || 0)));
  const totalLockMonths = mb + ma;
  const rOpp = Math.max(0, Number.isFinite(params.opportunityRate) ? params.opportunityRate : 0) / 1200;
  const rDep = Math.max(0, Number.isFinite(params.depositOwnRate) ? params.depositOwnRate : 0) / 1200;
  const isCompound = params.compoundingMode === 'compound';

  const grossLostByMonth = new Array<number>(totalLockMonths + 1).fill(0);
  const earnedByMonth = new Array<number>(totalLockMonths + 1).fill(0);

  let oppBal = d;
  let depBal = d;
  let grossLostBefore = 0;
  let grossLostAfter = 0;
  let earnedTotal = 0;

  for (let m = 1; m <= totalLockMonths; m++) {
    const oppMonth = isCompound ? oppBal * rOpp : d * rOpp;
    if (isCompound) oppBal += oppMonth;
    grossLostByMonth[m] = oppMonth;
    if (m <= mb) grossLostBefore += oppMonth;
    else grossLostAfter += oppMonth;

    if (rDep > 0) {
      if (params.depositInterestWithdrawable) {
        const depMonth = d * rDep;
        earnedByMonth[m] = depMonth;
        earnedTotal += depMonth;
      } else {
        const depMonth = isCompound ? depBal * rDep : d * rDep;
        if (isCompound) depBal += depMonth;
        earnedTotal += depMonth;
      }
    }
  }

  // Non-withdrawable deposit interest is paid back to borrower as a single inflow when released
  if (rDep > 0 && !params.depositInterestWithdrawable && totalLockMonths > 0) {
    earnedByMonth[totalLockMonths] += earnedTotal;
  }

  const grossLostTotal = grossLostBefore + grossLostAfter;
  const netLostTotal = grossLostTotal - earnedTotal;
  const monthlyLostSimple = d * rOpp;
  const monthlyNetAverage = totalLockMonths > 0 ? netLostTotal / totalLockMonths : 0;

  return {
    depositAmount: d,
    monthsBefore: mb,
    monthsAfter: ma,
    totalLockMonths,
    rOpp,
    rDep,
    grossLostByMonth,
    earnedByMonth,
    grossLostBefore,
    grossLostAfter,
    grossLostTotal,
    earnedTotal,
    netLostTotal,
    monthlyLostSimple,
    monthlyNetAverage,
  };
}

export function resolveScoreCost(input: LoanInput): number {
  if (input.scoreCostMode === 'deposit_lock') {
    const grace =
      input.graceMode === 'none' ? 0 : Math.max(0, Math.min(60, Math.round(input.graceMonths || 0)));
    const n = Math.max(1, Math.min(600, Math.round(input.installmentCount || 1)));
    const k = Math.max(1, Math.min(24, Math.round(input.intervalMonths || 1)));
    const firstAtZero = Boolean(input.firstInstallmentAtPurchase) && grace === 0;
    const totalLoanMonths = grace + (firstAtZero ? Math.max(0, n - 1) * k : n * k);
    const mAfter =
      input.lockAfterMode === 'none'
        ? 0
        : input.lockAfterMode === 'full_term'
        ? totalLoanMonths
        : Math.max(0, Math.round(input.lockMonthsAfter || 0));
    const stream = buildDepositOpportunityStream({
      depositAmount: input.lockDepositAmount || 0,
      monthsBefore: input.lockMonthsBefore || 0,
      monthsAfter: mAfter,
      opportunityRate: input.lockOpportunityRate || 0,
      depositOwnRate: input.lockDepositOwnRate || 0,
      depositInterestWithdrawable: Boolean(input.lockDepositInterestWithdrawable),
      compoundingMode: input.lockCompoundingMode === 'compound' ? 'compound' : 'simple',
    });
    return stream.netLostTotal;
  }
  if (input.scoreCostMode === 'percent') {
    return Math.max(0, (Math.max(0, input.amount) * Math.max(0, input.scoreCostPercent)) / 100);
  }
  if (input.scoreCostMode === 'units') {
    return Math.max(0, Math.max(0, input.scoreUnitCount) * Math.max(0, input.scoreUnitPrice));
  }
  return Math.max(0, input.scoreCostAmount);
}

/**
 * Standard annuity payment formula
 */
export function calcAnnuityPayment(principal: number, periodicRate: number, n: number): number {
  if (n <= 0) return 0;
  if (Math.abs(periodicRate) < 1e-12) return principal / n;
  const factor = Math.pow(1 + periodicRate, n);
  return (principal * periodicRate * factor) / (factor - 1);
}

/**
 * Detailed monthly IRR solver for arbitrary cash flow vectors (indexed by month 0..T).
 * Positive value = cash received by borrower; Negative value = cash paid by borrower.
 * Scans r >= 0 first with a fine progressive grid so non-conventional cash flows
 * (deposit_lock [-, +, -] and blocked holdback [+, -, +]) never pick bogus negative roots
 * or silently return 0%. Also reports multipleRoots when >= 2 roots appear in (0, 5.0].
 */
export function solveMonthlyIRRDetailed(cashFlowsByMonth: number[]): IRRSolveResult {
  if (!Array.isArray(cashFlowsByMonth) || cashFlowsByMonth.length === 0) {
    return { rate: 0, valid: false, multipleRoots: false, descartesSignChanges: 0, reason: 'empty' };
  }

  for (const v of cashFlowsByMonth) {
    if (!Number.isFinite(v)) {
      return { rate: 0, valid: false, multipleRoots: false, descartesSignChanges: 0, reason: 'non_finite' };
    }
  }

  // Trim trailing near-zero flows
  let lastIdx = cashFlowsByMonth.length - 1;
  while (lastIdx > 0 && Math.abs(cashFlowsByMonth[lastIdx]) < 1e-6) {
    lastIdx--;
  }
  if (lastIdx <= 0) {
    return { rate: 0, valid: false, multipleRoots: false, descartesSignChanges: 0, reason: 'no_sign_change' };
  }

  // Count sign changes (Descartes' rule)
  let hasPos = false;
  let hasNeg = false;
  let lastSign = 0;
  let signChanges = 0;
  let scaleMax = 0;
  for (let i = 0; i <= lastIdx; i++) {
    const cf = cashFlowsByMonth[i];
    if (Math.abs(cf) > scaleMax) scaleMax = Math.abs(cf);
    if (cf > 1e-6) {
      hasPos = true;
      if (lastSign < 0) signChanges++;
      lastSign = 1;
    } else if (cf < -1e-6) {
      hasNeg = true;
      if (lastSign > 0) signChanges++;
      lastSign = -1;
    }
  }
  if (!hasPos || !hasNeg || scaleMax === 0) {
    return { rate: 0, valid: false, multipleRoots: false, descartesSignChanges: signChanges, reason: 'no_sign_change' };
  }

  const npv = (r: number): number => {
    const onePlusR = 1 + r;
    if (onePlusR <= 1e-6) return NaN;
    let total = 0;
    let denom = 1;
    for (let t = 0; t <= lastIdx; t++) {
      const cf = cashFlowsByMonth[t];
      if (cf !== 0) {
        total += cf / denom;
      }
      denom *= onePlusR;
      if (!Number.isFinite(denom) || denom > 1e300) break;
    }
    return total;
  };

  const tolZero = Math.max(1e-6, scaleMax * 1e-10);

  const bisect = (a: number, b: number, faInit: number): number => {
    let low = a;
    let high = b;
    let fLow = faInit;
    for (let iter = 0; iter < 120; iter++) {
      const mid = (low + high) / 2;
      const fMid = npv(mid);
      if (!Number.isFinite(fMid)) return mid;
      if (Math.abs(fMid) < tolZero || Math.abs(high - low) < 1e-11) {
        return mid;
      }
      if (fLow * fMid <= 0) {
        high = mid;
      } else {
        low = mid;
        fLow = fMid;
      }
    }
    return (low + high) / 2;
  };

  const f0 = npv(0);
  const posGrid: number[] = [0];
  for (let r = 0.001; r <= 0.15 + 1e-9; r += 0.001) posGrid.push(Number(r.toFixed(6)));
  for (let r = 0.155; r <= 0.5 + 1e-9; r += 0.005) posGrid.push(Number(r.toFixed(6)));
  for (let r = 0.52; r <= 2.0 + 1e-9; r += 0.02) posGrid.push(Number(r.toFixed(6)));
  for (let r = 2.05; r <= 5.0 + 1e-9; r += 0.05) posGrid.push(Number(r.toFixed(6)));

  const brackets: Array<[number, number, number]> = [];
  let prevR = posGrid[0];
  let prevF = f0;
  for (let i = 1; i < posGrid.length; i++) {
    const r = posGrid[i];
    const f = npv(r);
    if (!Number.isFinite(f) || !Number.isFinite(prevF)) {
      prevR = r;
      prevF = f;
      continue;
    }
    if (Math.abs(prevF) <= tolZero) {
      if (brackets.length === 0 || brackets[brackets.length - 1][1] < prevR) {
        brackets.push([prevR, prevR, 0]);
      }
    } else if (Math.abs(f) <= tolZero) {
      if (brackets.length === 0 || brackets[brackets.length - 1][1] < r) {
        brackets.push([r, r, 0]);
      }
    } else if (prevF * f < 0) {
      brackets.push([prevR, r, prevF]);
    }
    prevR = r;
    prevF = f;
  }

  // If r=0 is an exact root AND there are no strictly positive roots, return 0 cleanly
  if (Math.abs(f0) <= tolZero) {
    const positiveBrackets = brackets.filter((b) => b[1] > 0);
    return {
      rate: 0,
      valid: true,
      multipleRoots: positiveBrackets.length >= 1,
      descartesSignChanges: signChanges,
    };
  }

  if (brackets.length > 0) {
    const [a, b, fa] = brackets[0];
    const root = a === b ? a : bisect(a, b, fa);
    return {
      rate: root,
      valid: Number.isFinite(root),
      multipleRoots: brackets.length >= 2,
      descartesSignChanges: signChanges,
    };
  }

  // No root in [0, 5.0]. Only search negative rates if borrower genuinely received more than repaid (f(0) > 0)
  if (f0 > 0) {
    const negGrid: number[] = [0];
    for (let r = -0.001; r >= -0.1 - 1e-9; r -= 0.001) negGrid.push(Number(r.toFixed(6)));
    for (let r = -0.11; r >= -0.5 - 1e-9; r -= 0.01) negGrid.push(Number(r.toFixed(6)));
    for (let r = -0.52; r >= -0.95 - 1e-9; r -= 0.02) negGrid.push(Number(r.toFixed(6)));

    let pR = negGrid[0];
    let pF = f0;
    for (let i = 1; i < negGrid.length; i++) {
      const r = negGrid[i];
      const f = npv(r);
      if (Number.isFinite(f) && Number.isFinite(pF) && pF * f <= 0) {
        const root = bisect(r, pR, f);
        return {
          rate: root,
          valid: Number.isFinite(root),
          multipleRoots: false,
          descartesSignChanges: signChanges,
        };
      }
      pR = r;
      pF = f;
    }
  }

  return {
    rate: 0,
    valid: false,
    multipleRoots: false,
    descartesSignChanges: signChanges,
    reason: 'no_root',
  };
}

/**
 * Exact monthly IRR solver returning 0 when no valid root exists (backwards-compatible wrapper).
 * Prefer solveMonthlyIRRDetailed for user-facing calculations that need validity reporting.
 */
export function solveMonthlyIRR(cashFlowsByMonth: number[]): number {
  const res = solveMonthlyIRRDetailed(cashFlowsByMonth);
  return res.valid ? res.rate : 0;
}

/**
 * Solves initial payment A1 for a graduated payment loan so ending balance = 0.
 */
function solveGraduatedFirstPayment(
  principal: number,
  periodicRate: number,
  n: number,
  stepValue: number,
  stepEvery: number,
  mode: 'pct' | 'fixed'
): number {
  if (n <= 0 || principal <= 0) return 0;
  const stepLen = Math.max(1, stepEvery);
  const safeStep = mode === 'pct' ? Math.max(-50, stepValue) : stepValue;

  const endingBalance = (a1: number): number => {
    let bal = principal;
    let pmt = a1;
    for (let i = 1; i <= n; i++) {
      const stepIdx = Math.floor((i - 1) / stepLen);
      if (mode === 'pct') {
        pmt = a1 * Math.pow(1 + safeStep / 100, stepIdx);
      } else {
        pmt = Math.max(0, a1 + safeStep * stepIdx);
      }
      const interest = bal * periodicRate;
      bal = bal + interest - pmt;
    }
    return bal;
  };

  let low = 0;
  let high = Math.max(principal * 2, calcAnnuityPayment(principal, periodicRate, n) * 5 + 1000);
  while (endingBalance(high) > 0 && high < principal * 100) {
    high *= 2;
  }

  for (let iter = 0; iter < 100; iter++) {
    const mid = (low + high) / 2;
    const eb = endingBalance(mid);
    if (Math.abs(eb) < 1e-4) return mid;
    if (eb > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return (low + high) / 2;
}

/**
 * Main comprehensive loan calculation engine
 */
export function calculateLoan(input: LoanInput): LoanResult {
  const P = Number.isFinite(input.amount) ? Math.max(0, input.amount) : 0;
  const R =
    input.method === 'zero_fee'
      ? 0
      : Number.isFinite(input.annualRate)
      ? Math.max(0, input.annualRate)
      : 0;
  const n = Math.max(1, Math.min(600, Math.round(Number.isFinite(input.installmentCount) ? input.installmentCount : 1)));
  const k = Math.max(1, Math.min(24, Math.round(Number.isFinite(input.intervalMonths) ? input.intervalMonths : 1)));
  const graceMonths =
    input.graceMode === 'none'
      ? 0
      : Math.max(0, Math.min(60, Math.round(Number.isFinite(input.graceMonths) ? input.graceMonths : 0)));
  const periodicRate = (R / 1200) * k;
  const monthlyRate = R / 1200;

  const scoreCost = resolveScoreCost(input);
  const otherUpfrontFees =
    Math.max(0, Number.isFinite(input.upfrontFee) ? input.upfrontFee : 0) +
    Math.max(0, Number.isFinite(input.insuranceUpfront) ? input.insuranceUpfront : 0);
  const blockedAmount = Math.max(
    0,
    (P * Math.min(99, Math.max(0, Number.isFinite(input.blockedPercent) ? input.blockedPercent : 0))) / 100
  );
  const monthlyFeePerInstallment = Math.max(0, Number.isFinite(input.monthlyFee) ? input.monthlyFee : 0);

  const [todayY, todayM] = getTodayJalali();
  const schedule: ScheduleRow[] = [];

  // Track grace period
  let effectivePrincipal = P;
  let totalGraceInterest = 0;
  let spreadGracePerInstallment = 0;

  if (graceMonths > 0) {
    if (input.graceMode === 'compound') {
      // Bank central compound interest during grace period
      let bal = P;
      for (let gm = 1; gm <= graceMonths; gm++) {
        const gInt = bal * monthlyRate;
        bal += gInt;
        totalGraceInterest += gInt;
        const [jy, jm] = addMonthsToJalali(todayY, todayM, gm);
        schedule.push({
          index: 0,
          monthNumber: gm,
          jalaliYear: jy,
          jalaliMonth: jm,
          isGrace: true,
          label: `دوره تنفس (ماه ${gm})`,
          payment: 0,
          principal: 0,
          interest: gInt,
          fee: 0,
          cumulativePaid: 0,
          remainingBalance: bal,
        });
      }
      effectivePrincipal = bal;
    } else if (input.graceMode === 'spread') {
      totalGraceInterest = P * monthlyRate * graceMonths;
      spreadGracePerInstallment = totalGraceInterest / n;
      for (let gm = 1; gm <= graceMonths; gm++) {
        const [jy, jm] = addMonthsToJalali(todayY, todayM, gm);
        schedule.push({
          index: 0,
          monthNumber: gm,
          jalaliYear: jy,
          jalaliMonth: jm,
          isGrace: true,
          label: `دوره تنفس (ماه ${gm})`,
          payment: 0,
          principal: 0,
          interest: 0,
          fee: 0,
          cumulativePaid: 0,
          remainingBalance: P,
        });
      }
    } else if (input.graceMode === 'interest_only') {
      const gInt = P * monthlyRate;
      totalGraceInterest = gInt * graceMonths;
      for (let gm = 1; gm <= graceMonths; gm++) {
        const [jy, jm] = addMonthsToJalali(todayY, todayM, gm);
        schedule.push({
          index: 0,
          monthNumber: gm,
          jalaliYear: jy,
          jalaliMonth: jm,
          isGrace: true,
          label: `تنفس — پرداخت سود (ماه ${gm})`,
          payment: gInt + monthlyFeePerInstallment,
          principal: 0,
          interest: gInt,
          fee: monthlyFeePerInstallment,
          cumulativePaid: (gInt + monthlyFeePerInstallment) * gm,
          remainingBalance: P,
        });
      }
    }
  }

  let upfrontQarzCommission = 0;
  let discountUpfrontInterest = 0;
  let cumulativePaid = schedule.length > 0 ? schedule[schedule.length - 1].cumulativePaid : 0;
  let remaining = effectivePrincipal;
  let totalInterestBank = totalGraceInterest;
  let totalMonthlyFees = input.graceMode === 'interest_only' ? monthlyFeePerInstallment * graceMonths : 0;

  const firstAtZero = Boolean(input.firstInstallmentAtPurchase) && graceMonths === 0;
  const repaymentPayments: number[] = [];

  if (input.method === 'annuity' || input.method === 'zero_fee') {
    const rawAnnuity =
      input.method === 'zero_fee'
        ? effectivePrincipal / n
        : calcAnnuityPayment(effectivePrincipal, periodicRate, n);
    const basePmt =
      firstAtZero && input.method === 'annuity' && periodicRate > 0
        ? rawAnnuity / (1 + periodicRate)
        : rawAnnuity;
    for (let i = 1; i <= n; i++) {
      const monthNum = graceMonths + (firstAtZero ? i - 1 : i) * k;
      const [jy, jm] = addMonthsToJalali(todayY, todayM, monthNum);
      const interest =
        input.method === 'zero_fee' || (firstAtZero && i === 1) ? 0 : remaining * periodicRate;
      let principalSlice = basePmt - interest;
      if (i === n) principalSlice = remaining;
      const pmtTotal = principalSlice + interest + spreadGracePerInstallment + monthlyFeePerInstallment;
      remaining = Math.max(0, remaining - principalSlice);
      cumulativePaid += pmtTotal;
      totalInterestBank += interest;
      totalMonthlyFees += monthlyFeePerInstallment;
      repaymentPayments.push(pmtTotal);

      schedule.push({
        index: i,
        monthNumber: monthNum,
        jalaliYear: jy,
        jalaliMonth: jm,
        isGrace: false,
        label: firstAtZero && i === 1 ? 'قسط اول (زمان خرید)' : 'قسط عادی',
        payment: pmtTotal,
        principal: principalSlice,
        interest: interest + spreadGracePerInstallment,
        fee: monthlyFeePerInstallment,
        cumulativePaid,
        remainingBalance: remaining,
      });
    }
  } else if (input.method === 'simple') {
    // Traditional CBI simple interest formula: P * R * (n*k + k) / 2400
    const simpleInterest = (effectivePrincipal * R * (n * k + k)) / 2400;
    const principalSlice = effectivePrincipal / n;
    const interestSlice = simpleInterest / n;
    for (let i = 1; i <= n; i++) {
      const monthNum = graceMonths + i * k;
      const [jy, jm] = addMonthsToJalali(todayY, todayM, monthNum);
      const pSlice = i === n ? remaining : principalSlice;
      const pmtTotal = pSlice + interestSlice + spreadGracePerInstallment + monthlyFeePerInstallment;
      remaining = Math.max(0, remaining - pSlice);
      cumulativePaid += pmtTotal;
      totalInterestBank += interestSlice;
      totalMonthlyFees += monthlyFeePerInstallment;
      repaymentPayments.push(pmtTotal);

      schedule.push({
        index: i,
        monthNumber: monthNum,
        jalaliYear: jy,
        jalaliMonth: jm,
        isGrace: false,
        label: 'قسط ساده (روش قدیم)',
        payment: pmtTotal,
        principal: pSlice,
        interest: interestSlice + spreadGracePerInstallment,
        fee: monthlyFeePerInstallment,
        cumulativePaid,
        remainingBalance: remaining,
      });
    }
  } else if (input.method === 'qarz_11_1') {
    // Exact Iranian CBI Qarz-ul-Hasaneh rule:
    // Each 12-month cycle: month 1 pays annual commission on opening balance of that year;
    // remaining months (11 in full year, or remInstallments - 1 in partial final year with >=2 months) repay principal.
    // Fixed edge cases: n === 1 (commission + principal in single row) and n % 12 === 1 (final lone month pays principal).
    const fullYears = Math.floor(n / 12);
    const remInstallments = n % 12;
    const principalMonthsCount =
      n === 1
        ? 1
        : fullYears * 11 + (remInstallments === 1 ? 1 : remInstallments > 1 ? remInstallments - 1 : 0);
    const fixedPrincipalSlice =
      principalMonthsCount > 0 ? effectivePrincipal / principalMonthsCount : effectivePrincipal;

    let idx = 1;
    let yearIdx = 1;
    while (idx <= n) {
      const monthsInThisCycle = Math.min(12, n - idx + 1);
      const cycleMonthsDuration = monthsInThisCycle * k;
      const annualComm = (remaining * R * cycleMonthsDuration) / 1200;

      if (n === 1) {
        const monthNum = graceMonths + k;
        const [jy, jm] = addMonthsToJalali(todayY, todayM, monthNum);
        const pSlice = remaining;
        const pmtTotal = pSlice + annualComm + spreadGracePerInstallment + monthlyFeePerInstallment;
        remaining = 0;
        cumulativePaid += pmtTotal;
        totalInterestBank += annualComm;
        totalMonthlyFees += monthlyFeePerInstallment;
        repaymentPayments.push(pmtTotal);

        schedule.push({
          index: 1,
          monthNumber: monthNum,
          jalaliYear: jy,
          jalaliMonth: jm,
          isGrace: false,
          label: 'اصل + کارمزد (تک‌قسطه)',
          payment: pmtTotal,
          principal: pSlice,
          interest: annualComm + spreadGracePerInstallment,
          fee: monthlyFeePerInstallment,
          cumulativePaid,
          remainingBalance: 0,
        });
        idx++;
        break;
      }

      const isCommissionFirst = monthsInThisCycle >= 2;
      if (isCommissionFirst) {
        const monthNum = graceMonths + idx * k;
        const [jy, jm] = addMonthsToJalali(todayY, todayM, monthNum);
        const pmtTotal = annualComm + spreadGracePerInstallment + monthlyFeePerInstallment;
        cumulativePaid += pmtTotal;
        totalInterestBank += annualComm;
        totalMonthlyFees += monthlyFeePerInstallment;
        repaymentPayments.push(pmtTotal);

        schedule.push({
          index: idx,
          monthNumber: monthNum,
          jalaliYear: jy,
          jalaliMonth: jm,
          isGrace: false,
          label: `کارمزد سال ${yearIdx}`,
          payment: pmtTotal,
          principal: 0,
          interest: annualComm + spreadGracePerInstallment,
          fee: monthlyFeePerInstallment,
          cumulativePaid,
          remainingBalance: remaining,
        });
        idx++;
      }

      const startPrincipalIdx = isCommissionFirst ? 1 : 0;
      for (let j = startPrincipalIdx; j < monthsInThisCycle && idx <= n; j++) {
        const monthNum = graceMonths + idx * k;
        const [jy, jm] = addMonthsToJalali(todayY, todayM, monthNum);
        const pSlice = idx === n ? remaining : Math.min(remaining, fixedPrincipalSlice);
        const pmtTotal = pSlice + spreadGracePerInstallment + monthlyFeePerInstallment;
        remaining = Math.max(0, remaining - pSlice);
        cumulativePaid += pmtTotal;
        totalMonthlyFees += monthlyFeePerInstallment;
        repaymentPayments.push(pmtTotal);

        schedule.push({
          index: idx,
          monthNumber: monthNum,
          jalaliYear: jy,
          jalaliMonth: jm,
          isGrace: false,
          label: `اصل وام (سال ${yearIdx})`,
          payment: pmtTotal,
          principal: pSlice,
          interest: spreadGracePerInstallment,
          fee: monthlyFeePerInstallment,
          cumulativePaid,
          remainingBalance: remaining,
        });
        idx++;
      }
      yearIdx++;
    }
  } else if (input.method === 'qarz_spread') {
    // Annual commission calculated on opening balance of each year, spread evenly across that year's installments
    const equalPrincipal = effectivePrincipal / n;
    let idx = 1;
    let yearIdx = 1;
    while (idx <= n) {
      const countInYear = Math.min(12, n - idx + 1);
      const yearDurationMonths = countInYear * k;
      const yearComm = (remaining * R * yearDurationMonths) / 1200;
      const commPerInst = yearComm / countInYear;

      for (let j = 0; j < countInYear && idx <= n; j++) {
        const monthNum = graceMonths + idx * k;
        const [jy, jm] = addMonthsToJalali(todayY, todayM, monthNum);
        const pSlice = idx === n ? remaining : equalPrincipal;
        const pmtTotal = pSlice + commPerInst + spreadGracePerInstallment + monthlyFeePerInstallment;
        remaining = Math.max(0, remaining - pSlice);
        cumulativePaid += pmtTotal;
        totalInterestBank += commPerInst;
        totalMonthlyFees += monthlyFeePerInstallment;
        repaymentPayments.push(pmtTotal);

        schedule.push({
          index: idx,
          monthNumber: monthNum,
          jalaliYear: jy,
          jalaliMonth: jm,
          isGrace: false,
          label: `قسط سال ${yearIdx}`,
          payment: pmtTotal,
          principal: pSlice,
          interest: commPerInst + spreadGracePerInstallment,
          fee: monthlyFeePerInstallment,
          cumulativePaid,
          remainingBalance: remaining,
        });
        idx++;
      }
      yearIdx++;
    }
  } else if (input.method === 'qarz_upfront') {
    // Year 1 commission deducted upfront at t=0; subsequent years' commission paid on 1st month of each year
    const equalPrincipal = effectivePrincipal / n;
    let idx = 1;
    let yearIdx = 1;
    while (idx <= n) {
      const countInYear = Math.min(12, n - idx + 1);
      const yearDurationMonths = countInYear * k;
      const yearComm = (remaining * R * yearDurationMonths) / 1200;

      if (yearIdx === 1) {
        upfrontQarzCommission = yearComm;
        totalInterestBank += yearComm;
      }

      for (let j = 0; j < countInYear && idx <= n; j++) {
        const monthNum = graceMonths + idx * k;
        const [jy, jm] = addMonthsToJalali(todayY, todayM, monthNum);
        const pSlice = idx === n ? remaining : equalPrincipal;
        const commThisMonth = yearIdx > 1 && j === 0 ? yearComm : 0;
        const pmtTotal = pSlice + commThisMonth + spreadGracePerInstallment + monthlyFeePerInstallment;
        remaining = Math.max(0, remaining - pSlice);
        cumulativePaid += pmtTotal;
        if (commThisMonth > 0) totalInterestBank += commThisMonth;
        totalMonthlyFees += monthlyFeePerInstallment;
        repaymentPayments.push(pmtTotal);

        schedule.push({
          index: idx,
          monthNumber: monthNum,
          jalaliYear: jy,
          jalaliMonth: jm,
          isGrace: false,
          label: commThisMonth > 0 ? `قسط + کارمزد سال ${yearIdx}` : `قسط اصل (سال ${yearIdx})`,
          payment: pmtTotal,
          principal: pSlice,
          interest: commThisMonth + spreadGracePerInstallment,
          fee: monthlyFeePerInstallment,
          cumulativePaid,
          remainingBalance: remaining,
        });
        idx++;
      }
      yearIdx++;
    }
  } else if (input.method === 'graduated_pct' || input.method === 'graduated_fixed') {
    const stepMode = input.method === 'graduated_pct' ? 'pct' : 'fixed';
    const stepEvery = Math.max(1, Math.round(input.stepEveryInstallments || 12));
    const safeStepValue = stepMode === 'pct' ? Math.max(-50, input.stepValue) : input.stepValue;
    const a1 = solveGraduatedFirstPayment(
      effectivePrincipal,
      periodicRate,
      n,
      safeStepValue,
      stepEvery,
      stepMode
    );

    for (let i = 1; i <= n; i++) {
      const monthNum = graceMonths + i * k;
      const [jy, jm] = addMonthsToJalali(todayY, todayM, monthNum);
      const stepIdx = Math.floor((i - 1) / stepEvery);
      const scheduledBase =
        stepMode === 'pct'
          ? a1 * Math.pow(1 + safeStepValue / 100, stepIdx)
          : Math.max(0, a1 + safeStepValue * stepIdx);
      const interest = remaining * periodicRate;
      const pSlice = i === n ? remaining : scheduledBase - interest;
      const pmtTotal = pSlice + interest + spreadGracePerInstallment + monthlyFeePerInstallment;
      remaining = Math.max(0, remaining - pSlice);
      cumulativePaid += pmtTotal;
      totalInterestBank += interest;
      totalMonthlyFees += monthlyFeePerInstallment;
      repaymentPayments.push(pmtTotal);

      schedule.push({
        index: i,
        monthNumber: monthNum,
        jalaliYear: jy,
        jalaliMonth: jm,
        isGrace: false,
        label: `پله ${stepIdx + 1}`,
        payment: pmtTotal,
        principal: pSlice,
        interest: interest + spreadGracePerInstallment,
        fee: monthlyFeePerInstallment,
        cumulativePaid,
        remainingBalance: remaining,
      });
    }
  } else if (input.method === 'equal_principal') {
    const principalSlice = effectivePrincipal / n;
    for (let i = 1; i <= n; i++) {
      const monthNum = graceMonths + i * k;
      const [jy, jm] = addMonthsToJalali(todayY, todayM, monthNum);
      const interest = remaining * periodicRate;
      const pSlice = i === n ? remaining : principalSlice;
      const pmtTotal = pSlice + interest + spreadGracePerInstallment + monthlyFeePerInstallment;
      remaining = Math.max(0, remaining - pSlice);
      cumulativePaid += pmtTotal;
      totalInterestBank += interest;
      totalMonthlyFees += monthlyFeePerInstallment;
      repaymentPayments.push(pmtTotal);

      schedule.push({
        index: i,
        monthNumber: monthNum,
        jalaliYear: jy,
        jalaliMonth: jm,
        isGrace: false,
        label: 'اصل ثابت',
        payment: pmtTotal,
        principal: pSlice,
        interest: interest + spreadGracePerInstallment,
        fee: monthlyFeePerInstallment,
        cumulativePaid,
        remainingBalance: remaining,
      });
    }
  } else if (input.method === 'discount') {
    // Advance/discount interest deducted upfront at t=0
    discountUpfrontInterest = (effectivePrincipal * R * (n * k + k)) / 2400;
    const principalSlice = effectivePrincipal / n;
    totalInterestBank += discountUpfrontInterest;
    for (let i = 1; i <= n; i++) {
      const monthNum = graceMonths + i * k;
      const [jy, jm] = addMonthsToJalali(todayY, todayM, monthNum);
      const pSlice = i === n ? remaining : principalSlice;
      const pmtTotal = pSlice + spreadGracePerInstallment + monthlyFeePerInstallment;
      remaining = Math.max(0, remaining - pSlice);
      cumulativePaid += pmtTotal;
      totalMonthlyFees += monthlyFeePerInstallment;
      repaymentPayments.push(pmtTotal);

      schedule.push({
        index: i,
        monthNumber: monthNum,
        jalaliYear: jy,
        jalaliMonth: jm,
        isGrace: false,
        label: 'بازپرداخت اصل (سود کسرشده)',
        payment: pmtTotal,
        principal: pSlice,
        interest: spreadGracePerInstallment,
        fee: monthlyFeePerInstallment,
        cumulativePaid,
        remainingBalance: remaining,
      });
    }
  }

  const totalDurationMonths = graceMonths + (firstAtZero ? Math.max(0, n - 1) * k : n * k);
  const paidAtPurchase = firstAtZero ? schedule.find((r) => !r.isGrace && r.monthNumber === 0)?.payment ?? 0 : 0;
  const isDepositLock = input.scoreCostMode === 'deposit_lock';

  let depositLockInfo: LoanResult['depositLockInfo'] = undefined;
  let cashUpfrontScoreCost = scoreCost;
  let depositLockStream: ReturnType<typeof buildDepositOpportunityStream> | null = null;

  if (isDepositLock) {
    const mAfter =
      input.lockAfterMode === 'none'
        ? 0
        : input.lockAfterMode === 'full_term'
        ? totalDurationMonths
        : Math.max(0, Math.round(input.lockMonthsAfter || 0));
    const compMode: 'simple' | 'compound' =
      input.lockCompoundingMode === 'compound' ? 'compound' : 'simple';
    const ownRate = Math.max(0, Number.isFinite(input.lockDepositOwnRate) ? input.lockDepositOwnRate! : 0);
    const withdrawable = Boolean(input.lockDepositInterestWithdrawable);

    depositLockStream = buildDepositOpportunityStream({
      depositAmount: input.lockDepositAmount || 0,
      monthsBefore: input.lockMonthsBefore || 0,
      monthsAfter: mAfter,
      opportunityRate: input.lockOpportunityRate || 0,
      depositOwnRate: ownRate,
      depositInterestWithdrawable: withdrawable,
      compoundingMode: compMode,
    });

    depositLockInfo = {
      depositAmount: depositLockStream.depositAmount,
      monthsBefore: depositLockStream.monthsBefore,
      monthsAfter: depositLockStream.monthsAfter,
      totalLockMonths: depositLockStream.totalLockMonths,
      opportunityRate: Math.max(0, input.lockOpportunityRate || 0),
      depositOwnRate: ownRate,
      depositInterestWithdrawable: withdrawable,
      compoundingMode: compMode,
      monthlyLostProfit: depositLockStream.monthlyNetAverage,
      lostProfitBefore: depositLockStream.grossLostBefore,
      lostProfitAfter: depositLockStream.grossLostAfter,
      earnedDepositInterest: depositLockStream.earnedTotal,
      grossLostProfit: depositLockStream.grossLostTotal,
      totalLostProfit: depositLockStream.netLostTotal,
      resalatMode: Boolean(input.lockResalatMode),
    };
    // Lost deposit profit is NOT deducted upfront from loan cash received;
    // it occurs monthly across the exact lock window.
    cashUpfrontScoreCost = 0;
  }

  const rawMarketPrice = Math.max(0, Number.isFinite(input.marketCashPrice) ? input.marketCashPrice! : 0);
  const effectiveBaseValue = rawMarketPrice > 0 ? rawMarketPrice : P;
  const marketPriceDiff = rawMarketPrice > 0 ? P - rawMarketPrice : 0;

  const upfrontTotal =
    cashUpfrontScoreCost + otherUpfrontFees + upfrontQarzCommission + discountUpfrontInterest;
  const netCashReceived = effectiveBaseValue - upfrontTotal - blockedAmount - paidAtPurchase;
  const hasNegativeCashFlowError = P <= 0 || netCashReceived <= 0;

  // Build exact monthly cash flow array for ALL costs (with score/fees/blocked deposit or deposit-lock opportunity cost)
  let cfAll: number[];
  const cfDisbursementAtZero = effectiveBaseValue - upfrontTotal - blockedAmount;
  if (isDepositLock && depositLockStream) {
    const mb = depositLockStream.monthsBefore;
    const totalLock = depositLockStream.totalLockMonths;
    const timelineLen = Math.max(mb + totalDurationMonths, totalLock);
    cfAll = new Array<number>(timelineLen + 1).fill(0);
    // Foregone profit (outflow) and any deposit interest earned (inflow) on exact months
    for (let m = 1; m <= totalLock; m++) {
      cfAll[m] -= depositLockStream.grossLostByMonth[m];
      cfAll[m] += depositLockStream.earnedByMonth[m];
    }
    // Loan disbursed at month mb
    cfAll[mb] += cfDisbursementAtZero;
    // Repayments shifted by mb
    for (const row of schedule) {
      const idx = mb + row.monthNumber;
      if (idx >= 0 && idx <= timelineLen) {
        cfAll[idx] -= row.payment;
      }
    }
    // Blocked-from-loan holdback returns at end of loan term
    cfAll[mb + totalDurationMonths] += blockedAmount;
  } else {
    cfAll = new Array<number>(totalDurationMonths + 1).fill(0);
    cfAll[0] = cfDisbursementAtZero;
    for (const row of schedule) {
      if (row.monthNumber >= 0 && row.monthNumber <= totalDurationMonths) {
        cfAll[row.monthNumber] -= row.payment;
      }
    }
    // Blocked deposit returns to borrower at the end of loan
    cfAll[totalDurationMonths] += blockedAmount;
  }

  // Build cash flow array for bank structure ONLY (no score purchase, no extra fees)
  const cfBankOnly = new Array<number>(totalDurationMonths + 1).fill(0);
  cfBankOnly[0] = P - upfrontQarzCommission - discountUpfrontInterest;
  for (const row of schedule) {
    if (row.monthNumber >= 0 && row.monthNumber <= totalDurationMonths) {
      cfBankOnly[row.monthNumber] -= row.payment - row.fee;
    }
  }

  const irrRes: IRRSolveResult = hasNegativeCashFlowError
    ? { rate: 0, valid: false, multipleRoots: false, descartesSignChanges: 0, reason: 'no_root' }
    : solveMonthlyIRRDetailed(cfAll);
  const bankOnlyIRRRes = P <= 0
    ? { rate: 0, valid: false, multipleRoots: false, descartesSignChanges: 0, reason: 'empty' as const }
    : solveMonthlyIRRDetailed(cfBankOnly);

  const monthlyIRR = irrRes.valid ? irrRes.rate : 0;
  const bankOnlyMonthlyIRR = bankOnlyIRRRes.valid ? bankOnlyIRRRes.rate : 0;

  const equivalentNominalAPR = monthlyIRR * 12 * 100;
  const effectiveAnnualRate = irrRes.valid ? (Math.pow(1 + monthlyIRR, 12) - 1) * 100 : 0;
  const bankOnlyAPR = bankOnlyMonthlyIRR * 12 * 100;

  const cashFlowWarnings: string[] = [];
  if (irrRes.multipleRoots) {
    cashFlowWarnings.push(
      'به دلیل تغییر علامت‌های چندگانه در جریان نقدی (مانند مسدودی قبل از وام یا بازگشت سپرده در پایان)، بیش از یک نرخ ریاضی وجود دارد؛ اولین نرخ اقتصادی غیرمنفی نمایش داده شده است.'
    );
  }
  if (!hasNegativeCashFlowError && !irrRes.valid && totalDurationMonths > 0) {
    cashFlowWarnings.push(
      'برای این ترکیب از جریان نقدی، نرخ بازده داخلی (IRR) یکتا و قابل اعتمادی در بازه استاندارد محاسبه نشد.'
    );
  }

  const totalPaidInstallments = schedule.reduce((acc, r) => acc + r.payment, 0);
  // True total economic outflow (including upfront score cost or net lost deposit interest)
  const totalPaidAll =
    totalPaidInstallments +
    scoreCost +
    otherUpfrontFees +
    upfrontQarzCommission +
    discountUpfrontInterest;
  const totalCostOfBorrowing = totalPaidAll - effectiveBaseValue;

  const years = totalDurationMonths / 12;
  const flatAnnualRate =
    netCashReceived > 0 && years > 0 ? (totalCostOfBorrowing / netCashReceived / years) * 100 : 0;
  // Equivalent simple interest rate using CBI old formula inverted on net cash received
  const equivalentSimpleRate =
    netCashReceived > 0 && n > 0
      ? (totalCostOfBorrowing * 2400) / (netCashReceived * (n * k + k + graceMonths * 2))
      : 0;

  const firstInstallment = repaymentPayments[0] ?? 0;
  const maxInstallment = repaymentPayments.length > 0 ? Math.max(...repaymentPayments) : 0;
  const minInstallment = repaymentPayments.length > 0 ? Math.min(...repaymentPayments) : 0;
  const averageInstallment =
    repaymentPayments.length > 0
      ? repaymentPayments.reduce((a, b) => a + b, 0) / repaymentPayments.length
      : 0;

  // Regular installment (most representative non-zero principal payment for qarz_11_1)
  let regularInstallment = firstInstallment;
  if (input.method === 'qarz_11_1' && repaymentPayments.length > 1) {
    regularInstallment = repaymentPayments[1];
  } else if (input.method === 'annuity' || input.method === 'simple' || input.method === 'qarz_spread') {
    regularInstallment = firstInstallment;
  }

  return {
    schedule,
    firstInstallment,
    regularInstallment,
    maxInstallment,
    minInstallment,
    averageInstallment,

    principal: P,
    effectivePrincipalAfterGrace: effectivePrincipal,
    totalInterestBank,
    totalGraceInterest,
    scoreCost,
    otherUpfrontFees,
    totalMonthlyFees,
    blockedAmount,
    totalHiddenAndScoreCost: scoreCost + otherUpfrontFees + totalMonthlyFees,

    netCashReceived,
    paidAtPurchase,
    effectiveBaseValue,
    marketPriceDiff,
    totalPaidAll,
    totalPaidInstallments,
    totalCostOfBorrowing,
    costPer100M:
      effectiveBaseValue > 0 ? (totalCostOfBorrowing / effectiveBaseValue) * 100_000_000 : 0,
    costRatioPercent:
      effectiveBaseValue > 0 ? (totalCostOfBorrowing / effectiveBaseValue) * 100 : 0,

    nominalRate: R,
    equivalentNominalAPR,
    effectiveAnnualRate,
    equivalentSimpleRate,
    flatAnnualRate,
    bankOnlyAPR,
    scoreRatePremium: irrRes.valid ? equivalentNominalAPR - bankOnlyAPR : 0,
    monthlyIRR: monthlyIRR * 100,

    totalDurationMonths,
    hasNegativeCashFlowError,
    aprValid: irrRes.valid,
    irrReason: irrRes.reason,
    hasMultipleIRRRoots: irrRes.multipleRoots,
    cashFlowWarnings: cashFlowWarnings.length > 0 ? cashFlowWarnings : undefined,
    depositLockInfo,
  };
}

/**
 * Generates sensitivity table of score cost % vs resulting equivalent APR and EAR
 */
export function buildScoreSensitivity(
  baseInput: LoanInput,
  percents: number[] = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50]
) {
  return percents.map((pct) => {
    const res = calculateLoan({
      ...baseInput,
      scoreCostMode: 'percent',
      scoreCostPercent: pct,
    });
    return {
      scorePercent: pct,
      scoreAmount: (baseInput.amount * pct) / 100,
      netCashReceived: res.netCashReceived,
      apr: res.equivalentNominalAPR,
      ear: res.effectiveAnnualRate,
      simple: res.equivalentSimpleRate,
      totalCost: res.totalCostOfBorrowing,
      valid: res.aprValid && !res.hasNegativeCashFlowError,
    };
  });
}

/**
 * Solves maximum score cost (in Toman & %) that keeps equivalent APR <= targetRate
 */
export function solveMaxScoreCostForTargetAPR(
  baseInput: LoanInput,
  targetAPR: number
): { maxAmount: number; maxPercent: number } {
  if (!Number.isFinite(baseInput.amount) || baseInput.amount <= 0 || !Number.isFinite(targetAPR) || targetAPR <= 0) {
    return { maxAmount: 0, maxPercent: 0 };
  }
  const zeroRes = calculateLoan({
    ...baseInput,
    scoreCostMode: 'amount',
    scoreCostAmount: 0,
  });
  if (zeroRes.hasNegativeCashFlowError || !zeroRes.aprValid || zeroRes.equivalentNominalAPR >= targetAPR) {
    return { maxAmount: 0, maxPercent: 0 };
  }

  const maxFeasibleUpfront = Math.max(
    0,
    baseInput.amount -
      Math.max(0, baseInput.upfrontFee) -
      Math.max(0, baseInput.insuranceUpfront) -
      (baseInput.amount * Math.min(99, Math.max(0, baseInput.blockedPercent))) / 100
  );
  let low = 0;
  let high = maxFeasibleUpfront * 0.99;
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    const res = calculateLoan({
      ...baseInput,
      scoreCostMode: 'amount',
      scoreCostAmount: mid,
    });
    if (res.hasNegativeCashFlowError || !res.aprValid || res.equivalentNominalAPR > targetAPR) {
      high = mid;
    } else {
      low = mid;
    }
  }
  const maxAmount = Math.round(low);
  const maxPercent = baseInput.amount > 0 ? (maxAmount / baseInput.amount) * 100 : 0;
  return { maxAmount, maxPercent };
}

/**
 * Reverse Solver 1: Find exact nominal APR, EAR, and simple rate given net loan, payment, count, interval
 */
export function solveRateFromPayment(
  netReceived: number,
  paymentPerInstallment: number,
  count: number,
  intervalMonths: number,
  upfrontExtraPaid = 0
): {
  apr: number;
  ear: number;
  simpleRate: number;
  monthlyRate: number;
  totalPaid: number;
  totalInterest: number;
  valid: boolean;
  multipleRoots: boolean;
  reason?: IRRInvalidReason;
} {
  const safeCount = Math.min(600, Math.round(Number.isFinite(count) ? count : 0));
  const safeInterval = Math.min(24, Math.round(Number.isFinite(intervalMonths) ? intervalMonths : 0));
  const netCash = netReceived - upfrontExtraPaid;
  const totalPaid = paymentPerInstallment * Math.max(0, safeCount);
  if (
    !Number.isFinite(netCash) ||
    !Number.isFinite(paymentPerInstallment) ||
    netCash <= 0 ||
    paymentPerInstallment <= 0 ||
    safeCount <= 0 ||
    safeInterval <= 0 ||
    totalPaid < netCash - 1e-6
  ) {
    return {
      apr: 0,
      ear: 0,
      simpleRate: 0,
      monthlyRate: 0,
      totalPaid,
      totalInterest: totalPaid - netCash,
      valid: false,
      multipleRoots: false,
      reason: 'no_root',
    };
  }
  const totalMonths = safeCount * safeInterval;
  const cf = new Array<number>(totalMonths + 1).fill(0);
  cf[0] = netCash;
  for (let i = 1; i <= safeCount; i++) {
    cf[i * safeInterval] -= paymentPerInstallment;
  }
  const irr = solveMonthlyIRRDetailed(cf);
  const mIRR = irr.rate;
  const apr = mIRR * 12 * 100;
  const ear = irr.valid ? (Math.pow(1 + mIRR, 12) - 1) * 100 : 0;
  const totalInterest = totalPaid - netCash;
  const simpleRate =
    (totalInterest * 2400) / (netCash * (safeCount * safeInterval + safeInterval));
  return {
    apr,
    ear,
    simpleRate,
    monthlyRate: mIRR * 100,
    totalPaid,
    totalInterest,
    valid: irr.valid,
    multipleRoots: irr.multipleRoots,
    reason: irr.reason,
  };
}

/**
 * Reverse Solver 2: Max loan amount affordable given monthly payment budget
 */
export function solveLoanFromPayment(
  payment: number,
  annualRate: number,
  count: number,
  intervalMonths: number,
  method: 'annuity' | 'simple'
): number {
  const safeCount = Math.max(0, Math.min(600, Math.round(Number.isFinite(count) ? count : 0)));
  const safeInterval = Math.max(1, Math.min(24, Math.round(Number.isFinite(intervalMonths) ? intervalMonths : 1)));
  const safeRate = Number.isFinite(annualRate) ? Math.max(0, annualRate) : 0;
  if (!Number.isFinite(payment) || payment <= 0 || safeCount <= 0) return 0;
  if (method === 'simple') {
    const factor = 1 + (safeRate * (safeCount * safeInterval + safeInterval)) / 2400;
    return (payment * safeCount) / factor;
  }
  const r = (safeRate / 1200) * safeInterval;
  if (Math.abs(r) < 1e-12) return payment * safeCount;
  return (payment * (1 - Math.pow(1 + r, -safeCount))) / r;
}

/**
 * Reverse Solver 3: Number of installments required to pay off loan with given payment
 */
export function solveInstallmentCount(
  principal: number,
  payment: number,
  annualRate: number,
  intervalMonths: number
): { count: number; feasible: boolean; minPayment: number } {
  const safeInterval = Math.max(1, Math.min(24, Math.round(Number.isFinite(intervalMonths) ? intervalMonths : 1)));
  const safeRate = Number.isFinite(annualRate) ? Math.max(0, annualRate) : 0;
  if (!Number.isFinite(principal) || !Number.isFinite(payment) || principal <= 0 || payment <= 0) {
    return { count: 0, feasible: false, minPayment: 0 };
  }
  const r = (safeRate / 1200) * safeInterval;
  const minPayment = principal * r;
  if (payment <= minPayment && r > 0) {
    return { count: 0, feasible: false, minPayment };
  }
  if (Math.abs(r) < 1e-12) {
    return { count: Math.ceil(principal / payment), feasible: true, minPayment: 0 };
  }
  const n = -Math.log(1 - (principal * r) / payment) / Math.log(1 + r);
  return { count: Math.max(1, Math.ceil(n - 1e-9)), feasible: Number.isFinite(n), minPayment };
}

export interface CustomCashFlowItem {
  id: string;
  month: number;
  amount: number; // positive = پرداخت به شما, negative = پرداخت شما (در رابط کاربری با نوع کنترل می‌شود)
  type: 'in' | 'out';
  note: string;
}

export function solveCustomCashFlowIRR(items: CustomCashFlowItem[]) {
  if (items.length === 0) {
    return {
      apr: 0,
      ear: 0,
      monthlyIRR: 0,
      netTotal: 0,
      totalIn: 0,
      totalOut: 0,
      valid: false,
      multipleRoots: false,
      reason: 'empty' as IRRInvalidReason,
    };
  }
  const maxMonth = Math.min(
    600,
    Math.max(0, ...items.map((x) => Math.max(0, Math.round(Number.isFinite(x.month) ? x.month : 0))))
  );
  const cf = new Array<number>(maxMonth + 1).fill(0);
  let totalIn = 0;
  let totalOut = 0;
  for (const item of items) {
    const m = Math.max(0, Math.min(600, Math.round(Number.isFinite(item.month) ? item.month : 0)));
    const val = Math.abs(Number.isFinite(item.amount) ? item.amount : 0);
    if (item.type === 'in') {
      cf[m] += val;
      totalIn += val;
    } else {
      cf[m] -= val;
      totalOut += val;
    }
  }
  if (totalIn === 0 || totalOut === 0) {
    return {
      apr: 0,
      ear: 0,
      monthlyIRR: 0,
      netTotal: totalIn - totalOut,
      totalIn,
      totalOut,
      valid: false,
      multipleRoots: false,
      reason: 'no_sign_change' as IRRInvalidReason,
    };
  }
  const irr = solveMonthlyIRRDetailed(cf);
  return {
    apr: irr.valid ? irr.rate * 12 * 100 : 0,
    ear: irr.valid ? (Math.pow(1 + irr.rate, 12) - 1) * 100 : 0,
    monthlyIRR: irr.valid ? irr.rate * 100 : 0,
    netTotal: totalIn - totalOut,
    totalIn,
    totalOut,
    valid: irr.valid,
    multipleRoots: irr.multipleRoots,
    reason: irr.reason,
  };
}

/**
 * Deposit / Average Balance Loan Calculator (خواب سپرده + هزینه فرصت)
 * Built directly on the exact month-by-month cash flow vector shared with calculateLoan (deposit_lock).
 */
export interface DepositLoanInput {
  depositAmount: number;               // مبلغ سپرده‌ای که می‌خوابانید
  waitMonths: number;                  // مدت خواب سپرده قبل از دریافت وام (ماه)
  loanMultiplierPercent: number;       // ضریب تسهیلات (مثلاً 100 یعنی برابر سپرده، 200 یعنی دو برابر)
  loanRate: number;                    // کارمزد/سود سالانه وام (مثلاً 4%)
  loanMonths: number;                  // مدت بازپرداخت وام (ماه)
  loanMethod: 'qarz_11_1' | 'qarz_spread' | 'annuity';
  keepDepositBlocked: boolean;         // آیا سپرده تا پایان اقساط مسدود می‌ماند؟
  opportunityRate: number;             // نرخ سود سالانه سپرده جایگزین (هزینه فرصت، مثلاً 23%)
  upfrontFee: number;                  // هزینه‌های اداری/تشکیل پرونده وام
  depositRate?: number;                // نرخ سود سالانه خود سپرده مسدودی (پیش‌فرض 0% برای قرض‌الحسنه)
  depositInterestWithdrawable?: boolean; // آیا سود خود سپرده ماهانه قابل برداشت است؟
  compoundingMode?: 'simple' | 'compound'; // روش محاسبه هزینه فرصت (پیش‌فرض simple — هم‌راستا با deposit_lock)
}

export function calculateDepositLoan(input: DepositLoanInput) {
  const depositAmount = Math.max(0, Number.isFinite(input.depositAmount) ? input.depositAmount : 0);
  const waitMonths = Math.max(0, Math.min(120, Math.round(Number.isFinite(input.waitMonths) ? input.waitMonths : 0)));
  const loanMonths = Math.max(1, Math.min(600, Math.round(Number.isFinite(input.loanMonths) ? input.loanMonths : 1)));
  const multiplier = Math.max(0, Number.isFinite(input.loanMultiplierPercent) ? input.loanMultiplierPercent : 0);
  const loanRate = Math.max(0, Number.isFinite(input.loanRate) ? input.loanRate : 0);
  const opportunityRate = Math.max(0, Number.isFinite(input.opportunityRate) ? input.opportunityRate : 0);
  const depositRate = Math.max(0, Number.isFinite(input.depositRate) ? input.depositRate! : 0);
  const withdrawable = Boolean(input.depositInterestWithdrawable);
  const compoundingMode: 'simple' | 'compound' =
    input.compoundingMode === 'compound' ? 'compound' : 'simple';
  const upfrontFee = Math.max(0, Number.isFinite(input.upfrontFee) ? input.upfrontFee : 0);

  const loanAmount = (depositAmount * multiplier) / 100;

  // Use the unified calculateLoan deposit_lock engine so both tabs stay 100% consistent
  const unifiedRes = calculateLoan({
    ...DEFAULT_LOAN_INPUT,
    amount: loanAmount,
    annualRate: loanRate,
    installmentCount: loanMonths,
    method: input.loanMethod,
    upfrontFee,
    scoreCostMode: 'deposit_lock',
    lockDepositAmount: depositAmount,
    lockMonthsBefore: waitMonths,
    lockAfterMode: input.keepDepositBlocked ? 'full_term' : 'none',
    lockMonthsAfter: 0,
    lockOpportunityRate: opportunityRate,
    lockDepositOwnRate: depositRate,
    lockDepositInterestWithdrawable: withdrawable,
    lockCompoundingMode: compoundingMode,
  });

  const lockInfo = unifiedRes.depositLockInfo;
  const lostInterestWait = lockInfo?.lostProfitBefore ?? 0;
  const lostInterestBlocked = lockInfo?.lostProfitAfter ?? 0;
  const grossLostOpportunity = lockInfo?.grossLostProfit ?? 0;
  const earnedDepositInterest = lockInfo?.earnedDepositInterest ?? 0;
  const totalLostOpportunity = lockInfo?.totalLostProfit ?? 0; // net lost = gross - earned

  const totalMonths = waitMonths + loanMonths;
  const monthsAfter = input.keepDepositBlocked ? loanMonths : 0;
  const stream = buildDepositOpportunityStream({
    depositAmount,
    monthsBefore: waitMonths,
    monthsAfter,
    opportunityRate,
    depositOwnRate: depositRate,
    depositInterestWithdrawable: withdrawable,
    compoundingMode,
  });

  // 1) Pure combined cash-flow vector (without external opportunity rate):
  //    Borrower locks deposit at t=0, receives deposit principal back at release, receives net loan at waitMonths, pays installments.
  const releaseMonth = input.keepDepositBlocked ? totalMonths : waitMonths;
  const cfCombined = new Array<number>(totalMonths + 1).fill(0);
  cfCombined[0] -= depositAmount;
  cfCombined[releaseMonth] += depositAmount;
  for (let m = 1; m <= stream.totalLockMonths; m++) {
    cfCombined[m] += stream.earnedByMonth[m];
  }
  cfCombined[waitMonths] += loanAmount - upfrontFee;
  for (const row of unifiedRes.schedule) {
    const t = waitMonths + row.monthNumber;
    if (t >= 0 && t <= totalMonths) {
      cfCombined[t] -= row.payment;
    }
  }
  const combinedIRRRes = solveMonthlyIRRDetailed(cfCombined);

  // 2) Opportunity-cost-adjusted cash-flow vector (computed inside unifiedRes.aprValid / equivalentNominalAPR)
  //    Present value at opportunityRate of the net lost profit stream = today's cash break-even ready-score price
  let pvLostOpportunity = 0;
  for (let m = 1; m <= stream.totalLockMonths; m++) {
    const netM = stream.grossLostByMonth[m] - stream.earnedByMonth[m];
    pvLostOpportunity += netM / Math.pow(1 + stream.rOpp, m);
  }
  const fairScorePriceBreakEven = Math.max(0, Math.round(pvLostOpportunity));
  const nominalBreakEvenScore = Math.max(0, Math.round(totalLostOpportunity));
  const fairScorePercentBreakEven =
    loanAmount > 0 ? (fairScorePriceBreakEven / loanAmount) * 100 : 0;

  // APR-equivalent break-even ready-score price (paid upfront at t=0 on an instant loan with identical bank terms)
  const aprBreakEven =
    unifiedRes.aprValid && loanAmount > 0
      ? solveMaxScoreCostForTargetAPR(
          {
            ...DEFAULT_LOAN_INPUT,
            amount: loanAmount,
            annualRate: loanRate,
            installmentCount: loanMonths,
            method: input.loanMethod,
            upfrontFee,
            scoreCostMode: 'amount',
            scoreCostAmount: 0,
          },
          unifiedRes.equivalentNominalAPR
        )
      : { maxAmount: 0, maxPercent: 0 };

  // Alternative bank balance if user had kept deposit in the benchmark account for totalMonths
  const bankDepositEndBalance =
    compoundingMode === 'compound'
      ? depositAmount * Math.pow(1 + stream.rOpp, totalMonths)
      : depositAmount * (1 + stream.rOpp * totalMonths);

  // Opportunity-cost cash flow vector exposed for audit/tests
  const cfOpportunity = new Array<number>(totalMonths + 1).fill(0);
  for (let m = 1; m <= stream.totalLockMonths; m++) {
    cfOpportunity[m] -= stream.grossLostByMonth[m];
    cfOpportunity[m] += stream.earnedByMonth[m];
  }
  cfOpportunity[waitMonths] += loanAmount - upfrontFee;
  for (const row of unifiedRes.schedule) {
    const t = waitMonths + row.monthNumber;
    if (t >= 0 && t <= totalMonths) {
      cfOpportunity[t] -= row.payment;
    }
  }

  return {
    loanAmount,
    monthlyInstallment: unifiedRes.regularInstallment,
    bankInterestPaid: unifiedRes.totalInterestBank,
    lostInterestWait,
    lostInterestBlocked,
    grossLostOpportunity,
    earnedDepositInterest,
    totalLostOpportunity,
    totalEffectiveCost: unifiedRes.totalCostOfBorrowing,
    effectiveAPRWithOpportunity: unifiedRes.equivalentNominalAPR,
    effectiveEARWithOpportunity: unifiedRes.effectiveAnnualRate,
    aprValid: unifiedRes.aprValid,
    irrReason: unifiedRes.irrReason,
    hasMultipleIRRRoots: unifiedRes.hasMultipleIRRRoots,
    cashFlowWarnings: unifiedRes.cashFlowWarnings,
    combinedCashFlowAPR: combinedIRRRes.valid ? combinedIRRRes.rate * 12 * 100 : null,
    combinedCashFlowValid: combinedIRRRes.valid,
    bankOnlyAPR: unifiedRes.bankOnlyAPR,
    bankDepositEndBalance,
    fairScorePriceBreakEven,
    fairScorePercentBreakEven,
    nominalBreakEvenScore,
    aprBreakEvenScoreAmount: aprBreakEven.maxAmount,
    aprBreakEvenScorePercent: aprBreakEven.maxPercent,
    isBetterThanWait:
      unifiedRes.aprValid && unifiedRes.equivalentNominalAPR < opportunityRate,
    cashFlowOpportunity: cfOpportunity,
    cashFlowCombined: cfCombined,
    compoundingMode,
  };
}

/**
 * Early Payoff / Settlement Calculator (تسویه زودتر از موعد)
 */
export function calculateEarlyPayoff(loanResult: LoanResult, settleAfterInstallment: number) {
  const rows = loanResult.schedule.filter((r) => !r.isGrace);
  const clamped = Math.max(0, Math.min(rows.length, Math.round(settleAfterInstallment)));
  if (clamped === 0) {
    return {
      paidSoFar: 0,
      remainingPrincipal: loanResult.effectivePrincipalAfterGrace,
      remainingScheduledPayments: loanResult.totalPaidInstallments,
      feesSaved: loanResult.totalMonthlyFees,
      interestSaved: Math.max(0, loanResult.totalInterestBank),
      totalIfSettledNow:
        loanResult.effectivePrincipalAfterGrace + loanResult.scoreCost + loanResult.otherUpfrontFees,
    };
  }
  const targetRow = rows[clamped - 1];
  const paidSoFar = targetRow.cumulativePaid;
  const remainingPrincipal = targetRow.remainingBalance;
  const remainingRows = rows.slice(clamped);
  const remainingScheduledPayments = remainingRows.reduce((s, r) => s + r.payment, 0);
  const feesSaved = remainingRows.reduce((s, r) => s + r.fee, 0);
  const interestSaved = Math.max(0, remainingScheduledPayments - remainingPrincipal - feesSaved);

  return {
    paidSoFar,
    remainingPrincipal,
    remainingScheduledPayments,
    feesSaved,
    interestSaved,
    totalIfSettledNow:
      paidSoFar + remainingPrincipal + loanResult.scoreCost + loanResult.otherUpfrontFees,
  };
}

/**
 * Prepayment / Extra Monthly Payment Impact
 */
export function calculatePrepaymentImpact(
  principal: number,
  annualRate: number,
  installmentCount: number,
  extraMonthly: number,
  oneTimeExtra = 0
) {
  const P = Math.max(0, Number.isFinite(principal) ? principal : 0);
  const R = Math.max(0, Number.isFinite(annualRate) ? annualRate : 0);
  const n = Math.max(1, Math.min(600, Math.round(Number.isFinite(installmentCount) ? installmentCount : 1)));
  const extra = Math.max(0, Number.isFinite(extraMonthly) ? extraMonthly : 0);
  const oneTime = Math.max(0, Number.isFinite(oneTimeExtra) ? oneTimeExtra : 0);
  if (P <= 0) {
    return {
      baseMonthly: 0,
      baseMonths: n,
      baseTotalInterest: 0,
      newMonths: 0,
      newTotalInterest: 0,
      monthsSaved: 0,
      interestSaved: 0,
    };
  }

  const r = R / 1200;
  const basePmt = calcAnnuityPayment(P, r, n);
  const baseTotalInterest = Math.max(0, basePmt * n - P);

  let bal = Math.max(0, P - oneTime);
  let months = 0;
  let totalInterestNew = 0;
  while (bal > 1 && months < n * 2) {
    months++;
    const interest = bal * r;
    const pay = Math.min(bal + interest, basePmt + extra);
    totalInterestNew += interest;
    bal -= pay - interest;
  }

  return {
    baseMonthly: basePmt,
    baseMonths: n,
    baseTotalInterest,
    newMonths: months,
    newTotalInterest: totalInterestNew,
    monthsSaved: Math.max(0, n - months),
    interestSaved: Math.max(0, baseTotalInterest - totalInterestNew),
  };
}

/**
 * Late Penalty Calculator (جریمه دیرکرد وجه التزام)
 */
export function calculateLatePenalty(
  overdueAmount: number,
  daysLate: number,
  loanRate: number,
  penaltySpread = 6
) {
  const amt = Math.max(0, Number.isFinite(overdueAmount) ? overdueAmount : 0);
  const days = Math.max(0, Number.isFinite(daysLate) ? daysLate : 0);
  const rate = Math.max(0, Number.isFinite(loanRate) ? loanRate : 0);
  const spread = Math.max(0, Number.isFinite(penaltySpread) ? penaltySpread : 0);
  const totalRate = rate + spread;
  const penalty = (amt * totalRate * days) / 36500;
  return {
    totalRate,
    penalty,
    totalDue: amt + penalty,
  };
}

/**
 * Rate Converter (مبدل انواع نرخ سود)
 */
export function convertRates(inputValue: number, fromType: 'nominal' | 'ear' | 'monthly') {
  const safeVal = Number.isFinite(inputValue) ? Math.max(0, inputValue) : 0;
  let monthly = 0;
  if (fromType === 'nominal') {
    monthly = safeVal / 12;
  } else if (fromType === 'monthly') {
    monthly = safeVal;
  } else {
    monthly = (Math.pow(1 + safeVal / 100, 1 / 12) - 1) * 100;
  }
  const nominal = monthly * 12;
  const ear = (Math.pow(1 + monthly / 100, 12) - 1) * 100;
  const daily = (Math.pow(1 + monthly / 100, 1 / 30) - 1) * 100;
  return { monthly, nominal, ear, daily };
}

/**
 * Compares two loan/offer results on true APR, total cost, and net cash received.
 */
export function compareLoanOffers(a: LoanResult, b: LoanResult) {
  const costDiff = a.totalCostOfBorrowing - b.totalCostOfBorrowing;
  const aprDiff =
    a.aprValid && b.aprValid ? a.equivalentNominalAPR - b.equivalentNominalAPR : null;
  const cheaperByCost: 'A' | 'B' | 'tie' =
    Math.abs(costDiff) < 1000 ? 'tie' : costDiff < 0 ? 'A' : 'B';
  const cheaperByAPR: 'A' | 'B' | 'tie' | 'unknown' =
    aprDiff === null ? 'unknown' : Math.abs(aprDiff) < 0.05 ? 'tie' : aprDiff < 0 ? 'A' : 'B';
  return {
    costDiff,
    aprDiff,
    cheaperByCost,
    cheaperByAPR,
  };
}

export interface SavedScenario {
  id: string;
  name: string;
  createdAt: string;
  input: LoanInput;
  summary: {
    amount: number;
    nominalRate: number;
    scoreCost: number;
    equivalentNominalAPR: number;
    effectiveAnnualRate: number;
    regularInstallment: number;
    netCashReceived: number;
    totalCostOfBorrowing: number;
    installmentCount: number;
    method: LoanMethod;
    aprValid?: boolean;
    hasMultipleIRRRoots?: boolean;
  };
}

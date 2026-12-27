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

  depositLockInfo?: {
    depositAmount: number;
    monthsBefore: number;
    monthsAfter: number;
    totalLockMonths: number;
    opportunityRate: number;
    monthlyLostProfit: number;
    lostProfitBefore: number;
    lostProfitAfter: number;
    totalLostProfit: number;
    resalatMode: boolean;
  };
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
    note: 'در فرمول رسمی رسالت، به ازای هر ماه خواب سپرده ۲۰٪ وام ۱۰ ماهه تعلق می‌گیرد (۵ ماه خواب سپرده = وام ۱۰ ماهه هم‌اندازه پولتان). هر دو حالت مسدودی سپرده و خرید امتیاز آماده در دسترس است.',
    variants: [
      {
        id: 'resalat_lock',
        name: 'مسدودی و امتیاز (فرمول واقعی)',
        bank: 'بانک رسالت',
        summary: '۱۰۰ م · ۲٪ · ۱۰ ماهه · ۵ ماه خواب سپرده',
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
  const n = Math.max(1, Math.round(installmentCount));
  const w = Math.max(1, waitMonths);
  const coeffPerMonth = getResalatMonthlyCoefficient(n);
  const score10Month = (Math.max(0, loanAmount) * n) / 10;
  const depositNeededForLoan = coeffPerMonth > 0 ? loanAmount / (coeffPerMonth * w) : 0;
  const waitMonthsForEqualLoan =
    coeffPerMonth > 0 ? Math.ceil((1 / coeffPerMonth) * 10) / 10 : 0;
  const maxLoanFromDeposit = depositAmount * coeffPerMonth * w;
  const depositFor10MoIn5Months = loanAmount; // In Resalat: 10-mo loan = 100% of 5-month deposit
  const max10MonthLoanFromDeposit = depositAmount * 0.2 * w;
  const exactMonthsForDepositToMatchLoan =
    depositAmount > 0 && coeffPerMonth > 0
      ? Math.ceil((loanAmount / (depositAmount * coeffPerMonth)) * 10) / 10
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

export function resolveScoreCost(input: LoanInput): number {
  if (input.scoreCostMode === 'deposit_lock') {
    const d = Math.max(0, input.lockDepositAmount || 0);
    const mBefore = Math.max(0, Math.round(input.lockMonthsBefore || 0));
    const totalLoanMonths =
      (input.graceMode === 'none' ? 0 : Math.max(0, Math.round(input.graceMonths || 0))) +
      Math.max(1, Math.round(input.installmentCount || 1)) *
        Math.max(1, Math.round(input.intervalMonths || 1));
    const mAfter =
      input.lockAfterMode === 'none'
        ? 0
        : input.lockAfterMode === 'full_term'
        ? totalLoanMonths
        : Math.max(0, Math.round(input.lockMonthsAfter || 0));
    const monthlyOpp = (d * Math.max(0, input.lockOpportunityRate || 0)) / 1200;
    return monthlyOpp * (mBefore + mAfter);
  }
  if (input.scoreCostMode === 'percent') {
    return Math.max(0, (input.amount * input.scoreCostPercent) / 100);
  }
  if (input.scoreCostMode === 'units') {
    return Math.max(0, input.scoreUnitCount * input.scoreUnitPrice);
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
 * Exact monthly IRR solver for arbitrary cash flow vector (indexed by month 0..T).
 * Positive value = cash received by borrower; Negative value = cash paid by borrower.
 * Uses robust bracketed bisection with Newton refinement.
 */
export function solveMonthlyIRR(cashFlowsByMonth: number[]): number {
  // Trim trailing zeros
  let lastIdx = cashFlowsByMonth.length - 1;
  while (lastIdx > 0 && Math.abs(cashFlowsByMonth[lastIdx]) < 1e-6) {
    lastIdx--;
  }
  if (lastIdx <= 0) return 0;

  let hasPos = false;
  let hasNeg = false;
  for (let i = 0; i <= lastIdx; i++) {
    if (cashFlowsByMonth[i] > 1e-6) hasPos = true;
    if (cashFlowsByMonth[i] < -1e-6) hasNeg = true;
  }
  if (!hasPos || !hasNeg) return 0;

  const npv = (r: number): number => {
    let total = 0;
    const onePlusR = 1 + r;
    if (onePlusR <= 0) return Infinity;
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

  // Search for sign change between -0.5 and 5.0 monthly rate
  let low = -0.2;
  let high = 0.05;
  let fLow = npv(low);
  let fHigh = npv(high);

  // Expand high bracket up to 500% monthly (astronomical loans)
  while (fLow * fHigh > 0 && high < 5.0) {
    high *= 1.8;
    fHigh = npv(high);
  }
  // If still same sign, try smaller low
  if (fLow * fHigh > 0) {
    low = -0.9;
    fLow = npv(low);
  }
  if (fLow * fHigh > 0) {
    return 0;
  }

  // Bisection to high precision (1e-11)
  for (let iter = 0; iter < 120; iter++) {
    const mid = (low + high) / 2;
    const fMid = npv(mid);
    if (Math.abs(fMid) < 1e-9 || Math.abs(high - low) < 1e-11) {
      return mid;
    }
    if (fLow * fMid <= 0) {
      high = mid;
      fHigh = fMid;
    } else {
      low = mid;
      fLow = fMid;
    }
  }
  return (low + high) / 2;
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
  if (n <= 0) return 0;
  const stepLen = Math.max(1, stepEvery);

  const endingBalance = (a1: number): number => {
    let bal = principal;
    let pmt = a1;
    for (let i = 1; i <= n; i++) {
      const stepIdx = Math.floor((i - 1) / stepLen);
      if (mode === 'pct') {
        pmt = a1 * Math.pow(1 + stepValue / 100, stepIdx);
      } else {
        pmt = Math.max(0, a1 + stepValue * stepIdx);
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
  const P = Math.max(0, input.amount);
  const R = input.method === 'zero_fee' ? 0 : Math.max(0, input.annualRate);
  const n = Math.max(1, Math.min(600, Math.round(input.installmentCount)));
  const k = Math.max(1, Math.min(24, Math.round(input.intervalMonths)));
  const graceMonths = input.graceMode === 'none' ? 0 : Math.max(0, Math.min(60, Math.round(input.graceMonths)));
  const periodicRate = (R / 1200) * k;
  const monthlyRate = R / 1200;

  const scoreCost = resolveScoreCost(input);
  const otherUpfrontFees = Math.max(0, input.upfrontFee) + Math.max(0, input.insuranceUpfront);
  const blockedAmount = Math.max(0, (P * Math.min(99, Math.max(0, input.blockedPercent))) / 100);
  const monthlyFeePerInstallment = Math.max(0, input.monthlyFee);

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
    // remaining months (11 in full year, or remaining - 1 in partial final year) repay principal.
    const totalMonths = n * k;
    const fullYears = Math.floor(n / 12);
    const remInstallments = n % 12;
    const principalMonthsCount =
      fullYears * 11 + (remInstallments > 1 ? remInstallments - 1 : 0);
    const fixedPrincipalSlice =
      principalMonthsCount > 0 ? effectivePrincipal / principalMonthsCount : effectivePrincipal;

    let idx = 1;
    let yearIdx = 1;
    while (idx <= n) {
      const monthsInThisCycle = Math.min(12, n - idx + 1);
      const isCommissionFirst = monthsInThisCycle >= 2 || n === 1;
      const cycleMonthsDuration = monthsInThisCycle * k;
      const annualComm = (remaining * R * cycleMonthsDuration) / 1200;

      if (isCommissionFirst && totalMonths >= 1) {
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
    const a1 = solveGraduatedFirstPayment(
      effectivePrincipal,
      periodicRate,
      n,
      input.stepValue,
      stepEvery,
      stepMode
    );

    for (let i = 1; i <= n; i++) {
      const monthNum = graceMonths + i * k;
      const [jy, jm] = addMonthsToJalali(todayY, todayM, monthNum);
      const stepIdx = Math.floor((i - 1) / stepEvery);
      const scheduledBase =
        stepMode === 'pct'
          ? a1 * Math.pow(1 + input.stepValue / 100, stepIdx)
          : Math.max(0, a1 + input.stepValue * stepIdx);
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

  if (isDepositLock) {
    const dAmt = Math.max(0, input.lockDepositAmount || 0);
    const mBefore = Math.max(0, Math.round(input.lockMonthsBefore || 0));
    const mAfter =
      input.lockAfterMode === 'none'
        ? 0
        : input.lockAfterMode === 'full_term'
        ? totalDurationMonths
        : Math.max(0, Math.round(input.lockMonthsAfter || 0));
    const oppRate = Math.max(0, input.lockOpportunityRate || 0);
    const monthlyLost = (dAmt * oppRate) / 1200;
    const lostBefore = monthlyLost * mBefore;
    const lostAfter = monthlyLost * mAfter;
    depositLockInfo = {
      depositAmount: dAmt,
      monthsBefore: mBefore,
      monthsAfter: mAfter,
      totalLockMonths: mBefore + mAfter,
      opportunityRate: oppRate,
      monthlyLostProfit: monthlyLost,
      lostProfitBefore: lostBefore,
      lostProfitAfter: lostAfter,
      totalLostProfit: lostBefore + lostAfter,
      resalatMode: Boolean(input.lockResalatMode),
    };
    // Lost deposit profit is NOT deducted upfront from loan cash received;
    // it occurs monthly as an opportunity cost across the exact lock window.
    cashUpfrontScoreCost = 0;
  }

  const rawMarketPrice = Math.max(0, input.marketCashPrice || 0);
  const effectiveBaseValue = rawMarketPrice > 0 ? rawMarketPrice : P;
  const marketPriceDiff = rawMarketPrice > 0 ? P - rawMarketPrice : 0;

  const upfrontTotal =
    cashUpfrontScoreCost + otherUpfrontFees + upfrontQarzCommission + discountUpfrontInterest;
  const netCashReceived = effectiveBaseValue - upfrontTotal - blockedAmount - paidAtPurchase;
  const hasNegativeCashFlowError = netCashReceived <= 0;

  // Build exact monthly cash flow array for ALL costs (with score/fees/blocked deposit or deposit-lock opportunity cost)
  let cfAll: number[];
  const cfDisbursementAtZero = effectiveBaseValue - upfrontTotal - blockedAmount;
  if (isDepositLock && depositLockInfo) {
    const { monthsBefore: mb, monthsAfter: ma, monthlyLostProfit: mlp } = depositLockInfo;
    const timelineLen = mb + Math.max(totalDurationMonths, ma);
    cfAll = new Array<number>(timelineLen + 1).fill(0);
    // Lost bank profit during waiting months before loan disbursement
    for (let m = 1; m <= mb; m++) {
      cfAll[m] -= mlp;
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
    // Lost bank profit while deposit stays locked after loan disbursement
    for (let m = 1; m <= ma; m++) {
      cfAll[mb + m] -= mlp;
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

  const monthlyIRR = hasNegativeCashFlowError ? 0 : solveMonthlyIRR(cfAll);
  const bankOnlyMonthlyIRR = solveMonthlyIRR(cfBankOnly);

  const equivalentNominalAPR = monthlyIRR * 12 * 100;
  const effectiveAnnualRate = (Math.pow(1 + monthlyIRR, 12) - 1) * 100;
  const bankOnlyAPR = bankOnlyMonthlyIRR * 12 * 100;

  const totalPaidInstallments = schedule.reduce((acc, r) => acc + r.payment, 0);
  // True total economic outflow (including upfront score cost or lost deposit interest)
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
    scoreRatePremium: equivalentNominalAPR - bankOnlyAPR,
    monthlyIRR: monthlyIRR * 100,

    totalDurationMonths,
    hasNegativeCashFlowError,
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
  const zeroRes = calculateLoan({
    ...baseInput,
    scoreCostMode: 'amount',
    scoreCostAmount: 0,
  });
  if (zeroRes.equivalentNominalAPR >= targetAPR) {
    return { maxAmount: 0, maxPercent: 0 };
  }

  let low = 0;
  let high = baseInput.amount * 0.75;
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    const res = calculateLoan({
      ...baseInput,
      scoreCostMode: 'amount',
      scoreCostAmount: mid,
    });
    if (res.hasNegativeCashFlowError || res.equivalentNominalAPR > targetAPR) {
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
} {
  const netCash = netReceived - upfrontExtraPaid;
  const totalPaid = paymentPerInstallment * count;
  if (netCash <= 0 || paymentPerInstallment <= 0 || count <= 0 || totalPaid < netCash) {
    return {
      apr: 0,
      ear: 0,
      simpleRate: 0,
      monthlyRate: 0,
      totalPaid,
      totalInterest: totalPaid - netCash,
      valid: false,
    };
  }
  const totalMonths = count * intervalMonths;
  const cf = new Array<number>(totalMonths + 1).fill(0);
  cf[0] = netCash;
  for (let i = 1; i <= count; i++) {
    cf[i * intervalMonths] -= paymentPerInstallment;
  }
  const mIRR = solveMonthlyIRR(cf);
  const apr = mIRR * 12 * 100;
  const ear = (Math.pow(1 + mIRR, 12) - 1) * 100;
  const totalInterest = totalPaid - netCash;
  const simpleRate = (totalInterest * 2400) / (netCash * (count * intervalMonths + intervalMonths));
  return {
    apr,
    ear,
    simpleRate,
    monthlyRate: mIRR * 100,
    totalPaid,
    totalInterest,
    valid: true,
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
  if (payment <= 0 || count <= 0) return 0;
  if (method === 'simple') {
    const factor = 1 + (annualRate * (count * intervalMonths + intervalMonths)) / 2400;
    return (payment * count) / factor;
  }
  const r = (annualRate / 1200) * intervalMonths;
  if (Math.abs(r) < 1e-12) return payment * count;
  return (payment * (1 - Math.pow(1 + r, -count))) / r;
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
  const r = (annualRate / 1200) * intervalMonths;
  const minPayment = principal * r;
  if (payment <= minPayment && r > 0) {
    return { count: 0, feasible: false, minPayment };
  }
  if (Math.abs(r) < 1e-12) {
    return { count: Math.ceil(principal / payment), feasible: true, minPayment: 0 };
  }
  const n = -Math.log(1 - (principal * r) / payment) / Math.log(1 + r);
  return { count: Math.ceil(n), feasible: true, minPayment };
}

export interface CustomCashFlowItem {
  id: string;
  month: number;
  amount: number; // positive = پرداخت به شما, negative = پرداخت شما (در رابط کاربری با نوع کنترل می‌شود)
  type: 'in' | 'out';
  note: string;
}

export function solveCustomCashFlowIRR(items: CustomCashFlowItem[]) {
  if (items.length === 0) return { apr: 0, ear: 0, monthlyIRR: 0, netTotal: 0, valid: false };
  const maxMonth = Math.max(0, ...items.map((x) => Math.max(0, Math.round(x.month))));
  const cf = new Array<number>(maxMonth + 1).fill(0);
  let totalIn = 0;
  let totalOut = 0;
  for (const item of items) {
    const m = Math.max(0, Math.round(item.month));
    const val = Math.abs(item.amount);
    if (item.type === 'in') {
      cf[m] += val;
      totalIn += val;
    } else {
      cf[m] -= val;
      totalOut += val;
    }
  }
  if (totalIn === 0 || totalOut === 0) {
    return { apr: 0, ear: 0, monthlyIRR: 0, netTotal: totalIn - totalOut, valid: false };
  }
  const mIRR = solveMonthlyIRR(cf);
  return {
    apr: mIRR * 12 * 100,
    ear: (Math.pow(1 + mIRR, 12) - 1) * 100,
    monthlyIRR: mIRR * 100,
    netTotal: totalIn - totalOut,
    totalIn,
    totalOut,
    valid: true,
  };
}

/**
 * Deposit / Average Balance Loan Calculator (خواب سپرده + هزینه فرصت)
 */
export interface DepositLoanInput {
  depositAmount: number;       // مبلغ سپرده‌ای که می‌خوابانید
  waitMonths: number;          // مدت خواب سپرده (ماه)
  loanMultiplierPercent: number; // ضریب تسهیلات (مثلا 100 یعنی برابر سپرده، 200 یعنی دو برابر)
  loanRate: number;            // کارمزد/سود وام (مثلا 4%)
  loanMonths: number;          // مدت بازپرداخت وام (ماه)
  loanMethod: 'qarz_11_1' | 'qarz_spread' | 'annuity';
  keepDepositBlocked: boolean; // آیا سپرده تا پایان اقساط مسدود می‌ماند؟
  opportunityRate: number;     // نرخ سود سپرده‌ای که از دست می‌دهید (مثلا 23%)
  upfrontFee: number;          // هزینه‌های اداری وام
}

export function calculateDepositLoan(input: DepositLoanInput) {
  const loanAmount = (input.depositAmount * input.loanMultiplierPercent) / 100;
  const loanRes = calculateLoan({
    ...DEFAULT_LOAN_INPUT,
    amount: loanAmount,
    annualRate: input.loanRate,
    installmentCount: input.loanMonths,
    method: input.loanMethod,
    upfrontFee: input.upfrontFee,
  });

  // Opportunity cost during waiting period (monthly simple/compound bank deposit)
  const monthlyOpp = input.opportunityRate / 1200;
  const lostInterestWait = input.depositAmount * (Math.pow(1 + monthlyOpp, input.waitMonths) - 1);
  const lostInterestBlocked = input.keepDepositBlocked
    ? input.depositAmount * monthlyOpp * input.loanMonths
    : 0;
  const totalLostOpportunity = lostInterestWait + lostInterestBlocked;

  // Cash flow perspective (borrower receives loan at t = waitMonths, pays opportunity cost monthly)
  const totalMonths = input.waitMonths + input.loanMonths;
  const cf = new Array<number>(totalMonths + 1).fill(0);

  // During wait period: borrower locks deposit at t=0, gets it back at waitMonths (or waitMonths + loanMonths)
  cf[0] -= input.depositAmount;
  if (!input.keepDepositBlocked) {
    cf[input.waitMonths] += input.depositAmount;
  } else {
    cf[totalMonths] += input.depositAmount;
  }

  // Loan received at t = waitMonths (net of upfront fee)
  cf[input.waitMonths] += loanAmount - input.upfrontFee;
  for (const row of loanRes.schedule) {
    const t = input.waitMonths + row.monthNumber;
    if (t >= 0 && t <= totalMonths) {
      cf[t] -= row.payment;
    }
  }

  // Also calculate pure opportunity-cost-adjusted APR treating lost deposit profit as upfront "score cost"
  const adjustedScoreRes = calculateLoan({
    ...DEFAULT_LOAN_INPUT,
    amount: loanAmount,
    annualRate: input.loanRate,
    installmentCount: input.loanMonths,
    method: input.loanMethod,
    scoreCostMode: 'amount',
    scoreCostAmount: totalLostOpportunity,
    upfrontFee: input.upfrontFee,
  });

  // Simple bank deposit comparison if you just kept money in bank at opportunityRate
  const bankDepositEndBalance = input.depositAmount * Math.pow(1 + monthlyOpp, totalMonths);
  const fairScorePriceBreakEven = Math.round(totalLostOpportunity);
  const fairScorePercentBreakEven =
    loanAmount > 0 ? (fairScorePriceBreakEven / loanAmount) * 100 : 0;

  return {
    loanAmount,
    monthlyInstallment: loanRes.regularInstallment,
    bankInterestPaid: loanRes.totalInterestBank,
    lostInterestWait,
    lostInterestBlocked,
    totalLostOpportunity,
    totalEffectiveCost: loanRes.totalCostOfBorrowing + totalLostOpportunity,
    effectiveAPRWithOpportunity: adjustedScoreRes.equivalentNominalAPR,
    effectiveEARWithOpportunity: adjustedScoreRes.effectiveAnnualRate,
    bankOnlyAPR: loanRes.bankOnlyAPR,
    bankDepositEndBalance,
    fairScorePriceBreakEven,
    fairScorePercentBreakEven,
    isBetterThanWait: adjustedScoreRes.equivalentNominalAPR < input.opportunityRate,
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
      interestSaved: loanResult.totalInterestBank,
      totalIfSettledNow: loanResult.effectivePrincipalAfterGrace + loanResult.scoreCost + loanResult.otherUpfrontFees,
    };
  }
  const targetRow = rows[clamped - 1];
  const paidSoFar = targetRow.cumulativePaid;
  const remainingPrincipal = targetRow.remainingBalance;
  const remainingRows = rows.slice(clamped);
  const remainingScheduledPayments = remainingRows.reduce((s, r) => s + r.payment, 0);
  const interestSaved = Math.max(0, remainingScheduledPayments - remainingPrincipal);

  return {
    paidSoFar,
    remainingPrincipal,
    remainingScheduledPayments,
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
  const r = annualRate / 1200;
  const basePmt = calcAnnuityPayment(principal, r, installmentCount);
  const baseTotalInterest = basePmt * installmentCount - principal;

  let bal = Math.max(0, principal - oneTimeExtra);
  let months = 0;
  let totalInterestNew = 0;
  while (bal > 1 && months < installmentCount * 2) {
    months++;
    const interest = bal * r;
    const pay = Math.min(bal + interest, basePmt + extraMonthly);
    totalInterestNew += interest;
    bal -= pay - interest;
  }

  return {
    baseMonthly: basePmt,
    baseMonths: installmentCount,
    baseTotalInterest,
    newMonths: months,
    newTotalInterest: totalInterestNew,
    monthsSaved: Math.max(0, installmentCount - months),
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
  const totalRate = loanRate + penaltySpread;
  const penalty = (overdueAmount * totalRate * daysLate) / 36500;
  return {
    totalRate,
    penalty,
    totalDue: overdueAmount + penalty,
  };
}

/**
 * Rate Converter (مبدل انواع نرخ سود)
 */
export function convertRates(inputValue: number, fromType: 'nominal' | 'ear' | 'monthly') {
  let monthly = 0;
  if (fromType === 'nominal') {
    monthly = inputValue / 12;
  } else if (fromType === 'monthly') {
    monthly = inputValue;
  } else {
    monthly = (Math.pow(1 + inputValue / 100, 1 / 12) - 1) * 100;
  }
  const nominal = monthly * 12;
  const ear = (Math.pow(1 + monthly / 100, 12) - 1) * 100;
  const daily = (Math.pow(1 + monthly / 100, 1 / 30) - 1) * 100;
  return { monthly, nominal, ear, daily };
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
  };
}

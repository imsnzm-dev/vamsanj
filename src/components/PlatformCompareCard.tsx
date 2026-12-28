import React, { useMemo, useState } from 'react';
import {
  CurrencyUnit,
  DigitMode,
  formatDigits,
  formatMoney,
  formatPercent,
  parseNumericInput,
} from '../utils/formatters';
import {
  calculateLoan,
  compareLoanOffers,
  DEFAULT_LOAN_INPUT,
  PRESET_PLATFORMS,
} from '../utils/loanMath';
import { MoneyInput } from './MoneyInput';

interface PlatformCompareCardProps {
  unit: CurrencyUnit;
  digits: DigitMode;
  initialMarketPrice?: number;
}

interface SideState {
  presetId: string;
  label: string;
  productPrice: number;
  annualRate: number;
  installmentCount: number;
  upfrontFee: number;
  firstAtPurchase: boolean;
}

const FINTECH_OPTIONS = PRESET_PLATFORMS.filter((p) => p.category === 'fintech').flatMap((p) =>
  p.variants.map((v) => ({
    id: v.id,
    displayName: `${p.name} — ${v.name}`,
    shortName: p.name,
    variant: v,
  }))
);

function createSideFromOption(optionId: string, fallbackPrice: number): SideState {
  const found = FINTECH_OPTIONS.find((o) => o.id === optionId) ?? FINTECH_OPTIONS[0];
  const cfg = found.variant.config;
  return {
    presetId: found.id,
    label: found.shortName,
    productPrice: fallbackPrice > 0 ? fallbackPrice : cfg.amount ?? 20_000_000,
    annualRate: cfg.annualRate ?? 0,
    installmentCount: cfg.installmentCount ?? 4,
    upfrontFee: cfg.upfrontFee ?? 0,
    firstAtPurchase: Boolean(cfg.firstInstallmentAtPurchase),
  };
}

export const PlatformCompareCard: React.FC<PlatformCompareCardProps> = ({
  unit,
  digits,
  initialMarketPrice = 0,
}) => {
  const [marketCashPrice, setMarketCashPrice] = useState<number>(
    initialMarketPrice > 0 ? initialMarketPrice : 20_000_000
  );
  const [sideA, setSideA] = useState<SideState>(() => ({
    ...createSideFromOption('snapppay_4', initialMarketPrice > 0 ? initialMarketPrice : 21_500_000),
    productPrice: initialMarketPrice > 0 ? Math.round(initialMarketPrice * 1.075) : 21_500_000,
  }));
  const [sideB, setSideB] = useState<SideState>(() => ({
    ...createSideFromOption('digipay_loan', initialMarketPrice > 0 ? initialMarketPrice : 20_000_000),
    productPrice: initialMarketPrice > 0 ? initialMarketPrice : 20_000_000,
    upfrontFee: initialMarketPrice > 0 ? Math.round(initialMarketPrice * 0.06) : 1_200_000,
  }));

  const evalSide = (s: SideState) => {
    const isZero = s.annualRate === 0;
    return calculateLoan({
      ...DEFAULT_LOAN_INPUT,
      amount: s.productPrice,
      marketCashPrice,
      annualRate: s.annualRate,
      installmentCount: s.installmentCount,
      method: isZero ? 'zero_fee' : 'annuity',
      firstInstallmentAtPurchase: s.firstAtPurchase,
      upfrontFee: s.upfrontFee,
      scoreCostMode: 'amount',
      scoreCostAmount: 0,
    });
  };

  const resA = useMemo(() => evalSide(sideA), [sideA, marketCashPrice]);
  const resB = useMemo(() => evalSide(sideB), [sideB, marketCashPrice]);

  const comparison = useMemo(() => compareLoanOffers(resA, resB), [resA, resB]);
  const diffTotal = resA.totalPaidAll - resB.totalPaidAll;
  const cheaperSide = Math.abs(diffTotal) < 1000 ? 'tie' : diffTotal < 0 ? 'A' : 'B';
  const aprDiff = comparison.aprDiff ?? 0;
  const lowerAprSide = comparison.cheaperByAPR;

  const renderSideEditor = (
    title: string,
    side: SideState,
    res: ReturnType<typeof evalSide>,
    isCheaper: boolean,
    onChange: (next: SideState) => void
  ) => (
    <div
      className={`rounded-xl border p-4 sm:p-5 space-y-4 bg-white dark:bg-slate-900 ${
        isCheaper
          ? 'border-emerald-500/80 dark:border-emerald-500/60'
          : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h4>
        {isCheaper && (
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            جمع پرداختی کمتر
          </span>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
          پلتفرم و مدل طرح
        </label>
        <select
          value={side.presetId}
          onChange={(e) => {
            const next = createSideFromOption(e.target.value, side.productPrice);
            onChange({
              ...next,
              productPrice: side.productPrice,
            });
          }}
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
        >
          {FINTECH_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.displayName}
            </option>
          ))}
        </select>
      </div>

      <MoneyInput
        label="قیمت کالا در این پلتفرم"
        value={side.productPrice}
        onChange={(v) => onChange({ ...side, productPrice: v })}
        unit={unit}
        digits={digits}
        showWords={false}
        hint={
          marketCashPrice > 0 && side.productPrice !== marketCashPrice
            ? side.productPrice > marketCashPrice
              ? `+${formatMoney(side.productPrice - marketCashPrice, unit, digits)} گران‌تر از بازار`
              : `${formatMoney(marketCashPrice - side.productPrice, unit, digits)} ارزان‌تر از بازار`
            : undefined
        }
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
            سود اسمی سالانه (٪)
          </label>
          <input
            type="text"
            inputMode="decimal"
            dir="ltr"
            value={formatDigits(side.annualRate, digits)}
            onChange={(e) =>
              onChange({
                ...side,
                annualRate: Math.min(200, parseNumericInput(e.target.value, true)),
              })
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
            تعداد اقساط
          </label>
          <input
            type="text"
            inputMode="numeric"
            dir="ltr"
            value={formatDigits(side.installmentCount, digits)}
            onChange={(e) =>
              onChange({
                ...side,
                installmentCount: Math.max(1, Math.min(120, parseNumericInput(e.target.value))),
              })
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
          />
        </div>
      </div>

      <MoneyInput
        label="کارمزد / اشتراک / زیرساخت اولیه"
        value={side.upfrontFee}
        onChange={(v) => onChange({ ...side, upfrontFee: v })}
        unit={unit}
        digits={digits}
        showWords={false}
      />

      <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
        <span className="text-xs text-slate-600 dark:text-slate-300">
          قسط اول در لحظه خرید (مدل ۴ قسطه)
        </span>
        <input
          type="checkbox"
          checked={side.firstAtPurchase}
          onChange={(e) => onChange({ ...side, firstAtPurchase: e.target.checked })}
          className="h-4 w-4 accent-teal-700 rounded shrink-0"
        />
      </label>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs tabular-nums">
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400">مبلغ هر قسط</span>
          <strong className="text-slate-900 dark:text-slate-100">
            {formatMoney(res.regularInstallment, unit, digits, true)}
          </strong>
        </div>
        {res.paidAtPurchase > 0 && (
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">پرداخت زمان خرید</span>
            <strong className="text-blue-700 dark:text-blue-400">
              {formatMoney(res.paidAtPurchase + res.otherUpfrontFees, unit, digits, true)}
            </strong>
          </div>
        )}
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400">جمع کل پرداختی</span>
          <strong className="text-slate-900 dark:text-slate-100">
            {formatMoney(res.totalPaidAll, unit, digits, true)}
          </strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400">
            {marketCashPrice > 0 ? 'هزینه اضافه نسبت به نقد بازار' : 'کل هزینه اضافه'}
          </span>
          <strong
            className={
              res.totalCostOfBorrowing <= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }
          >
            {res.totalCostOfBorrowing < 0
              ? `${formatMoney(Math.abs(res.totalCostOfBorrowing), unit, digits, true)} کمتر`
              : formatMoney(res.totalCostOfBorrowing, unit, digits, true)}
          </strong>
        </div>
        <div className="flex justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            نرخ واقعی سالانه (APR)
          </span>
          <strong className="text-sm font-extrabold text-amber-700 dark:text-amber-400">
            {res.aprValid ? formatPercent(res.equivalentNominalAPR, digits, 2) : 'نامشخص'}
          </strong>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Shared Market Cash Price */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
        <MoneyInput
          label="قیمت نقدی همین کالا در بازار یا سایت دیگر (مبنای مقایسه)"
          value={marketCashPrice}
          onChange={setMarketCashPrice}
          unit={unit}
          digits={digits}
          showWords={false}
          hint="در صورت صفر بودن، هر پلتفرم با قیمت خودش سنجیده می‌شود"
          quickValues={[
            { label: '۱۰ م', value: 10_000_000 },
            { label: '۲۰ م', value: 20_000_000 },
            { label: '۵۰ م', value: 50_000_000 },
            { label: '۱۰۰ م', value: 100_000_000 },
          ]}
        />
      </div>

      {/* Side-by-side 2 platforms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderSideEditor('پلتفرم اول', sideA, resA, cheaperSide === 'A', setSideA)}
        {renderSideEditor('پلتفرم دوم', sideB, resB, cheaperSide === 'B', setSideB)}
      </div>

      {/* Concise Factual Verdict */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed tabular-nums">
        {cheaperSide === 'tie' ? (
          <span>جمع کل پرداختی هر دو پلتفرم تقریباً برابر است.</span>
        ) : (
          <span>
            در مجموع پرداختی،{' '}
            <strong className="text-emerald-700 dark:text-emerald-400">
              {cheaperSide === 'A' ? `پلتفرم اول (${sideA.label})` : `پلتفرم دوم (${sideB.label})`}
            </strong>{' '}
            حدود{' '}
            <strong>{formatMoney(Math.abs(diffTotal), unit, digits, true)}</strong>{' '}
            کمتر تمام می‌شود
            {lowerAprSide !== 'tie' && lowerAprSide !== 'unknown' && (
              <>
                {' '}و از نظر نرخ واقعی سالانه (APR)،{' '}
                <strong>
                  {lowerAprSide === 'A' ? `پلتفرم اول (${sideA.label})` : `پلتفرم دوم (${sideB.label})`}
                </strong>{' '}
                حدود <strong>{formatPercent(Math.abs(aprDiff), digits, 1)}</strong> به‌صرفه‌تر است.
              </>
            )}
            {(lowerAprSide === 'tie' || lowerAprSide === 'unknown') && '.'}
          </span>
        )}
      </div>
    </div>
  );
};

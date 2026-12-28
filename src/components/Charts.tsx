import React, { useState } from 'react';
import {
  CurrencyUnit,
  DigitMode,
  formatCompactMoney,
  formatMoney,
  formatPercent,
  formatDigits,
} from '../utils/formatters';
import { LoanResult } from '../utils/loanMath';

interface BreakdownProps {
  result: LoanResult;
  unit: CurrencyUnit;
  digits: DigitMode;
}

export const PaymentBreakdownBar: React.FC<BreakdownProps> = ({ result, unit, digits }) => {
  const markupAmount = Math.max(0, result.marketPriceDiff);
  const scoreCostPositive = Math.max(0, result.scoreCost);
  const marketSaving = result.marketPriceDiff < 0 ? Math.abs(result.marketPriceDiff) : 0;

  const rawItems = [
    {
      label: result.marketPriceDiff !== 0 ? 'ارزش نقدی کالا (خالص)' : 'مبلغ خالص دریافتی',
      amount: Math.max(0, result.netCashReceived),
      barClass: 'bg-emerald-600 dark:bg-emerald-500',
      swatchClass: 'bg-emerald-600 dark:bg-emerald-500',
    },
    {
      label: 'قسط اول (زمان خرید)',
      amount: Math.max(0, result.paidAtPurchase),
      barClass: 'bg-blue-600 dark:bg-blue-500',
      swatchClass: 'bg-blue-600 dark:bg-blue-500',
    },
    {
      label: 'سود و کارمزد بانک / پلتفرم',
      amount: Math.max(0, result.totalInterestBank),
      barClass: 'bg-violet-600 dark:bg-violet-500',
      swatchClass: 'bg-violet-600 dark:bg-violet-500',
    },
    {
      label: 'اختلاف قیمت با بازار نقد',
      amount: markupAmount,
      barClass: 'bg-orange-500 dark:bg-orange-400',
      swatchClass: 'bg-orange-500 dark:bg-orange-400',
    },
    {
      label: result.depositLockInfo ? 'هزینه فرصت مسدودی سپرده' : 'هزینه خرید امتیاز / اوراق',
      amount: scoreCostPositive,
      barClass: 'bg-amber-400 dark:bg-amber-300',
      swatchClass: 'bg-amber-400 dark:bg-amber-300',
    },
    {
      label: 'سایر کارمزدها و بیمه',
      amount: Math.max(0, result.otherUpfrontFees + result.totalMonthlyFees),
      barClass: 'bg-rose-600 dark:bg-rose-500',
      swatchClass: 'bg-rose-600 dark:bg-rose-500',
    },
  ].filter((item) => item.amount > 0);

  const segmentSum = Math.max(
    1,
    rawItems.reduce((sum, item) => sum + item.amount, 0)
  );
  const items = rawItems.map((item) => ({
    ...item,
    pct: Math.max(0, (item.amount / segmentSum) * 100),
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          ترکیب کل پرداختی‌ها
        </h3>
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {formatMoney(result.totalPaidAll, unit, digits, true)}
        </span>
      </div>

      <div className="flex h-5 w-full gap-0.5 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
        {items.map((item) => (
          <div
            key={item.label}
            style={{ width: `${item.pct}%` }}
            title={`${item.label}: ${formatMoney(item.amount, unit, digits, true)} (${formatPercent(item.pct, digits, 1)})`}
            className={`${item.barClass} first:rounded-r-md last:rounded-l-md transition-all duration-300 min-w-[3px]`}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
        {items.map((item) => (
          <div key={item.label} className="flex items-center justify-between text-xs gap-2">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 min-w-0">
              <span className={`h-3 w-3 rounded-[4px] shrink-0 ${item.swatchClass}`} />
              <span className="truncate">{item.label}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0 tabular-nums">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {formatMoney(item.amount, unit, digits)}
              </span>
              <span className="text-slate-500 dark:text-slate-400 w-11 text-left">
                {formatPercent(item.pct, digits, 1)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {marketSaving > 0 && (
        <p className="text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
          قیمت این طرح{' '}
          <strong>{formatMoney(marketSaving, unit, digits, true)}</strong> از قیمت نقدی بازار پایین‌تر است؛ بنابراین سهم اجزا بر اساس مجموع اقلام مثبت نمایش داده شده است.
        </p>
      )}
    </div>
  );
};

interface RateComparisonProps {
  nominalRate: number;
  bankOnlyAPR: number;
  equivalentAPR: number;
  effectiveAnnualRate: number;
  benchmarkRate: number;
  aprValid?: boolean;
  digits: DigitMode;
}

export const RateComparisonChart: React.FC<RateComparisonProps> = ({
  nominalRate,
  bankOnlyAPR,
  equivalentAPR,
  effectiveAnnualRate,
  benchmarkRate,
  aprValid = true,
  digits,
}) => {
  const maxVal = Math.max(
    10,
    nominalRate,
    bankOnlyAPR,
    aprValid ? equivalentAPR : 0,
    aprValid ? effectiveAnnualRate : 0,
    benchmarkRate
  ) * 1.12;

  const rows = [
    {
      label: 'نرخ اسمی روی قرارداد',
      value: nominalRate,
      valid: true,
      color: 'bg-slate-400 dark:bg-slate-500',
      text: 'text-slate-700 dark:text-slate-300',
    },
    ...(Math.abs(bankOnlyAPR - nominalRate) > 0.2
      ? [
          {
            label: 'نرخ واقعی فقط بانک (بدون امتیاز)',
            value: bankOnlyAPR,
            valid: true,
            color: 'bg-sky-600 dark:bg-sky-500',
            text: 'text-sky-700 dark:text-sky-300',
          },
        ]
      : []),
    {
      label: 'نرخ معادل واقعی با امتیاز (APR)',
      value: equivalentAPR,
      valid: aprValid,
      color: equivalentAPR > benchmarkRate ? 'bg-amber-600 dark:bg-amber-500' : 'bg-teal-600 dark:bg-teal-500',
      text: !aprValid
        ? 'text-slate-500 dark:text-slate-400'
        : equivalentAPR > benchmarkRate
        ? 'text-amber-700 dark:text-amber-300'
        : 'text-teal-700 dark:text-teal-300',
    },
    {
      label: 'نرخ مؤثر سالانه مرکب (EAR)',
      value: effectiveAnnualRate,
      valid: aprValid,
      color: effectiveAnnualRate > benchmarkRate + 3 ? 'bg-rose-600 dark:bg-rose-500' : 'bg-teal-800 dark:bg-teal-400',
      text: !aprValid
        ? 'text-slate-500 dark:text-slate-400'
        : effectiveAnnualRate > benchmarkRate + 3
        ? 'text-rose-700 dark:text-rose-300'
        : 'text-teal-800 dark:text-teal-300',
    },
    {
      label: 'نرخ معیار (سود سپرده / تورم)',
      value: benchmarkRate,
      valid: true,
      color: 'bg-slate-300 dark:bg-slate-700',
      text: 'text-slate-500 dark:text-slate-400',
    },
  ];

  return (
    <div className="space-y-3.5">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          مقایسه درصد سود اسمی و واقعی
        </h3>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          درصد سالانه
        </span>
      </div>

      <div className="space-y-3">
        {rows.map((r) => {
          const widthPct = r.valid
            ? Math.min(100, Math.max(1.5, (Math.max(0, r.value) / maxVal) * 100))
            : 0;
          return (
            <div key={r.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="text-slate-600 dark:text-slate-300">{r.label}</span>
                <span className={`font-bold tabular-nums ${r.text}`}>
                  {r.valid ? formatPercent(r.value, digits, 2) : 'نامشخص'}
                </span>
              </div>
              <div className="h-2.5 w-full rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                {r.valid && (
                  <div
                    className={`h-full rounded transition-all duration-300 ${r.color}`}
                    style={{ width: `${widthPct}%` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface BalanceCurveProps {
  result: LoanResult;
  unit: CurrencyUnit;
  digits: DigitMode;
}

export const BalanceCurveChart: React.FC<BalanceCurveProps> = ({ result, unit, digits }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const rows = result.schedule;
  if (rows.length < 2) return null;

  // Sample up to 60 points for smooth SVG rendering
  const step = Math.max(1, Math.ceil(rows.length / 60));
  const sampled = rows.filter((_, idx) => idx === 0 || idx === rows.length - 1 || idx % step === 0);

  const width = 620;
  const height = 210;
  const padL = 56;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxY = Math.max(
    1,
    result.effectivePrincipalAfterGrace,
    ...sampled.map((r) => Math.max(r.remainingBalance, r.cumulativePaid))
  );
  const maxX = Math.max(1, sampled.length - 1);

  const toX = (i: number) => padL + (i / maxX) * plotW;
  const toY = (v: number) => padT + plotH - (v / maxY) * plotH;

  const balancePath = sampled
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(r.remainingBalance).toFixed(1)}`)
    .join(' ');
  const paidPath = sampled
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(r.cumulativePaid).toFixed(1)}`)
    .join(' ');

  const balanceArea = `${balancePath} L ${toX(sampled.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${toX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const activePoint = hoverIdx !== null ? sampled[hoverIdx] : null;

  return (
    <div className="space-y-3" dir="ltr">
      <div className="flex flex-wrap items-center justify-between gap-2" dir="rtl">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          روند مانده بدهی و مجموع پرداختی
        </h3>
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-sm bg-teal-600 dark:bg-teal-400" />
            مانده بدهی
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-sm bg-amber-500 dark:bg-amber-400" />
            مجموع پرداختی
          </span>
        </div>
      </div>

      <div className="relative w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block select-none">
          {yTicks.map((t) => {
            const y = padT + plotH - t * plotH;
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px]"
                >
                  {formatCompactMoney(maxY * t, unit, digits)}
                </text>
              </g>
            );
          })}

          <path d={balanceArea} className="fill-teal-500/10 dark:fill-teal-400/10" />
          <path
            d={balancePath}
            fill="none"
            className="stroke-teal-600 dark:stroke-teal-400"
            strokeWidth="2.2"
          />
          <path
            d={paidPath}
            fill="none"
            className="stroke-amber-500 dark:stroke-amber-400"
            strokeWidth="2"
            strokeDasharray="5 3"
          />

          {activePoint && hoverIdx !== null && (
            <g>
              <line
                x1={toX(hoverIdx)}
                y1={padT}
                x2={toX(hoverIdx)}
                y2={padT + plotH}
                className="stroke-slate-400/70"
                strokeDasharray="3 3"
              />
              <circle
                cx={toX(hoverIdx)}
                cy={toY(activePoint.remainingBalance)}
                r="4"
                className="fill-teal-600 stroke-white dark:stroke-slate-900"
                strokeWidth="1.5"
              />
              <circle
                cx={toX(hoverIdx)}
                cy={toY(activePoint.cumulativePaid)}
                r="4"
                className="fill-amber-500 stroke-white dark:stroke-slate-900"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* Hover bands */}
          {sampled.map((_, i) => {
            const bandW = plotW / sampled.length;
            return (
              <rect
                key={i}
                x={toX(i) - bandW / 2}
                y={padT}
                width={Math.max(4, bandW)}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            );
          })}

          <text x={padL} y={height - 8} textAnchor="start" className="fill-slate-400 text-[10px]">
            {formatDigits(`ماه ${sampled[0].monthNumber}`, digits)}
          </text>
          <text
            x={padL + plotW / 2}
            y={height - 8}
            textAnchor="middle"
            className="fill-slate-400 text-[10px]"
          >
            {formatDigits(`ماه ${sampled[Math.floor(sampled.length / 2)].monthNumber}`, digits)}
          </text>
          <text
            x={width - padR}
            y={height - 8}
            textAnchor="end"
            className="fill-slate-400 text-[10px]"
          >
            {formatDigits(`ماه ${sampled[sampled.length - 1].monthNumber}`, digits)}
          </text>
        </svg>

        <div
          dir="rtl"
          className="mt-2 min-h-[22px] text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-4 gap-y-1"
        >
          {activePoint ? (
            <>
              <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                ماه {formatDigits(activePoint.monthNumber, digits)}:
              </span>
              <span className="tabular-nums">
                مانده بدهی: <strong>{formatMoney(activePoint.remainingBalance, unit, digits, true)}</strong>
              </span>
              <span className="tabular-nums">
                پرداختی تاکنون: <strong>{formatMoney(activePoint.cumulativePaid, unit, digits, true)}</strong>
              </span>
            </>
          ) : (
            <span className="text-slate-400 dark:text-slate-500">
              برای مشاهده جزئیات هر ماه، نشانگر را روی نمودار حرکت دهید.
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

interface SensitivityPoint {
  scorePercent: number;
  scoreAmount: number;
  apr: number;
  ear: number;
}

interface SensitivityChartProps {
  points: SensitivityPoint[];
  currentScorePercent: number;
  benchmarkRate: number;
  digits: DigitMode;
}

export const ScoreSensitivityChart: React.FC<SensitivityChartProps> = ({
  points,
  currentScorePercent,
  benchmarkRate,
  digits,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (points.length < 2) return null;

  const width = 660;
  const height = 240;
  const padL = 48;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxY = Math.max(40, benchmarkRate * 1.2, ...points.map((p) => p.ear)) * 1.08;
  const maxX = Math.max(1, points[points.length - 1].scorePercent);

  const toX = (pct: number) => padL + (pct / maxX) * plotW;
  const toY = (val: number) => padT + plotH - (val / maxY) * plotH;

  const aprPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.scorePercent).toFixed(1)} ${toY(p.apr).toFixed(1)}`)
    .join(' ');
  const earPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.scorePercent).toFixed(1)} ${toY(p.ear).toFixed(1)}`)
    .join(' ');

  const clampedCurrent = Math.min(maxX, Math.max(0, currentScorePercent));
  const yTicks = 5;
  const active = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div className="space-y-3" dir="ltr">
      <div className="flex flex-wrap items-center justify-between gap-2" dir="rtl">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          نمودار جهش نرخ سود واقعی با افزایش هزینه خرید امتیاز
        </h3>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-sm bg-teal-600" />
            APR (معادل بانک مرکزی)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-sm bg-rose-500" />
            EAR (نرخ مؤثر سالانه)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-500" />
            معیار ({formatPercent(benchmarkRate, digits, 1)})
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block select-none">
        {Array.from({ length: yTicks + 1 }).map((_, idx) => {
          const val = (maxY / yTicks) * idx;
          const y = toY(val);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px]"
              >
                {formatPercent(val, digits, 0)}
              </text>
            </g>
          );
        })}

        {/* Benchmark line */}
        <line
          x1={padL}
          y1={toY(benchmarkRate)}
          x2={width - padR}
          y2={toY(benchmarkRate)}
          className="stroke-amber-500"
          strokeWidth="1.5"
          strokeDasharray="6 4"
        />

        {/* Current selection vertical marker */}
        <line
          x1={toX(clampedCurrent)}
          y1={padT}
          x2={toX(clampedCurrent)}
          y2={padT + plotH}
          className="stroke-slate-400/80 dark:stroke-slate-500/80"
          strokeWidth="1.2"
          strokeDasharray="2 3"
        />

        <path d={earPath} fill="none" className="stroke-rose-500" strokeWidth="2" />
        <path d={aprPath} fill="none" className="stroke-teal-600 dark:stroke-teal-400" strokeWidth="2.5" />

        {points.map((p, i) => (
          <g key={p.scorePercent}>
            <circle
              cx={toX(p.scorePercent)}
              cy={toY(p.apr)}
              r={hoverIdx === i ? 5 : 3}
              className="fill-teal-600 stroke-white dark:stroke-slate-900 cursor-pointer"
              strokeWidth="1.5"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            />
            <text
              x={toX(p.scorePercent)}
              y={height - 10}
              textAnchor="middle"
              className="fill-slate-400 text-[10px]"
            >
              {formatPercent(p.scorePercent, digits, 0)}
            </text>
          </g>
        ))}
      </svg>

      <div
        dir="rtl"
        className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300"
      >
        {active ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              هزینه امتیاز {formatPercent(active.scorePercent, digits, 0)}:
            </span>
            <span>
              APR معادل: <strong className="text-teal-700 dark:text-teal-300">{formatPercent(active.apr, digits, 2)}</strong>
            </span>
            <span>
              EAR مؤثر: <strong className="text-rose-600 dark:text-rose-400">{formatPercent(active.ear, digits, 2)}</strong>
            </span>
          </div>
        ) : (
          <span className="text-slate-400">
            محور افقی: درصد هزینه خرید امتیاز نسبت به کل وام · روی نقاط نمودار توقف کنید.
          </span>
        )}
      </div>
    </div>
  );
};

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
  buildScoreSensitivity,
  calculateLoan,
  LoanInput,
  LOAN_METHOD_LABELS,
  resolveScoreCost,
  solveMaxScoreCostForTargetAPR,
} from '../utils/loanMath';
import { MoneyInput } from './MoneyInput';
import { ScoreSensitivityChart } from './Charts';
import { DepositLockControls } from './DepositLockControls';

interface ScoreEquivalenceTabProps {
  input: LoanInput;
  onChange: (next: LoanInput) => void;
  unit: CurrencyUnit;
  digits: DigitMode;
}

export const ScoreEquivalenceTab: React.FC<ScoreEquivalenceTabProps> = ({
  input,
  onChange,
  unit,
  digits,
}) => {
  const [targetRate, setTargetRate] = useState(input.benchmarkRate || 23);

  const result = useMemo(() => calculateLoan(input), [input]);
  const sensitivity = useMemo(
    () => buildScoreSensitivity(input, [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50]),
    [input]
  );
  const maxFairScore = useMemo(
    () => solveMaxScoreCostForTargetAPR(input, targetRate),
    [input, targetRate]
  );

  const currentScorePct =
    input.amount > 0 ? (resolveScoreCost(input) / input.amount) * 100 : 0;

  const isWorthIt =
    !result.hasNegativeCashFlowError &&
    result.aprValid &&
    result.equivalentNominalAPR <= targetRate;

  const update = (patch: Partial<LoanInput>) => onChange({ ...input, ...patch });

  return (
    <div className="space-y-6">
      {/* Intro & Core Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              معادل‌سازی هزینه خرید امتیاز و اوراق
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              اگر برای گرفتن وام قرض‌الحسنه (مثل مهربانی، رسالت، مهر) یا اوراق تسه مبلغی بابت خرید امتیاز می‌دهید، این ابزار با روش علمی جریان نقدی (IRR) محاسبه می‌کند که این وام دقیقاً معادل گرفتن وام با چه درصدی است.
            </p>
          </div>

          <MoneyInput
            label="مبلغ اسمی وام"
            value={input.amount}
            onChange={(val) => update({ amount: val })}
            unit={unit}
            digits={digits}
            quickValues={[
              { label: '۱۰۰ م', value: 100_000_000 },
              { label: '۳۰۰ م', value: 300_000_000 },
              { label: '۵۰۰ م', value: 500_000_000 },
            ]}
          />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                کارمزد / سود اسمی بانک (٪)
              </label>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={formatDigits(input.annualRate, digits)}
                onChange={(e) =>
                  update({ annualRate: Math.min(200, parseNumericInput(e.target.value, true)) })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                تعداد اقساط (ماه)
              </label>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={formatDigits(input.installmentCount, digits)}
                onChange={(e) =>
                  update({
                    installmentCount: Math.max(1, Math.min(360, parseNumericInput(e.target.value))),
                  })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              روش محاسبه اقساط بانک
            </label>
            <select
              value={input.method}
              onChange={(e) => update({ method: e.target.value as LoanInput['method'] })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
            >
              {Object.entries(LOAN_METHOD_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* Score Cost Mode Selector */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                نحوه ورود هزینه خرید امتیاز / اوراق
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(
                [
                  { id: 'amount', label: 'مبلغ کل' },
                  { id: 'deposit_lock', label: 'مسدودی سپرده' },
                  { id: 'percent', label: 'درصدی از وام' },
                  { id: 'units', label: 'تعداد × قیمت' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => update({ scoreCostMode: mode.id })}
                  className={`py-2 px-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                    input.scoreCostMode === mode.id
                      ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            {input.scoreCostMode === 'deposit_lock' && (
              <DepositLockControls
                input={input}
                result={result}
                onUpdate={update}
                unit={unit}
                digits={digits}
              />
            )}

            {input.scoreCostMode === 'amount' && (
              <MoneyInput
                label="مبلغ پرداختی برای خرید امتیاز"
                value={input.scoreCostAmount}
                onChange={(val) => update({ scoreCostAmount: val })}
                unit={unit}
                digits={digits}
                showSlider
                min={0}
                max={Math.max(10_000_000, Math.round(input.amount * 0.6))}
                sliderStep={1_000_000}
              />
            )}

            {input.scoreCostMode === 'percent' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    درصد هزینه امتیاز از مبلغ وام
                  </span>
                  <span className="font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                    {formatPercent(input.scoreCostPercent, digits, 1)} ({formatMoney(resolveScoreCost(input), unit, digits, true)})
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={55}
                  step={0.5}
                  value={Math.min(55, input.scoreCostPercent)}
                  onChange={(e) => update({ scoreCostPercent: Number(e.target.value) })}
                  className="bank-slider w-full"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[10, 15, 20, 25, 30, 35].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => update({ scoreCostPercent: pct })}
                      className="px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 hover:border-teal-600 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      {formatPercent(pct, digits, 0)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {input.scoreCostMode === 'units' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      تعداد برگ / امتیاز
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={formatDigits(input.scoreUnitCount, digits)}
                      onChange={(e) =>
                        update({ scoreUnitCount: parseNumericInput(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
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
                        unit === 'rial' ? Math.round(input.scoreUnitPrice * 10) : Math.round(input.scoreUnitPrice),
                        digits
                      )}
                      onChange={(e) => {
                        const raw = parseNumericInput(e.target.value);
                        update({ scoreUnitPrice: unit === 'rial' ? raw / 10 : raw });
                      }}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  مجموع هزینه اوراق / امتیاز:{' '}
                  <strong className="text-amber-700 dark:text-amber-400">
                    {formatMoney(resolveScoreCost(input), unit, digits, true)}
                  </strong>{' '}
                  ({formatPercent(currentScorePct, digits, 1)} مبلغ وام)
                </p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                نرخ معیار مقایسه شما (مثلاً سود سپرده یا وام عادی بانک)
              </label>
              <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(targetRate, digits, 1)}
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={60}
              step={0.5}
              value={targetRate}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTargetRate(v);
                update({ benchmarkRate: v });
              }}
              className="bank-slider w-full"
            />
          </div>
        </div>

        {/* Results & Sensitivity */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Answer Hero Card */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  این وام پس از کسر هزینه امتیاز و کارمزدها معادل است با:
                </p>
                {result.hasNegativeCashFlowError ? (
                  <p className="text-xl font-bold text-rose-600 mt-1">
                    هزینه خرید امتیاز از مبلغ وام بیشتر یا برابر آن است.
                  </p>
                ) : !result.aprValid ? (
                  <p className="text-xl font-bold text-amber-700 dark:text-amber-400 mt-1">
                    نرخ واقعی معتبر برای این ترکیب قابل محاسبه نیست.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-baseline gap-3 mt-1.5">
                    <span className="text-4xl font-extrabold text-teal-700 dark:text-teal-400 tabular-nums">
                      {formatPercent(result.equivalentNominalAPR, digits, 2)}
                    </span>
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      نرخ اسمی سالانه (فرمول جدید بانک مرکزی)
                    </span>
                  </div>
                )}
              </div>

              {!result.hasNegativeCashFlowError && result.aprValid && (
                <div
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg ${
                    isWorthIt
                      ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                      : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {isWorthIt
                    ? `ارزشمندتر از معیار ${formatPercent(targetRate, digits, 1)}`
                    : `گران‌تر از معیار ${formatPercent(targetRate, digits, 1)}`}
                </div>
              )}
            </div>

            {result.cashFlowWarnings && result.cashFlowWarnings.length > 0 && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed space-y-1">
                {result.cashFlowWarnings.map((w) => (
                  <p key={w}>{w}</p>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">نرخ مؤثر مرکب (EAR)</p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {result.aprValid && !result.hasNegativeCashFlowError
                    ? formatPercent(result.effectiveAnnualRate, digits, 2)
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">معادل نرخ قدیم (ساده)</p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {!result.hasNegativeCashFlowError
                    ? formatPercent(result.equivalentSimpleRate, digits, 2)
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">افزایش نرخ به خاطر امتیاز</p>
                <p className="text-lg font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
                  {result.aprValid && !result.hasNegativeCashFlowError
                    ? `+${formatPercent(Math.max(0, result.scoreRatePremium), digits, 2)}`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">پول خالص در دست شما</p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {formatMoney(Math.max(0, result.netCashReceived), unit, digits)}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              سقف منطقی خرید امتیاز برای اینکه این وام از نرخ{' '}
              <strong className="tabular-nums">{formatPercent(targetRate, digits, 1)}</strong>{' '}
              گران‌تر نشود:{' '}
              <strong className="text-teal-700 dark:text-teal-400 tabular-nums">
                {formatMoney(maxFairScore.maxAmount, unit, digits, true)}
              </strong>{' '}
              (معادل{' '}
              <strong className="tabular-nums">
                {formatPercent(maxFairScore.maxPercent, digits, 1)}
              </strong>{' '}
              از مبلغ وام).
            </div>
          </div>

          {/* Interactive Sensitivity Chart */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex-1">
            <ScoreSensitivityChart
              points={sensitivity}
              currentScorePercent={currentScorePct}
              benchmarkRate={targetRate}
              digits={digits}
            />
          </div>
        </div>
      </div>

      {/* Complete Sensitivity Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            جدول راهنمای سریع: اگر برای این وام چقدر امتیاز بخرم، سود واقعی چند درصد می‌شود؟
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            بر اساس وام {formatMoney(input.amount, unit, digits, true)} · کارمزد{' '}
            {formatPercent(input.annualRate, digits, 1)} · {formatDigits(input.installmentCount, digits)} قسط · روی هر ردیف کلیک کنید تا اعمال شود
          </p>
        </div>
        <div className="overflow-x-auto clean-scroll">
          <table className="w-full text-right border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">درصد امتیاز</th>
                <th className="py-3 px-4">مبلغ هزینه امتیاز</th>
                <th className="py-3 px-4">خالص دریافتی</th>
                <th className="py-3 px-4">نرخ معادل (APR)</th>
                <th className="py-3 px-4">نرخ مؤثر (EAR)</th>
                <th className="py-3 px-4">نرخ ساده قدیم</th>
                <th className="py-3 px-4">ارزیابی نسبت به معیار</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs tabular-nums">
              {sensitivity.map((row) => {
                const good = row.valid && row.apr <= targetRate;
                const isSelected = Math.abs(row.scorePercent - currentScorePct) < 0.6;
                return (
                  <tr
                    key={row.scorePercent}
                    onClick={() =>
                      update({ scoreCostMode: 'percent', scoreCostPercent: row.scorePercent })
                    }
                    className={`cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                      isSelected ? 'bg-teal-50/70 dark:bg-teal-950/30 font-semibold' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 text-slate-900 dark:text-slate-100 font-bold">
                      {formatPercent(row.scorePercent, digits, 0)}
                    </td>
                    <td className="py-2.5 px-4 text-amber-700 dark:text-amber-400">
                      {formatMoney(row.scoreAmount, unit, digits)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">
                      {formatMoney(row.netCashReceived, unit, digits)}
                    </td>
                    <td className="py-2.5 px-4 font-bold text-teal-700 dark:text-teal-400">
                      {row.valid ? formatPercent(row.apr, digits, 2) : 'نامعتبر'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-800 dark:text-slate-200">
                      {row.valid ? formatPercent(row.ear, digits, 2) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                      {row.netCashReceived > 0 ? formatPercent(row.simple, digits, 2) : '—'}
                    </td>
                    <td
                      className={`py-2.5 px-4 font-semibold ${
                        !row.valid
                          ? 'text-slate-500 dark:text-slate-400'
                          : good
                          ? 'text-teal-700 dark:text-teal-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {!row.valid ? 'نامعتبر' : good ? 'مقرون‌به‌صرفه' : 'گران‌تر از معیار'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

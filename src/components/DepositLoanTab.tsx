import React, { useMemo, useState } from 'react';
import {
  CurrencyUnit,
  DigitMode,
  formatDigits,
  formatMoney,
  formatPercent,
  parseNumericInput,
} from '../utils/formatters';
import { calculateDepositLoan, DepositLoanInput } from '../utils/loanMath';
import { MoneyInput } from './MoneyInput';

interface DepositLoanTabProps {
  unit: CurrencyUnit;
  digits: DigitMode;
}

export const DepositLoanTab: React.FC<DepositLoanTabProps> = ({ unit, digits }) => {
  const [input, setInput] = useState<DepositLoanInput>({
    depositAmount: 200_000_000,
    waitMonths: 4,
    loanMultiplierPercent: 100,
    loanRate: 4,
    loanMonths: 24,
    loanMethod: 'qarz_spread',
    keepDepositBlocked: false,
    opportunityRate: 23,
    upfrontFee: 500_000,
    depositRate: 0,
    depositInterestWithdrawable: false,
    compoundingMode: 'simple',
  });

  const result = useMemo(() => calculateDepositLoan(input), [input]);
  const update = (patch: Partial<DepositLoanInput>) => setInput((p) => ({ ...p, ...patch }));
  const depositRate = input.depositRate || 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            محاسبه خواب سپرده و هزینه فرصت
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            برای طرح‌های سپرده‌ای (رسالت، مهر ایران، مهربانی، امید سپه و مسدودی‌های بانکی): هزینه واقعی وام بر اساس جریان نقدی ماهانه و هم‌راستا با حالت «مسدودی سپرده» محاسبه می‌شود.
          </p>
        </div>

        <MoneyInput
          label="مبلغ سپرده‌ای که می‌خوابانید"
          value={input.depositAmount}
          onChange={(v) => update({ depositAmount: v })}
          unit={unit}
          digits={digits}
          quickValues={[
            { label: '۱۰۰ م', value: 100_000_000 },
            { label: '۲۰۰ م', value: 200_000_000 },
            { label: '۵۰۰ م', value: 500_000_000 },
          ]}
        />

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              مدت خواب سپرده (ماه)
            </label>
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              value={formatDigits(input.waitMonths, digits)}
              onChange={(e) =>
                update({ waitMonths: Math.max(0, Math.min(60, parseNumericInput(e.target.value))) })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              ضریب تسهیلات (٪ از سپرده)
            </label>
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              value={formatDigits(input.loanMultiplierPercent, digits)}
              onChange={(e) =>
                update({ loanMultiplierPercent: Math.max(10, parseNumericInput(e.target.value)) })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              کارمزد / سود وام (٪)
            </label>
            <input
              type="text"
              inputMode="decimal"
              dir="ltr"
              value={formatDigits(input.loanRate, digits)}
              onChange={(e) =>
                update({ loanRate: Math.min(200, parseNumericInput(e.target.value, true)) })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              مدت بازپرداخت وام (ماه)
            </label>
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              value={formatDigits(input.loanMonths, digits)}
              onChange={(e) =>
                update({ loanMonths: Math.max(1, Math.min(240, parseNumericInput(e.target.value))) })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              روش محاسبه اقساط وام
            </label>
            <select
              value={input.loanMethod}
              onChange={(e) =>
                update({ loanMethod: e.target.value as DepositLoanInput['loanMethod'] })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-2.5 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
            >
              <option value="qarz_spread">قرض‌الحسنه (تقسیط کارمزد)</option>
              <option value="qarz_11_1">قرض‌الحسنه سنتی (۱۱+۱)</option>
              <option value="annuity">اقساط مساوی (سالواره)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              سود سالانه خود سپرده مسدودی (٪)
            </label>
            <input
              type="text"
              inputMode="decimal"
              dir="ltr"
              value={formatDigits(depositRate, digits)}
              onChange={(e) =>
                update({
                  depositRate: Math.max(0, Math.min(100, parseNumericInput(e.target.value, true))),
                })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>

        <MoneyInput
          label="کارمزد اداری / تشکیل پرونده وام"
          value={input.upfrontFee}
          onChange={(v) => update({ upfrontFee: v })}
          unit={unit}
          digits={digits}
          showWords={false}
        />

        {depositRate > 0 && (
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(input.depositInterestWithdrawable)}
              onChange={(e) => update({ depositInterestWithdrawable: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-700"
            />
            <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              سود خود سپرده ماهانه قابل برداشت است (در غیر این صورت در پایان مسدودی پرداخت می‌شود)
            </span>
          </label>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            سود بانکی / بازدهی سالانه جایگزین (هزینه فرصت)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={60}
              step={0.5}
              value={input.opportunityRate}
              onChange={(e) => update({ opportunityRate: Number(e.target.value) })}
              className="bank-slider flex-1"
            />
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums w-14 text-left">
              {formatPercent(input.opportunityRate, digits, 1)}
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            روش محاسبه سود از دست‌رفته (هزینه فرصت)
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
            {(
              [
                { id: 'simple', label: 'ساده ماهانه' },
                { id: 'compound', label: 'مرکب ماهانه' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => update({ compoundingMode: mode.id })}
                className={`py-1.5 rounded-md transition-colors cursor-pointer ${
                  (input.compoundingMode || 'simple') === mode.id
                    ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={input.keepDepositBlocked}
            onChange={(e) => update({ keepDepositBlocked: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-700"
          />
          <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            سپرده تا پایان اقساط مسدود می‌ماند (مشابه طرح‌های مسدودی کامل سپرده)
          </span>
        </label>
      </div>

      <div className="lg:col-span-7 flex flex-col gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                نرخ سود واقعی وام با احتساب جریان نقدی ماهانه هزینه فرصت (APR)
              </p>
              {result.aprValid ? (
                <>
                  <p className="text-4xl font-extrabold text-teal-700 dark:text-teal-400 tabular-nums mt-1.5">
                    {formatPercent(result.effectiveAPRWithOpportunity, digits, 2)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    نرخ مؤثر سالانه (EAR):{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {formatPercent(result.effectiveEARWithOpportunity, digits, 2)}
                    </strong>
                    {result.combinedCashFlowValid && result.combinedCashFlowAPR !== null && (
                      <>
                        {' · '}
                        نرخ خالص بسته (بدون فرض سود جایگزین):{' '}
                        <strong className="text-slate-700 dark:text-slate-200">
                          {formatPercent(result.combinedCashFlowAPR, digits, 2)}
                        </strong>
                      </>
                    )}
                  </p>
                </>
              ) : (
                <p className="text-lg font-bold text-rose-600 mt-2">
                  برای این ورودی نرخ بازده داخلی (IRR) معتبر محاسبه نشد.
                </p>
              )}
            </div>
            {result.aprValid && (
              <div
                className={`text-xs font-bold px-3 py-1.5 rounded-lg ${
                  result.isBetterThanWait
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                    : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                {result.isBetterThanWait ? 'ارزان‌تر از سود بانکی' : 'گران‌تر از سود بانکی'}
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
              <p className="text-xs text-slate-500 dark:text-slate-400">مبلغ وام تعلق‌گرفته</p>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {formatMoney(result.loanAmount, unit, digits)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">قسط ماهانه</p>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {formatMoney(result.monthlyInstallment, unit, digits)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">کارمزد پرداختی به بانک</p>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {formatMoney(result.bankInterestPaid, unit, digits)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {depositRate > 0 ? 'خالص سود از دست‌رفته' : 'سود از دست‌رفته سپرده'}
              </p>
              <p className="text-base font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
                {formatMoney(result.totalLostOpportunity, unit, digits)}
              </p>
            </div>
          </div>

          {depositRate > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs tabular-nums">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">سود جایگزین ناخالص</span>
                <strong className="text-slate-800 dark:text-slate-200">
                  {formatMoney(result.grossLostOpportunity, unit, digits, true)}
                </strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">سود دریافتی از خود سپرده</span>
                <strong className="text-teal-700 dark:text-teal-400">
                  {formatMoney(result.earnedDepositInterest, unit, digits, true)}
                </strong>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 flex-1">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            سوال طلایی: امتیاز بخرم یا خودم پول بخوابانم؟
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            اگر به جای خواباندن{' '}
            <strong className="tabular-nums">{formatMoney(input.depositAmount, unit, digits, true)}</strong>{' '}
            به مدت {formatDigits(input.waitMonths, digits)} ماه (و{' '}
            {input.keepDepositBlocked ? 'مسدود ماندن تا پایان اقساط' : 'آزادسازی هنگام دریافت وام'})، همان پول را در سپرده با نرخ{' '}
            <strong className="tabular-nums">{formatPercent(input.opportunityRate, digits, 1)}</strong>{' '}
            ({input.compoundingMode === 'compound' ? 'مرکب' : 'ساده'}) نگه می‌داشتید، در پایان دوره موجودی شما به{' '}
            <strong className="tabular-nums text-slate-900 dark:text-slate-100">
              {formatMoney(result.bankDepositEndBalance, unit, digits, true)}
            </strong>{' '}
            می‌رسید و خالص هزینه فرصت این مسدودی برابر{' '}
            <strong className="text-amber-700 dark:text-amber-400 tabular-nums">
              {formatMoney(result.totalLostOpportunity, unit, digits, true)}
            </strong>{' '}
            است.
          </p>

          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 space-y-3">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                قیمت سر‌به‌سر خرید امتیاز امروز (ارزش فعلی جریان نقدی در نرخ {formatPercent(input.opportunityRate, digits, 1)}):
              </p>
              <div className="flex flex-wrap items-baseline gap-2 tabular-nums mt-1">
                <span className="text-2xl font-extrabold text-teal-700 dark:text-teal-400">
                  {formatMoney(result.fairScorePriceBreakEven, unit, digits, true)}
                </span>
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  ({formatPercent(result.fairScorePercentBreakEven, digits, 1)} از مبلغ وام)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700 text-xs tabular-nums">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">
                  جمع اسمی سود از دست‌رفته (بدون تنزیل زمانی)
                </span>
                <strong className="text-slate-800 dark:text-slate-200">
                  {formatMoney(result.nominalBreakEvenScore, unit, digits, true)}
                </strong>
              </div>
              {result.aprValid && (
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">
                    قیمت امتیاز هم‌ارز از نظر APR روی وام فوری
                  </span>
                  <strong className="text-slate-800 dark:text-slate-200">
                    {formatMoney(result.aprBreakEvenScoreAmount, unit, digits, true)} (
                    {formatPercent(result.aprBreakEvenScorePercent, digits, 1)})
                  </strong>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              اگر امتیاز آماده را ارزان‌تر از ارزش فعلی پیدا کنید، خرید امتیاز از خواباندن پول خودتان به‌صرفه‌تر است.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

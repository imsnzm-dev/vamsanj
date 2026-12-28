import React from 'react';
import {
  CurrencyUnit,
  DigitMode,
  formatDigits,
  formatMoney,
  formatPercent,
  parseNumericInput,
} from '../utils/formatters';
import {
  calculateResalatEstimate,
  LoanInput,
  LoanResult,
  LockAfterMode,
} from '../utils/loanMath';
import { MoneyInput } from './MoneyInput';

interface DepositLockControlsProps {
  input: LoanInput;
  result: LoanResult;
  onUpdate: (patch: Partial<LoanInput>) => void;
  unit: CurrencyUnit;
  digits: DigitMode;
}

export const DepositLockControls: React.FC<DepositLockControlsProps> = ({
  input,
  result,
  onUpdate,
  unit,
  digits,
}) => {
  const lockAmount = input.lockDepositAmount || 0;
  const waitMonths = input.lockMonthsBefore || 0;
  const oppRate = input.lockOpportunityRate || 0;
  const monthlyOppPct = oppRate / 12;
  const monthlyLost = (lockAmount * oppRate) / 1200;

  const totalLoanMonths =
    (input.graceMode === 'none' ? 0 : Math.max(0, Math.round(input.graceMonths || 0))) +
    Math.max(1, Math.round(input.installmentCount || 1)) *
      Math.max(1, Math.round(input.intervalMonths || 1));

  const monthsAfter =
    input.lockAfterMode === 'none'
      ? 0
      : input.lockAfterMode === 'full_term'
      ? totalLoanMonths
      : Math.max(0, Math.round(input.lockMonthsAfter || 0));

  const resalat = calculateResalatEstimate(
    input.amount,
    input.installmentCount,
    lockAmount,
    Math.max(1, waitMonths)
  );

  const info = result.depositLockInfo;

  return (
    <div className="space-y-4">
      {/* One-click Resalat formula toggle */}
      <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2.5 cursor-pointer select-none">
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
            استفاده از برآورد امتیاز بانک رسالت (تخمینی و نیازمند بررسی)
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            محاسبه تقریبی خواب سپرده برای امتیاز ۱۰ ماهه؛ ضرایب نهایی را با بخشنامه بانک تطبیق دهید
          </div>
        </div>
        <input
          type="checkbox"
          checked={Boolean(input.lockResalatMode)}
          onChange={(e) => {
            const checked = e.target.checked;
            if (checked) {
              onUpdate({
                lockResalatMode: true,
                annualRate: input.annualRate > 4 ? 2 : input.annualRate,
                method: input.method === 'annuity' ? 'qarz_spread' : input.method,
                lockMonthsBefore: waitMonths > 0 ? waitMonths : 5,
                lockDepositAmount: lockAmount > 0 ? lockAmount : input.amount,
              });
            } else {
              onUpdate({ lockResalatMode: false });
            }
          }}
          className="h-4 w-4 accent-teal-700 rounded shrink-0"
        />
      </label>

      {/* Deposit Amount */}
      <MoneyInput
        label="مبلغ مسدودی / پس‌انداز برای کسب امتیاز"
        value={lockAmount}
        onChange={(val) => onUpdate({ lockDepositAmount: val })}
        unit={unit}
        digits={digits}
        quickValues={[
          { label: 'هم‌اندازه وام', value: input.amount },
          ...(input.lockResalatMode
            ? [
                {
                  label: 'لازم برای رسالت',
                  value: Math.round(resalat.depositNeededForLoan),
                },
              ]
            : []),
        ]}
      />

      {/* Wait months before loan + Opportunity rate */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            مدت مسدودی قبل از وام (ماه)
          </label>
          <input
            type="text"
            inputMode="numeric"
            dir="ltr"
            value={formatDigits(waitMonths, digits)}
            onChange={(e) =>
              onUpdate({
                lockMonthsBefore: Math.max(0, Math.min(120, parseNumericInput(e.target.value))),
              })
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
          />
          <div className="flex flex-wrap gap-1">
            {[3, 5, 6, 10].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onUpdate({ lockMonthsBefore: m })}
                className={`px-2 py-0.5 text-[11px] rounded border cursor-pointer ${
                  waitMonths === m
                    ? 'border-teal-600 text-teal-700 dark:border-teal-400 dark:text-teal-300 font-semibold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {formatDigits(m, digits)} ماه
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            سود سالانه بانک مدنظر (٪)
          </label>
          <input
            type="text"
            inputMode="decimal"
            dir="ltr"
            value={formatDigits(oppRate, digits)}
            onChange={(e) =>
              onUpdate({
                lockOpportunityRate: Math.max(
                  0,
                  Math.min(150, parseNumericInput(e.target.value, true))
                ),
              })
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
          />
          <div className="flex flex-wrap gap-1">
            {[23, 30, 35].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onUpdate({ lockOpportunityRate: r })}
                className={`px-2 py-0.5 text-[11px] rounded border cursor-pointer ${
                  oppRate === r
                    ? 'border-teal-600 text-teal-700 dark:border-teal-400 dark:text-teal-300 font-semibold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {formatPercent(r, digits, 0)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* What happens to deposit AFTER getting the loan */}
      <div className="space-y-2">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
          وضعیت پول مسدودی پس از دریافت وام
        </span>
        <div className="flex items-center sm:grid sm:grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-x-auto clean-scroll">
          {(
            [
              { id: 'none', label: 'آزاد می‌شود' },
              { id: 'full_term', label: 'تا پایان اقساط' },
              { id: 'custom', label: 'مدت دلخواه' },
            ] as { id: LockAfterMode; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onUpdate({ lockAfterMode: opt.id })}
              className={`flex-1 sm:flex-initial py-2 px-2 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                input.lockAfterMode === opt.id
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {input.lockAfterMode === 'custom' && (
          <div className="flex items-center justify-between gap-3 pt-1">
            <label className="text-xs text-slate-600 dark:text-slate-300">
              چند ماه بعد از دریافت وام مسدود بماند؟
            </label>
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              value={formatDigits(input.lockMonthsAfter, digits)}
              onChange={(e) =>
                onUpdate({
                  lockMonthsAfter: Math.max(0, Math.min(240, parseNumericInput(e.target.value))),
                })
              }
              className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-1.5 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Live Resalat Formula Panel */}
      {input.lockResalatMode && (
        <div className="rounded-lg border border-teal-200 dark:border-teal-900/70 bg-teal-50/60 dark:bg-teal-950/30 p-3.5 space-y-2 text-xs leading-relaxed">
          <div className="font-bold text-teal-900 dark:text-teal-200">
            محاسبه‌گر امتیاز بانک رسالت (تخمینی و نیازمند بررسی)
          </div>
          <p className="text-slate-700 dark:text-slate-300">
            برآورد رایج ۱۰ ماهه: به ازای هر ۱ ماه خواب سپرده،{' '}
            <strong className="tabular-nums">۲۰٪</strong> وام ۱۰ ماهه در نظر گرفته می‌شود؛ پس برای{' '}
            <strong className="tabular-nums">وام ۱۰ ماهه هم‌اندازه پولتان</strong> حدود{' '}
            <strong className="text-teal-800 dark:text-teal-300 tabular-nums">۵ ماه</strong>{' '}
            خواب سپرده لازم است (عدد قطعی بسته به بخشنامه روز بانک ممکن است تغییر کند).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5 border-t border-teal-200/70 dark:border-teal-900/50 tabular-nums">
            <div>
              <span className="text-slate-500 dark:text-slate-400">سپرده لازم برای این وام ({formatDigits(waitMonths, digits)} ماه خواب): </span>
              <strong className="text-slate-900 dark:text-slate-100">
                {formatMoney(resalat.depositNeededForLoan, unit, digits, true)}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">وام مجاز با سپرده فعلی ({formatDigits(input.installmentCount, digits)} ماهه): </span>
              <strong className="text-teal-800 dark:text-teal-300">
                {formatMoney(resalat.maxLoanFromDeposit, unit, digits, true)}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">معادل وام ۱۰ ماهه با سپرده فعلی: </span>
              <strong className="text-slate-900 dark:text-slate-100">
                {formatMoney(resalat.max10MonthLoanFromDeposit, unit, digits, true)}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">امتیاز ۱۰ ماهه معادل این وام: </span>
              <strong className="text-slate-900 dark:text-slate-100">
                {formatMoney(resalat.score10Month, unit, digits, true)}
              </strong>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                onUpdate({ lockDepositAmount: Math.round(resalat.depositNeededForLoan) })
              }
              className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-800 text-teal-800 dark:text-teal-300 font-semibold text-[11px] hover:bg-teal-100/60 dark:hover:bg-teal-900/40 cursor-pointer"
            >
              تنظیم مسدودی دقیق همین وام
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  amount: Math.round(resalat.max10MonthLoanFromDeposit),
                  installmentCount: 10,
                })
              }
              className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-800 text-teal-800 dark:text-teal-300 font-semibold text-[11px] hover:bg-teal-100/60 dark:hover:bg-teal-900/40 cursor-pointer"
            >
              اعمال وام ۱۰ ماهه مجاز
            </button>
          </div>
        </div>
      )}

      {/* Optional deposit yield & compounding mode */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            سود خود سپرده مسدودی (٪ سالانه)
          </label>
          <input
            type="text"
            inputMode="decimal"
            dir="ltr"
            value={formatDigits(input.lockDepositOwnRate || 0, digits)}
            onChange={(e) =>
              onUpdate({
                lockDepositOwnRate: Math.max(
                  0,
                  Math.min(100, parseNumericInput(e.target.value, true))
                ),
              })
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
          />
        </div>
        <div className="space-y-1">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            روش محاسبه هزینه فرصت
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">
            {(
              [
                { id: 'simple', label: 'ساده' },
                { id: 'compound', label: 'مرکب' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => onUpdate({ lockCompoundingMode: mode.id })}
                className={`py-1.5 rounded-md transition-colors cursor-pointer ${
                  (input.lockCompoundingMode || 'simple') === mode.id
                    ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {(input.lockDepositOwnRate || 0) > 0 && (
        <label className="flex items-start gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={Boolean(input.lockDepositInterestWithdrawable)}
            onChange={(e) => onUpdate({ lockDepositInterestWithdrawable: e.target.checked })}
            className="mt-0.5 h-4 w-4 accent-teal-700 rounded shrink-0"
          />
          <span className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            سود خود سپرده ماهانه قابل برداشت است (در غیر این صورت در پایان مسدودی پرداخت می‌شود)
          </span>
        </label>
      )}

      {/* Opportunity Cost Transparent Summary */}
      {info && (
        <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/25 p-3.5 space-y-1.5 text-xs tabular-nums">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-300">
              {info.compoundingMode === 'compound'
                ? 'میانگین سود ماهانه از دست‌رفته (مرکب)'
                : `سود ماهانه از دست‌رفته (${formatPercent(monthlyOppPct, digits, 2)} ماهانه)`}
            </span>
            <strong className="text-slate-900 dark:text-slate-100">
              {formatMoney(
                info.compoundingMode === 'compound' ? info.monthlyLostProfit : monthlyLost,
                unit,
                digits,
                true
              )}
            </strong>
          </div>
          {info.depositOwnRate > 0 && (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-300">
                  سود جایگزین ناخالص ({formatDigits(info.totalLockMonths, digits)} ماه)
                </span>
                <strong className="text-slate-800 dark:text-slate-200">
                  {formatMoney(info.grossLostProfit, unit, digits, true)}
                </strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-300">
                  سود دریافتی از خود سپرده ({formatPercent(info.depositOwnRate, digits, 1)})
                </span>
                <strong className="text-teal-700 dark:text-teal-400">
                  {formatMoney(info.earnedDepositInterest, unit, digits, true)}
                </strong>
              </div>
            </>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-300">
              {info.depositOwnRate > 0 ? 'خالص' : 'جمع'} سود از دست‌رفته (
              {formatDigits(waitMonths, digits)} ماه قبل
              {monthsAfter > 0 ? ` + ${formatDigits(monthsAfter, digits)} ماه حین بازپرداخت` : ''})
            </span>
            <strong className="text-amber-800 dark:text-amber-400">
              {formatMoney(info.totalLostProfit, unit, digits, true)}
            </strong>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-amber-200/70 dark:border-amber-900/50">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              نرخ واقعی معادل این وام با مسدودی سپرده
            </span>
            <strong className="text-sm font-extrabold text-amber-800 dark:text-amber-300">
              {result.aprValid ? formatPercent(result.equivalentNominalAPR, digits, 2) : 'نامشخص'}
            </strong>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5 leading-relaxed">
            اصل پول مسدودی از دست نمی‌رود؛ این نرخ از جریان نقدی ماهانه سود از دست‌رفته طی{' '}
            {formatDigits(info.totalLockMonths, digits)} ماه مسدودی محاسبه می‌شود.
          </p>
          {result.cashFlowWarnings && result.cashFlowWarnings.length > 0 && (
            <div className="pt-1.5 border-t border-amber-200/70 dark:border-amber-900/50 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed space-y-1">
              {result.cashFlowWarnings.map((w) => (
                <p key={w}>{w}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

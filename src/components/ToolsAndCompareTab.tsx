import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  CurrencyUnit,
  DigitMode,
  formatDigits,
  formatMoney,
  formatPercent,
  parseNumericInput,
} from '../utils/formatters';
import {
  calculateEarlyPayoff,
  calculateLatePenalty,
  calculatePrepaymentImpact,
  convertRates,
  LoanResult,
  LOAN_METHOD_LABELS,
  SavedScenario,
} from '../utils/loanMath';
import { MoneyInput } from './MoneyInput';

interface ToolsAndCompareTabProps {
  scenarios: SavedScenario[];
  onDeleteScenario: (id: string) => void;
  onLoadScenario: (scenario: SavedScenario) => void;
  onClearScenarios: () => void;
  currentResult: LoanResult;
  currentRate: number;
  currentInstallmentCount: number;
  unit: CurrencyUnit;
  digits: DigitMode;
}

export const ToolsAndCompareTab: React.FC<ToolsAndCompareTabProps> = ({
  scenarios,
  onDeleteScenario,
  onLoadScenario,
  onClearScenarios,
  currentResult,
  currentRate,
  currentInstallmentCount,
  unit,
  digits,
}) => {
  // Early payoff
  const [settleMonth, setSettleMonth] = useState(
    Math.max(1, Math.floor(currentInstallmentCount / 2))
  );
  const earlyRes = useMemo(
    () => calculateEarlyPayoff(currentResult, settleMonth),
    [currentResult, settleMonth]
  );

  // Prepayment
  const [extraMonthly, setExtraMonthly] = useState(2_000_000);
  const [oneTimeExtra, setOneTimeExtra] = useState(0);
  const prepayRes = useMemo(
    () =>
      calculatePrepaymentImpact(
        currentResult.principal,
        Math.max(0, currentRate),
        Math.max(1, currentInstallmentCount),
        extraMonthly,
        oneTimeExtra
      ),
    [currentResult.principal, currentRate, currentInstallmentCount, extraMonthly, oneTimeExtra]
  );

  // Late penalty
  const [overdueAmt, setOverdueAmt] = useState(Math.round(currentResult.regularInstallment));
  const [daysLate, setDaysLate] = useState(30);
  const [penaltySpread, setPenaltySpread] = useState(6);
  const penaltyRes = useMemo(
    () => calculateLatePenalty(overdueAmt, daysLate, currentRate, penaltySpread),
    [overdueAmt, daysLate, currentRate, penaltySpread]
  );

  // Rate converter
  const [rateVal, setRateVal] = useState(23);
  const [rateFrom, setRateFrom] = useState<'nominal' | 'ear' | 'monthly'>('nominal');
  const convRes = useMemo(() => convertRates(rateVal, rateFrom), [rateVal, rateFrom]);

  const bestAprId = useMemo(() => {
    const validScenarios = scenarios.filter(
      (s) => s.summary.netCashReceived > 0 && s.summary.aprValid !== false
    );
    if (validScenarios.length < 2) return null;
    return validScenarios.reduce((best, s) =>
      s.summary.equivalentNominalAPR < best.summary.equivalentNominalAPR ? s : best
    ).id;
  }, [scenarios]);

  return (
    <div className="space-y-8">
      {/* Saved Scenario Comparison */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              مقایسه سناریوهای ذخیره‌شده
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              از دکمه «ذخیره سناریو» در بالای صفحه برای ثبت و مقایسه چند وام کنار هم استفاده کنید (در مرورگر شما ذخیره می‌شود).
            </p>
          </div>
          {scenarios.length > 0 && (
            <button
              type="button"
              onClick={onClearScenarios}
              className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              پاک کردن همه
            </button>
          )}
        </div>

        {scenarios.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            هنوز سناریویی ذخیره نشده است. یک وام در تب ماشین‌حساب تنظیم کنید و «ذخیره سناریو» را بزنید.
          </div>
        ) : (
          <div className="overflow-x-auto clean-scroll">
            <table className="w-full text-right border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">نام سناریو</th>
                  <th className="py-3 px-4">مبلغ وام</th>
                  <th className="py-3 px-4">هزینه امتیاز</th>
                  <th className="py-3 px-4">نرخ اسمی</th>
                  <th className="py-3 px-4">نرخ واقعی (APR)</th>
                  <th className="py-3 px-4">مؤثر (EAR)</th>
                  <th className="py-3 px-4">قسط ماهانه</th>
                  <th className="py-3 px-4">خالص دریافتی</th>
                  <th className="py-3 px-4">کل هزینه وام</th>
                  <th className="py-3 px-4 w-24">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs tabular-nums">
                {scenarios.map((sc) => {
                  const isBest = sc.id === bestAprId;
                  return (
                    <tr
                      key={sc.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                        isBest ? 'bg-teal-50/60 dark:bg-teal-950/25' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {sc.name}
                          {isBest && (
                            <span className="mr-1.5 text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                              (ارزان‌ترین)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {(LOAN_METHOD_LABELS[sc.summary.method] ?? 'تسهیلات').split('(')[0].trim()} ·{' '}
                          {formatDigits(sc.summary.installmentCount, digits)} قسط
                        </div>
                      </td>
                      <td className="py-3 px-4">{formatMoney(sc.summary.amount, unit, digits)}</td>
                      <td className="py-3 px-4 text-amber-700 dark:text-amber-400">
                        {formatMoney(sc.summary.scoreCost, unit, digits)}
                      </td>
                      <td className="py-3 px-4">
                        {formatPercent(sc.summary.nominalRate, digits, 1)}
                      </td>
                      <td className="py-3 px-4 font-bold text-teal-700 dark:text-teal-400">
                        {sc.summary.aprValid === false || sc.summary.netCashReceived <= 0
                          ? 'نامعتبر'
                          : formatPercent(sc.summary.equivalentNominalAPR, digits, 2)}
                      </td>
                      <td className="py-3 px-4">
                        {sc.summary.aprValid === false || sc.summary.netCashReceived <= 0
                          ? '—'
                          : formatPercent(sc.summary.effectiveAnnualRate, digits, 2)}
                      </td>
                      <td className="py-3 px-4 font-semibold">
                        {formatMoney(sc.summary.regularInstallment, unit, digits)}
                      </td>
                      <td className="py-3 px-4">
                        {formatMoney(sc.summary.netCashReceived, unit, digits)}
                      </td>
                      <td className="py-3 px-4 text-rose-600 dark:text-rose-400">
                        {formatMoney(sc.summary.totalCostOfBorrowing, unit, digits)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onLoadScenario(sc)}
                            className="text-teal-700 dark:text-teal-400 font-semibold hover:underline cursor-pointer"
                          >
                            بارگذاری
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteScenario(sc.id)}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="حذف"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Practical Banking Tricks & Utilities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1) Early Payoff */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              تسویه زودتر از موعد وام فعلی
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              محاسبه دقیق مانده اصل بدهی و میزان سود بخشیده‌شده طبق قانون بانک مرکزی
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                تسویه پس از پرداخت قسط شماره:
              </span>
              <span className="font-bold tabular-nums">
                {formatDigits(settleMonth, digits)} از {formatDigits(currentInstallmentCount, digits)}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={Math.max(1, currentInstallmentCount)}
              value={Math.min(settleMonth, currentInstallmentCount)}
              onChange={(e) => setSettleMonth(Number(e.target.value))}
              className="bank-slider w-full"
            />
          </div>
          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs tabular-nums">
            <div>
              <p className="text-slate-500 dark:text-slate-400">مبلغ تسویه یکجا (مانده اصل)</p>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {formatMoney(earlyRes.remainingPrincipal, unit, digits, true)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">سود بخشیده‌شده با تسویه زودهنگام</p>
              <p className="text-base font-bold text-teal-700 dark:text-teal-400 mt-0.5">
                {formatMoney(earlyRes.interestSaved, unit, digits, true)}
              </p>
            </div>
            {earlyRes.feesSaved > 0 && (
              <div className="col-span-2 flex justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  کارمزد / بیمه ماهانه حذف‌شده با تسویه زودتر
                </span>
                <strong className="text-teal-700 dark:text-teal-400">
                  {formatMoney(earlyRes.feesSaved, unit, digits, true)}
                </strong>
              </div>
            )}
          </div>
        </div>

        {/* 2) Prepayment Impact */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              اثر پرداخت اضافه ماهانه یا یکجا
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              ببینید با پرداخت مبلغ بیشتر روی قسط، چند ماه زودتر تمام می‌شود و چقدر سود کم می‌شود
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <MoneyInput
              label="پرداخت اضافه ماهانه"
              value={extraMonthly}
              onChange={setExtraMonthly}
              unit={unit}
              digits={digits}
              showWords={false}
            />
            <MoneyInput
              label="پرداخت یکجا اولیه"
              value={oneTimeExtra}
              onChange={setOneTimeExtra}
              unit={unit}
              digits={digits}
              showWords={false}
            />
          </div>
          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs tabular-nums">
            <div>
              <p className="text-slate-500 dark:text-slate-400">کاهش مدت بازپرداخت</p>
              <p className="text-base font-bold text-teal-700 dark:text-teal-400 mt-0.5">
                {formatDigits(prepayRes.monthsSaved, digits)} ماه کمتر
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">صرفه‌جویی در سود بانکی</p>
              <p className="text-base font-bold text-teal-700 dark:text-teal-400 mt-0.5">
                {formatMoney(prepayRes.interestSaved, unit, digits, true)}
              </p>
            </div>
          </div>
        </div>

        {/* 3) Late Penalty */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              محاسبه جریمه دیرکرد اقساط (وجه التزام)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              معمولاً برابر با نرخ سود قرارداد + ۶٪ جریمه به صورت روزشمار
            </p>
          </div>
          <div className="space-y-1.5">
            <MoneyInput
              label="مبلغ قسط معوقه"
              value={overdueAmt}
              onChange={setOverdueAmt}
              unit={unit}
              digits={digits}
              showWords={false}
            />
            {currentResult.regularInstallment > 0 &&
              Math.round(currentResult.regularInstallment) !== Math.round(overdueAmt) && (
                <button
                  type="button"
                  onClick={() => setOverdueAmt(Math.round(currentResult.regularInstallment))}
                  className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  اعمال قسط فعلی ({formatMoney(currentResult.regularInstallment, unit, digits, true)})
                </button>
              )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                تعداد روز تأخیر
              </label>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={formatDigits(daysLate, digits)}
                onChange={(e) => setDaysLate(parseNumericInput(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                درصد جریمه اضافه (٪)
              </label>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={formatDigits(penaltySpread, digits)}
                onChange={(e) => setPenaltySpread(parseNumericInput(e.target.value, true))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs tabular-nums">
            <div>
              <p className="text-slate-500 dark:text-slate-400">مبلغ جریمه (با نرخ {formatPercent(penaltyRes.totalRate, digits, 1)})</p>
              <p className="text-base font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                {formatMoney(penaltyRes.penalty, unit, digits, true)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">مبلغ قابل پرداخت نهایی</p>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {formatMoney(penaltyRes.totalDue, unit, digits, true)}
              </p>
            </div>
          </div>
        </div>

        {/* 4) Rate Converter */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              مبدل نرخ‌های سود بانکی
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تبدیل سریع نرخ اسمی سالانه، نرخ مؤثر مرکب (EAR)، نرخ ماهانه و روزانه
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                نوع نرخ ورودی
              </label>
              <select
                value={rateFrom}
                onChange={(e) => setRateFrom(e.target.value as 'nominal' | 'ear' | 'monthly')}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-xs"
              >
                <option value="nominal">نرخ اسمی سالانه (بانک مرکزی)</option>
                <option value="ear">نرخ مؤثر سالانه مرکب (EAR)</option>
                <option value="monthly">نرخ سود ماهانه</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                مقدار (٪)
              </label>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={formatDigits(rateVal, digits)}
                onChange={(e) => setRateVal(parseNumericInput(e.target.value, true))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs tabular-nums">
            <div>
              <p className="text-slate-500 dark:text-slate-400">نرخ اسمی سالانه (APR)</p>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {formatPercent(convRes.nominal, digits, 2)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">نرخ مؤثر سالانه (EAR)</p>
              <p className="text-base font-bold text-teal-700 dark:text-teal-400 mt-0.5">
                {formatPercent(convRes.ear, digits, 2)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">نرخ ماهانه</p>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {formatPercent(convRes.monthly, digits, 3)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">نرخ روزانه</p>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {formatPercent(convRes.daily, digits, 4)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

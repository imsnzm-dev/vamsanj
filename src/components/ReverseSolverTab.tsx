import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  CurrencyUnit,
  DigitMode,
  formatDigits,
  formatMoney,
  formatPercent,
  parseNumericInput,
} from '../utils/formatters';
import {
  CustomCashFlowItem,
  solveCustomCashFlowIRR,
  solveInstallmentCount,
  solveLoanFromPayment,
  solveRateFromPayment,
} from '../utils/loanMath';
import { MoneyInput } from './MoneyInput';

type SubMode = 'find_rate' | 'installment_buy' | 'max_loan' | 'custom_cf';

interface ReverseSolverTabProps {
  unit: CurrencyUnit;
  digits: DigitMode;
}

export const ReverseSolverTab: React.FC<ReverseSolverTabProps> = ({ unit, digits }) => {
  const [subMode, setSubMode] = useState<SubMode>('find_rate');

  // 1) Find Rate from payment
  const [loanPrincipal, setLoanPrincipal] = useState(200_000_000);
  const [upfrontExtra, setUpfrontExtra] = useState(30_000_000);
  const [monthlyPayment, setMonthlyPayment] = useState(10_500_000);
  const [count, setCount] = useState(24);
  const [interval, setIntervalMonths] = useState(1);

  // 2) Cash vs Installment purchase (خرید اقساطی / لیزینگ)
  const [cashPrice, setCashPrice] = useState(100_000_000);
  const [downPayment, setDownPayment] = useState(25_000_000);
  const [buyPayment, setBuyPayment] = useState(8_200_000);
  const [buyCount, setBuyCount] = useState(12);
  const [buyInterval, setBuyInterval] = useState(1);

  // 3) Max loan from budget
  const [budgetPayment, setBudgetPayment] = useState(15_000_000);
  const [budgetRate, setBudgetRate] = useState(23);
  const [budgetCount, setBudgetCount] = useState(36);
  const [budgetMethod, setBudgetMethod] = useState<'annuity' | 'simple'>('annuity');

  // Also count solver
  const [countSolverPrincipal, setCountSolverPrincipal] = useState(300_000_000);
  const [countSolverPayment, setCountSolverPayment] = useState(12_000_000);
  const [countSolverRate, setCountSolverRate] = useState(23);

  // 4) Custom Cash Flow
  const [cfItems, setCfItems] = useState<CustomCashFlowItem[]>([
    { id: '1', month: 0, amount: 100_000_000, type: 'in', note: 'دریافت وام' },
    { id: '2', month: 0, amount: 20_000_000, type: 'out', note: 'هزینه خرید امتیاز' },
    { id: '3', month: 3, amount: 30_000_000, type: 'out', note: 'چک اول' },
    { id: '4', month: 6, amount: 30_000_000, type: 'out', note: 'چک دوم' },
    { id: '5', month: 12, amount: 50_000_000, type: 'out', note: 'تسویه نهایی' },
  ]);

  const rateRes = useMemo(
    () => solveRateFromPayment(loanPrincipal, monthlyPayment, count, interval, upfrontExtra),
    [loanPrincipal, monthlyPayment, count, interval, upfrontExtra]
  );

  const buyFinanced = Math.max(0, cashPrice - downPayment);
  const buyRes = useMemo(
    () => solveRateFromPayment(buyFinanced, buyPayment, buyCount, buyInterval, 0),
    [buyFinanced, buyPayment, buyCount, buyInterval]
  );

  const maxLoanAmt = useMemo(
    () => solveLoanFromPayment(budgetPayment, budgetRate, budgetCount, 1, budgetMethod),
    [budgetPayment, budgetRate, budgetCount, budgetMethod]
  );

  const neededCount = useMemo(
    () => solveInstallmentCount(countSolverPrincipal, countSolverPayment, countSolverRate, 1),
    [countSolverPrincipal, countSolverPayment, countSolverRate]
  );

  const customRes = useMemo(() => solveCustomCashFlowIRR(cfItems), [cfItems]);

  const addCfRow = () => {
    const lastMonth = cfItems.length > 0 ? Math.max(...cfItems.map((i) => i.month)) : 0;
    setCfItems([
      ...cfItems,
      {
        id: String(Date.now()),
        month: lastMonth + 1,
        amount: 10_000_000,
        type: 'out',
        note: 'پرداخت جدید',
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 max-w-full overflow-x-auto clean-scroll sm:w-fit">
        {(
          [
            { id: 'find_rate', label: 'کشف نرخ سود از قسط' },
            { id: 'installment_buy', label: 'خرید نقدی یا اقساطی؟' },
            { id: 'max_loan', label: 'حداکثر وام با توان قسط' },
            { id: 'custom_cf', label: 'چک و اقساط نامنظم' },
          ] as { id: SubMode; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubMode(tab.id)}
            className={`px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
              subMode === tab.id
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subMode === 'find_rate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                کشف نرخ سود واقعی از روی مبلغ قسط
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                اگر بانک یا فروشنده فقط مبلغ قسط و تعداد اقساط را به شما گفته، اینجا دقیقاً محاسبه کنید چه درصدی سود می‌گیرند.
              </p>
            </div>
            <MoneyInput
              label="مبلغ اسمی وام"
              value={loanPrincipal}
              onChange={setLoanPrincipal}
              unit={unit}
              digits={digits}
            />
            <MoneyInput
              label="هزینه اولیه / خرید امتیاز / کارمزد کسرشده (اختیاری)"
              value={upfrontExtra}
              onChange={setUpfrontExtra}
              unit={unit}
              digits={digits}
            />
            <MoneyInput
              label="مبلغ هر قسط"
              value={monthlyPayment}
              onChange={setMonthlyPayment}
              unit={unit}
              digits={digits}
            />
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  تعداد اقساط
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={formatDigits(count, digits)}
                  onChange={(e) =>
                    setCount(Math.max(1, Math.min(600, parseNumericInput(e.target.value))))
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  فاصله اقساط (ماه)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={formatDigits(interval, digits)}
                  onChange={(e) =>
                    setIntervalMonths(Math.max(1, Math.min(24, parseNumericInput(e.target.value))))
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                نرخ سود واقعی کشف‌شده (APR معادل بانک مرکزی)
              </p>
              {rateRes.valid ? (
                <>
                  <p className="text-5xl font-extrabold text-teal-700 dark:text-teal-400 tabular-nums">
                    {formatPercent(rateRes.apr, digits, 2)}
                  </p>
                  {rateRes.multipleRoots && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                      هشدار: برای این جریان نقدی بیش از یک ریشه ریاضی وجود دارد؛ اولین نرخ غیرمنفی نمایش داده شده است.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-base font-semibold text-rose-600">
                  مجموع اقساط از مبلغ خالص دریافتی کمتر است یا هزینه اولیه بیش از حد است.
                </p>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400">
                بر اساس خالص دریافتی{' '}
                <strong className="tabular-nums">
                  {formatMoney(Math.max(0, loanPrincipal - upfrontExtra), unit, digits, true)}
                </strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-5 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">نرخ مؤثر سالانه (EAR)</p>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {rateRes.valid ? formatPercent(rateRes.ear, digits, 2) : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">نرخ ساده (فرمول قدیم)</p>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {rateRes.valid ? formatPercent(rateRes.simpleRate, digits, 2) : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">نرخ سود ماهانه</p>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {rateRes.valid ? formatPercent(rateRes.monthlyRate, digits, 2) : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">جمع کل سود پرداختی</p>
                <p className="text-xl font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
                  {formatMoney(Math.max(0, rateRes.totalInterest), unit, digits)}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              مجموع پرداختی شما:{' '}
              <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
                {formatMoney(rateRes.totalPaid, unit, digits, true)}
              </strong>{' '}
              طی {formatDigits(count * interval, digits)} ماه.
            </div>
          </div>
        </div>
      )}

      {subMode === 'installment_buy' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                تحلیل خرید اقساطی یا لیزینگ در برابر خرید نقدی
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                بسیاری از فروشندگان نرخ «سود ماهانه ۳٪» را ساده محاسبه می‌کنند که در عمل بسیار بالاتر است! نرخ واقعی را ببینید.
              </p>
            </div>
            <MoneyInput
              label="قیمت نقدی کالا / خودرو"
              value={cashPrice}
              onChange={setCashPrice}
              unit={unit}
              digits={digits}
            />
            <MoneyInput
              label="پیش‌پرداخت"
              value={downPayment}
              onChange={setDownPayment}
              unit={unit}
              digits={digits}
            />
            <MoneyInput
              label="مبلغ هر قسط / چک"
              value={buyPayment}
              onChange={setBuyPayment}
              unit={unit}
              digits={digits}
            />
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  تعداد اقساط / چک‌ها
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={formatDigits(buyCount, digits)}
                  onChange={(e) =>
                    setBuyCount(Math.max(1, Math.min(600, parseNumericInput(e.target.value))))
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  فاصله هر قسط / چک (ماه)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={formatDigits(buyInterval, digits)}
                  onChange={(e) =>
                    setBuyInterval(Math.max(1, Math.min(24, parseNumericInput(e.target.value))))
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                نرخ سود واقعی سالانه این خرید اقساطی (APR)
              </p>
              {buyRes.valid ? (
                <p className="text-5xl font-extrabold text-amber-700 dark:text-amber-400 tabular-nums mt-1.5">
                  {formatPercent(buyRes.apr, digits, 2)}
                </p>
              ) : (
                <p className="text-base font-semibold text-rose-600 mt-2 leading-relaxed">
                  {downPayment >= cashPrice
                    ? 'پیش‌پرداخت برابر یا بیشتر از قیمت نقدی است؛ مبلغی تأمین مالی نشده است.'
                    : buyPayment * buyCount < buyFinanced
                    ? 'مجموع اقساط از مبلغ تأمین‌مالی‌شده کمتر است و نرخ مثبت تعریف نمی‌شود.'
                    : 'نرخ معتبری برای این ترکیب محاسبه نشد.'}
                </p>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                معادل ماهانه{' '}
                <strong className="tabular-nums">
                  {buyRes.valid ? formatPercent(buyRes.monthlyRate, digits, 2) : '—'}
                </strong>{' '}
                روی مانده بدهی واقعی
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-5 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">قیمت نهایی خرید اقساطی</p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {formatMoney(downPayment + buyPayment * buyCount, unit, digits)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">مازاد قیمت نسبت به نقدی</p>
                <p className="text-lg font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">
                  {formatMoney(downPayment + buyPayment * buyCount - cashPrice, unit, digits)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">مبلغ واقعی تأمین‌مالی‌شده</p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {formatMoney(buyFinanced, unit, digits)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">نرخ مؤثر سالانه (EAR)</p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {buyRes.valid ? formatPercent(buyRes.ear, digits, 2) : '—'}
                </p>
              </div>
            </div>

            <p className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              نکته: اگر نرخ سود مؤثر این خرید اقساطی از سود سپرده بانکی یا بازدهی سرمایه شما کمتر است، خرید اقساطی به‌صرفه‌تر از نقدی است؛ در غیر این صورت اگر امکانش هست نقدی بخرید یا وام ارزان‌تر بگیرید.
            </p>
          </div>
        </div>
      )}

      {subMode === 'max_loan' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              حداکثر مبلغ وام بر اساس توان پرداخت قسط
            </h2>
            <MoneyInput
              label="حداکثر قسط ماهانه‌ای که می‌توانید بپردازید"
              value={budgetPayment}
              onChange={setBudgetPayment}
              unit={unit}
              digits={digits}
            />
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  نرخ سود سالانه (٪)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  value={formatDigits(budgetRate, digits)}
                  onChange={(e) => setBudgetRate(parseNumericInput(e.target.value, true))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  مدت بازپرداخت (ماه)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={formatDigits(budgetCount, digits)}
                  onChange={(e) =>
                    setBudgetCount(Math.max(1, Math.min(600, parseNumericInput(e.target.value))))
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setBudgetMethod('annuity')}
                className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  budgetMethod === 'annuity'
                    ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                فرمول جدید بانک مرکزی
              </button>
              <button
                type="button"
                onClick={() => setBudgetMethod('simple')}
                className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  budgetMethod === 'simple'
                    ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                فرمول قدیم (ساده)
              </button>
            </div>
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">حداکثر مبلغ وام قابل دریافت:</p>
              <p className="text-3xl font-extrabold text-teal-700 dark:text-teal-400 tabular-nums mt-1">
                {formatMoney(maxLoanAmt, unit, digits, true)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                جمع کل بازپرداخت: {formatMoney(budgetPayment * budgetCount, unit, digits, true)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              محاسبه تعداد اقساط مورد نیاز برای تسویه
            </h2>
            <MoneyInput
              label="مبلغ وام"
              value={countSolverPrincipal}
              onChange={setCountSolverPrincipal}
              unit={unit}
              digits={digits}
            />
            <MoneyInput
              label="مبلغ قسط ماهانه مدنظر شما"
              value={countSolverPayment}
              onChange={setCountSolverPayment}
              unit={unit}
              digits={digits}
            />
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                نرخ سود سالانه (٪)
              </label>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={formatDigits(countSolverRate, digits)}
                onChange={(e) => setCountSolverRate(parseNumericInput(e.target.value, true))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 px-3 text-right text-sm font-semibold tabular-nums focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              {neededCount.feasible ? (
                <>
                  <p className="text-xs text-slate-500 dark:text-slate-400">تعداد اقساط لازم:</p>
                  <p className="text-3xl font-extrabold text-teal-700 dark:text-teal-400 tabular-nums mt-1">
                    {formatDigits(neededCount.count, digits)} ماه
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    معادل {formatDigits((neededCount.count / 12).toFixed(1), digits)} سال
                  </p>
                </>
              ) : (
                <p className="text-sm font-semibold text-rose-600">
                  این قسط حتی سود ماهانه وام را هم پوشش نمی‌دهد! حداقل قسط باید بیشتر از{' '}
                  <span className="tabular-nums">
                    {formatMoney(neededCount.minPayment, unit, digits, true)}
                  </span>{' '}
                  باشد.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {subMode === 'custom_cf' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  محاسبه نرخ سود جریان نقدی و چک‌های نامنظم
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  هر دریافت یا پرداخت (امتیاز، پیش‌پرداخت، چک ۳ماهه، تسویه آخر و...) را با شماره ماه ثبت کنید.
                </p>
              </div>
              <button
                type="button"
                onClick={addCfRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                افزودن ردیف
              </button>
            </div>
            <div className="overflow-x-auto clean-scroll">
              <table className="w-full text-right border-collapse min-w-[560px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-2.5 px-3">ماه</th>
                    <th className="py-2.5 px-3">نوع</th>
                    <th className="py-2.5 px-3">مبلغ ({unit === 'toman' ? 'تومان' : 'ریال'})</th>
                    <th className="py-2.5 px-3">شرح</th>
                    <th className="py-2.5 px-3 w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {cfItems.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 px-3 w-20">
                        <input
                          type="text"
                          inputMode="numeric"
                          dir="ltr"
                          value={formatDigits(item.month, digits)}
                          onChange={(e) => {
                            const val = Math.max(
                              0,
                              Math.min(600, parseNumericInput(e.target.value))
                            );
                            setCfItems((prev) =>
                              prev.map((x) => (x.id === item.id ? { ...x, month: val } : x))
                            );
                          }}
                          className="w-16 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-1 px-2 text-center tabular-nums"
                        />
                      </td>
                      <td className="py-2 px-3 w-32">
                        <select
                          value={item.type}
                          onChange={(e) =>
                            setCfItems((prev) =>
                              prev.map((x) =>
                                x.id === item.id
                                  ? { ...x, type: e.target.value as 'in' | 'out' }
                                  : x
                              )
                            )
                          }
                          className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-1 px-2 text-xs"
                        >
                          <option value="in">دریافتی (+)</option>
                          <option value="out">پرداختی (−)</option>
                        </select>
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          inputMode="numeric"
                          dir="ltr"
                          value={formatDigits(
                            Math.round(unit === 'rial' ? item.amount * 10 : item.amount)
                              .toString()
                              .replace(/\B(?=(\d{3})+(?!\d))/g, '٬'),
                            digits
                          )}
                          onChange={(e) => {
                            const parsed = parseNumericInput(e.target.value);
                            const toman = unit === 'rial' ? parsed / 10 : parsed;
                            setCfItems((prev) =>
                              prev.map((x) => (x.id === item.id ? { ...x, amount: toman } : x))
                            );
                          }}
                          className="w-36 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-1 px-2 text-right tabular-nums"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={item.note}
                          onChange={(e) =>
                            setCfItems((prev) =>
                              prev.map((x) => (x.id === item.id ? { ...x, note: e.target.value } : x))
                            )
                          }
                          className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-1 px-2"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <button
                          type="button"
                          onClick={() => setCfItems((prev) => prev.filter((x) => x.id !== item.id))}
                          className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                          title="حذف ردیف"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">نرخ واقعی داخلی (IRR → APR)</p>
              {customRes.valid ? (
                <>
                  <p className="text-4xl font-extrabold text-teal-700 dark:text-teal-400 tabular-nums mt-1">
                    {formatPercent(customRes.apr, digits, 2)}
                  </p>
                  {customRes.multipleRoots && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 mt-2 leading-relaxed">
                      هشدار: به دلیل تغییر علامت‌های چندگانه در جدول، بیش از یک نرخ ریاضی وجود دارد؛ اولین نرخ غیرمنفی نمایش داده شده است.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm font-semibold text-rose-600 mt-2 leading-relaxed">
                  {customRes.reason === 'no_sign_change'
                    ? 'حداقل یک دریافتی و یک پرداختی با مبالغ مثبت وارد کنید.'
                    : 'نرخ بازده داخلی یکتا برای این جدول محاسبه نشد.'}
                </p>
              )}
            </div>
            <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800 text-sm tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">نرخ مؤثر سالانه (EAR)</span>
                <strong>{customRes.valid ? formatPercent(customRes.ear, digits, 2) : '—'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">نرخ ماهانه</span>
                <strong>
                  {customRes.valid ? formatPercent(customRes.monthlyIRR, digits, 2) : '—'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">خالص هزینه / سود کل</span>
                <strong className="text-amber-700 dark:text-amber-400">
                  {formatMoney(Math.abs(customRes.netTotal), unit, digits, true)}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

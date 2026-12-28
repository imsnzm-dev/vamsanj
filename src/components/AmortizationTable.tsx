import React, { useMemo, useState } from 'react';
import { Download, Printer, Search } from 'lucide-react';
import {
  CurrencyUnit,
  DigitMode,
  exportToCsv,
  formatDigits,
  formatJalaliMonth,
  formatMoney,
} from '../utils/formatters';
import { LoanResult, ScheduleRow } from '../utils/loanMath';

interface AmortizationTableProps {
  result: LoanResult;
  unit: CurrencyUnit;
  digits: DigitMode;
  loanTitle?: string;
}

export const AmortizationTable: React.FC<AmortizationTableProps> = ({
  result,
  unit,
  digits,
  loanTitle = 'وام',
}) => {
  const [viewMode, setViewMode] = useState<'monthly' | 'yearly'>('monthly');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const yearlyRows = useMemo(() => {
    const groups = new Map<
      number,
      {
        yearNum: number;
        jalaliYear: number;
        payment: number;
        principal: number;
        interest: number;
        fee: number;
        cumulativePaid: number;
        remainingBalance: number;
        installments: number;
      }
    >();
    for (const row of result.schedule) {
      const yearNum = Math.ceil(Math.max(1, row.monthNumber) / 12);
      const existing = groups.get(yearNum);
      if (!existing) {
        groups.set(yearNum, {
          yearNum,
          jalaliYear: row.jalaliYear,
          payment: row.payment,
          principal: row.principal,
          interest: row.interest,
          fee: row.fee,
          cumulativePaid: row.cumulativePaid,
          remainingBalance: row.remainingBalance,
          installments: row.isGrace ? 0 : 1,
        });
      } else {
        existing.payment += row.payment;
        existing.principal += row.principal;
        existing.interest += row.interest;
        existing.fee += row.fee;
        existing.cumulativePaid = row.cumulativePaid;
        existing.remainingBalance = row.remainingBalance;
        if (!row.isGrace) existing.installments += 1;
      }
    }
    return Array.from(groups.values());
  }, [result.schedule]);

  const filteredMonthly = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return result.schedule;
    const normalized = q.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
    return result.schedule.filter((r) => {
      const monthStr = formatJalaliMonth(r.jalaliYear, r.jalaliMonth, 'fa');
      return (
        String(r.index) === normalized ||
        String(r.monthNumber) === normalized ||
        monthStr.includes(q) ||
        r.label.includes(q)
      );
    });
  }, [result.schedule, searchQuery]);

  const visibleMonthly: ScheduleRow[] = showAll
    ? filteredMonthly
    : filteredMonthly.slice(0, 24);

  const handleExportCsv = () => {
    const unitLabel = unit === 'toman' ? 'تومان' : 'ریال';
    const scale = unit === 'rial' ? 10 : 1;
    const headers = [
      'شماره قسط',
      'ماه از شروع',
      'تاریخ تقریبی',
      'نوع ردیف',
      `مبلغ قسط (${unitLabel})`,
      `سهم اصل (${unitLabel})`,
      `سهم سود/کارمزد (${unitLabel})`,
      `کارمزد جانبی (${unitLabel})`,
      `جمع پرداختی تاکنون (${unitLabel})`,
      `مانده بدهی (${unitLabel})`,
    ];
    const rows = result.schedule.map((r) => [
      r.isGrace ? 'تنفس' : r.index,
      r.monthNumber,
      formatJalaliMonth(r.jalaliYear, r.jalaliMonth, 'fa'),
      r.label,
      Math.round(r.payment * scale),
      Math.round(r.principal * scale),
      Math.round(r.interest * scale),
      Math.round(r.fee * scale),
      Math.round(r.cumulativePaid * scale),
      Math.round(r.remainingBalance * scale),
    ]);
    exportToCsv(`jadval-aghsat-${loanTitle.replace(/\s+/g, '-')}.csv`, headers, rows);
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden print-full">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            جدول بازپرداخت اقساط
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {formatDigits(result.schedule.length, digits)} ردیف · مبالغ به{' '}
            {unit === 'toman' ? 'تومان' : 'ریال'} · تاریخ‌ها بر اساس تقویم شمسی از امروز
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('monthly')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'monthly'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              ماهانه
            </button>
            <button
              type="button"
              onClick={() => setViewMode('yearly')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'yearly'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              خلاصه سالانه
            </button>
          </div>

          {viewMode === 'monthly' && (
            <div className="relative w-full sm:w-auto">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجوی قسط یا ماه..."
                className="w-full sm:w-40 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-1.5 pr-8 pl-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            خروجی اکسل
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            چاپ
          </button>
        </div>
      </div>

      <div className="overflow-x-auto clean-scroll">
        {viewMode === 'monthly' ? (
          <table className="w-full text-right border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4 w-16">ردیف</th>
                <th className="py-3 px-4">سررسید</th>
                <th className="py-3 px-4">شرح</th>
                <th className="py-3 px-4">مبلغ قسط</th>
                <th className="py-3 px-4">سهم اصل</th>
                <th className="py-3 px-4">سود / کارمزد</th>
                {result.totalMonthlyFees > 0 && <th className="py-3 px-4">هزینه ماهانه</th>}
                <th className="py-3 px-4">پرداختی تاکنون</th>
                <th className="py-3 px-4">مانده بدهی</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs tabular-nums">
              {visibleMonthly.map((row, idx) => (
                <tr
                  key={`${row.monthNumber}-${idx}`}
                  className={`transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                    row.isGrace
                      ? 'bg-amber-50/50 dark:bg-amber-950/20'
                      : row.principal === 0 && row.interest > 0
                      ? 'bg-sky-50/50 dark:bg-sky-950/20'
                      : ''
                  }`}
                >
                  <td className="py-2.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                    {row.isGrace ? '—' : formatDigits(row.index, digits)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {formatJalaliMonth(row.jalaliYear, row.jalaliMonth, digits)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {formatDigits(row.label, digits)}
                  </td>
                  <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                    {formatMoney(row.payment, unit, digits)}
                  </td>
                  <td className="py-2.5 px-4 text-teal-700 dark:text-teal-400">
                    {formatMoney(row.principal, unit, digits)}
                  </td>
                  <td className="py-2.5 px-4 text-amber-700 dark:text-amber-400">
                    {formatMoney(row.interest, unit, digits)}
                  </td>
                  {result.totalMonthlyFees > 0 && (
                    <td className="py-2.5 px-4 text-rose-600 dark:text-rose-400">
                      {formatMoney(row.fee, unit, digits)}
                    </td>
                  )}
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                    {formatMoney(row.cumulativePaid, unit, digits)}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-800 dark:text-slate-200">
                    {formatMoney(row.remainingBalance, unit, digits)}
                  </td>
                </tr>
              ))}
              {visibleMonthly.length === 0 && (
                <tr>
                  <td
                    colSpan={result.totalMonthlyFees > 0 ? 9 : 8}
                    className="py-8 text-center text-slate-400"
                  >
                    ردیفی با این جستجو پیدا نشد.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                <td colSpan={3} className="py-3 px-4">
                  جمع اقساط (بدون هزینه‌های اولیه امتیاز و پرونده)
                </td>
                <td className="py-3 px-4">{formatMoney(result.totalPaidInstallments, unit, digits)}</td>
                <td className="py-3 px-4 text-teal-700 dark:text-teal-400">
                  {formatMoney(result.effectivePrincipalAfterGrace, unit, digits)}
                </td>
                <td className="py-3 px-4 text-amber-700 dark:text-amber-400">
                  {formatMoney(result.totalInterestBank, unit, digits)}
                </td>
                {result.totalMonthlyFees > 0 && (
                  <td className="py-3 px-4 text-rose-600 dark:text-rose-400">
                    {formatMoney(result.totalMonthlyFees, unit, digits)}
                  </td>
                )}
                <td className="py-3 px-4">—</td>
                <td className="py-3 px-4">{formatDigits(0, digits)}</td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <table className="w-full text-right border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">سال بازپرداخت</th>
                <th className="py-3 px-4">سال شمسی</th>
                <th className="py-3 px-4">تعداد اقساط</th>
                <th className="py-3 px-4">جمع پرداختی سال</th>
                <th className="py-3 px-4">اصل مستهلک‌شده</th>
                <th className="py-3 px-4">سود / کارمزد سال</th>
                <th className="py-3 px-4">مانده پایان سال</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs tabular-nums">
              {yearlyRows.map((yr) => (
                <tr
                  key={yr.yearNum}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-2.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                    سال {formatDigits(yr.yearNum, digits)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                    {formatDigits(yr.jalaliYear, digits)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                    {formatDigits(yr.installments, digits)}
                  </td>
                  <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                    {formatMoney(yr.payment, unit, digits)}
                  </td>
                  <td className="py-2.5 px-4 text-teal-700 dark:text-teal-400">
                    {formatMoney(yr.principal, unit, digits)}
                  </td>
                  <td className="py-2.5 px-4 text-amber-700 dark:text-amber-400">
                    {formatMoney(yr.interest, unit, digits)}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-800 dark:text-slate-200">
                    {formatMoney(yr.remainingBalance, unit, digits)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {viewMode === 'monthly' && filteredMonthly.length > 24 && (
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center no-print">
          <button
            type="button"
            onClick={() => setShowAll((s) => !s)}
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
          >
            {showAll
              ? 'نمایش ۲۴ قسط اول'
              : `نمایش کامل همه ${formatDigits(filteredMonthly.length, digits)} ردیف`}
          </button>
        </div>
      )}
    </section>
  );
};

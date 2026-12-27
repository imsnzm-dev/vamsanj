import React from 'react';
import {
  CurrencyUnit,
  DigitMode,
  formatDigits,
  numberToPersianWords,
  parseNumericInput,
} from '../utils/formatters';

interface MoneyInputProps {
  label: string;
  value: number; // Always stored internally in Toman
  onChange: (valueInToman: number) => void;
  unit: CurrencyUnit;
  digits: DigitMode;
  hint?: string;
  showWords?: boolean;
  quickValues?: { label: string; value: number }[];
  min?: number;
  max?: number;
  sliderStep?: number;
  showSlider?: boolean;
  placeholder?: string;
  id?: string;
}

export const MoneyInput: React.FC<MoneyInputProps> = ({
  label,
  value,
  onChange,
  unit,
  digits,
  hint,
  showWords = true,
  quickValues,
  min = 0,
  max,
  sliderStep,
  showSlider = false,
  placeholder = '۰',
  id,
}) => {
  const scaledValue = unit === 'rial' ? Math.round(value * 10) : Math.round(value);
  const formattedDisplay =
    scaledValue === 0
      ? ''
      : formatDigits(scaledValue.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '٬'), digits);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const parsedScaled = parseNumericInput(e.target.value, false);
    const tomanVal = unit === 'rial' ? parsedScaled / 10 : parsedScaled;
    onChange(Math.max(0, tomanVal));
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <label
          htmlFor={id}
          className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100"
        >
          {label}
        </label>
        {hint && (
          <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">{hint}</span>
        )}
      </div>

      <div className="relative flex items-center">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          value={formattedDisplay}
          onChange={handleTextChange}
          placeholder={placeholder}
          dir="ltr"
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2.5 pr-3.5 pl-16 text-right text-base font-semibold text-slate-900 dark:text-slate-50 tabular-nums placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15 dark:focus:border-teal-400 dark:focus:ring-teal-400/20 transition-colors"
        />
        <span className="pointer-events-none absolute left-3 text-xs font-medium text-slate-500 dark:text-slate-400 select-none">
          {unit === 'toman' ? 'تومان' : 'ریال'}
        </span>
      </div>

      {showSlider && max !== undefined && (
        <input
          type="range"
          min={min}
          max={max}
          step={sliderStep ?? Math.max(1, Math.round((max - min) / 100))}
          value={Math.min(max, Math.max(min, value))}
          onChange={(e) => onChange(Number(e.target.value))}
          className="bank-slider w-full mt-1"
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 min-h-[18px]">
        {showWords && (
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {numberToPersianWords(value, unit)}
          </p>
        )}
        {quickValues && quickValues.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {quickValues.map((qv) => (
              <button
                key={qv.label}
                type="button"
                onClick={() => onChange(qv.value)}
                className="px-2 py-0.5 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-600 hover:text-teal-700 dark:hover:border-teal-400 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {formatDigits(qv.label, digits)}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

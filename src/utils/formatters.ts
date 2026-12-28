export type CurrencyUnit = 'toman' | 'rial';
export type DigitMode = 'fa' | 'en';

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

export function toEnglishDigits(input: string): string {
  let out = input;
  for (let i = 0; i < 10; i++) {
    out = out
      .replace(new RegExp(FA_DIGITS[i], 'g'), String(i))
      .replace(new RegExp(AR_DIGITS[i], 'g'), String(i));
  }
  return out;
}

export function formatDigits(input: string | number, mode: DigitMode): string {
  return mode === 'fa' ? toPersianDigits(input) : String(input);
}

/**
 * Formats an amount stored internally in Toman according to the selected currency unit.
 */
export function formatMoney(
  amountInToman: number,
  unit: CurrencyUnit = 'toman',
  digits: DigitMode = 'fa',
  showUnit = false
): string {
  if (!Number.isFinite(amountInToman)) return digits === 'fa' ? '۰' : '0';
  const scaled = unit === 'rial' ? amountInToman * 10 : amountInToman;
  const rounded = Math.round(scaled);
  const sign = rounded < 0 ? '−' : '';
  const absStr = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  const formatted = sign + (digits === 'fa' ? toPersianDigits(absStr) : absStr.replace(/٬/g, ','));
  if (!showUnit) return formatted;
  return `${formatted} ${unit === 'toman' ? 'تومان' : 'ریال'}`;
}

export function formatCompactMoney(
  amountInToman: number,
  unit: CurrencyUnit = 'toman',
  digits: DigitMode = 'fa'
): string {
  if (!Number.isFinite(amountInToman)) return digits === 'fa' ? '۰' : '0';
  const scaled = Math.abs(unit === 'rial' ? amountInToman * 10 : amountInToman);
  const sign = amountInToman < 0 ? '−' : '';
  let val = '';
  if (scaled >= 1_000_000_000) {
    val = `${(scaled / 1_000_000_000).toFixed(scaled % 1_000_000_000 === 0 ? 0 : 2)} م.د`;
  } else if (scaled >= 1_000_000) {
    val = `${(scaled / 1_000_000).toFixed(scaled % 1_000_000 === 0 ? 0 : 1)} م`;
  } else if (scaled >= 1_000) {
    val = `${Math.round(scaled / 1_000)} هـ`;
  } else {
    val = `${Math.round(scaled)}`;
  }
  const clean = sign + val.replace(/\.0(?=\s)/, '');
  return digits === 'fa' ? toPersianDigits(clean) : clean;
}

export function formatPercent(
  value: number,
  digits: DigitMode = 'fa',
  decimals = 2
): string {
  if (!Number.isFinite(value)) return '—';
  const fixed = value.toFixed(decimals);
  const trimmed = fixed.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
  return `${digits === 'fa' ? toPersianDigits(trimmed) : trimmed}٪`;
}

export function formatNumber(
  value: number,
  digits: DigitMode = 'fa',
  decimals = 0
): string {
  if (!Number.isFinite(value)) return '—';
  const fixed = decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
  const [intPart, decPart] = fixed.split('.');
  const withSep = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, digits === 'fa' ? '٬' : ',');
  const combined = decPart ? `${withSep}.${decPart}` : withSep;
  return digits === 'fa' ? toPersianDigits(combined) : combined;
}

/**
 * Parses a Persian/English comma-formatted numeric string into a clean number.
 */
export function parseNumericInput(raw: string, allowDecimal = false): number {
  const en = toEnglishDigits(raw).replace(/[٬,\s]/g, '');
  if (allowDecimal) {
    const cleaned = en.replace(/[^\d.]/g, '');
    const parts = cleaned.split('.');
    const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
    const num = parseFloat(normalized);
    return Number.isFinite(num) ? num : 0;
  }
  const cleaned = en.replace(/[^\d]/g, '');
  const num = parseInt(cleaned, 10);
  return Number.isFinite(num) ? num : 0;
}

const ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const TEENS = [
  'ده',
  'یازده',
  'دوازده',
  'سیزده',
  'چهارده',
  'پانزده',
  'شانزده',
  'هفده',
  'هجده',
  'نوزده',
];
const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const HUNDREDS = [
  '',
  'یکصد',
  'دویست',
  'سیصد',
  'چهارصد',
  'پانصد',
  'ششصد',
  'هفتصد',
  'هشتصد',
  'نهصد',
];
const SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'هزار میلیارد', 'میلیون میلیارد'];

function threeDigitToPersian(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h > 0) parts.push(HUNDREDS[h]);
  if (rem >= 10 && rem < 20) {
    parts.push(TEENS[rem - 10]);
  } else {
    const t = Math.floor(rem / 10);
    const o = rem % 10;
    if (t > 0) parts.push(TENS[t]);
    if (o > 0) parts.push(ONES[o]);
  }
  return parts.join(' و ');
}

export function numberToPersianWords(
  amountInToman: number,
  unit: CurrencyUnit = 'toman'
): string {
  const scaled = Math.round(Math.abs(unit === 'rial' ? amountInToman * 10 : amountInToman));
  const unitLabel = unit === 'toman' ? 'تومان' : 'ریال';
  if (scaled === 0) return `صفر ${unitLabel}`;

  const chunks: string[] = [];
  let num = scaled;
  let scaleIdx = 0;

  while (num > 0 && scaleIdx < SCALES.length) {
    const chunk = num % 1000;
    if (chunk > 0) {
      const words = threeDigitToPersian(chunk);
      chunks.unshift(SCALES[scaleIdx] ? `${words} ${SCALES[scaleIdx]}` : words);
    }
    num = Math.floor(num / 1000);
    scaleIdx++;
  }

  const prefix = amountInToman < 0 ? 'منفی ' : '';
  return `${prefix}${chunks.join(' و ')} ${unitLabel}`;
}

/**
 * Accurate Gregorian to Jalali (Solar Hijri) converter (standard Borkowski-style algorithm)
 */
export function gregorianToJalali(gy: number, gm: number, gd: number): [number, number, number] {
  const gDM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy: number;
  if (gy > 1600) {
    jy = 979;
    gy -= 1600;
  } else {
    jy = 0;
    gy -= 621;
  }
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) -
    80 +
    gd +
    gDM[gm - 1];
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return [jy, jm, jd];
}

export const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

export function getTodayJalali(): [number, number, number] {
  const now = new Date();
  return gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addMonthsToJalali(
  startYear: number,
  startMonth: number,
  monthsToAdd: number
): [number, number] {
  const total = (startYear * 12 + (startMonth - 1)) + monthsToAdd;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  return [year, month];
}

export function formatJalaliMonth(year: number, month: number, digits: DigitMode = 'fa'): string {
  const label = `${JALALI_MONTHS[month - 1] ?? ''} ${year}`;
  return digits === 'fa' ? toPersianDigits(label) : label;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number) => {
    const raw = String(cell ?? '');
    // Guard against spreadsheet formula injection on string cells
    const safe =
      typeof cell === 'string' && /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
      return `"${safe.replace(/"/g, '""')}"`;
    }
    return safe;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

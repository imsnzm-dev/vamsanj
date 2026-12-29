import React from 'react';
import {
  LoanPreset,
  PRESET_CATEGORIES,
  PRESET_PLATFORMS,
  PresetCategoryId,
} from '../utils/loanMath';

interface PresetPickerProps {
  activeCategory: PresetCategoryId;
  activePlatformId: string | null;
  activePresetId: string | null;
  onSelectCategory: (category: PresetCategoryId) => void;
  onSelectPlatform: (platformId: string) => void;
  onSelectPreset: (preset: LoanPreset, platformId: string, category: PresetCategoryId) => void;
}

export const PresetPicker: React.FC<PresetPickerProps> = ({
  activeCategory,
  activePlatformId,
  activePresetId,
  onSelectCategory,
  onSelectPlatform,
  onSelectPreset,
}) => {
  const platforms = PRESET_PLATFORMS.filter((p) => p.category === activeCategory);
  const activePlatform = platforms.find((p) => p.id === activePlatformId) ?? null;

  return (
    <section
      aria-label="انتخاب شاخه و پلتفرم"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3.5 no-print"
    >
      {/* Level 1: Main Branch (Right-aligned) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-start gap-2.5 sm:gap-3">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0">
          شاخه اصلی
        </span>
        <div
          role="tablist"
          aria-label="شاخه‌های اصلی تسهیلات"
          className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 w-full sm:w-auto sm:inline-flex overflow-x-auto clean-scroll"
        >
          {PRESET_CATEGORIES.map((cat) => {
            const selected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => onSelectCategory(cat.id)}
                className={`flex-1 sm:flex-initial px-2.5 sm:px-3.5 py-2 rounded-md text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  selected
                    ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Level 2: Sub-Branch (Platform / Bank) */}
      <div
        className={`flex items-center gap-2 overflow-x-auto clean-scroll rounded-xl transition-colors ${
          !activePlatform
            ? 'p-2 bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800/70'
            : 'pb-0.5'
        }`}
      >
        {!activePlatform && (
          <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300 whitespace-nowrap shrink-0 pl-1">
            {activeCategory === 'fintech' ? 'پلتفرم:' : 'نوع وام:'}
          </span>
        )}
        {platforms.map((platform) => {
          const selected = activePlatform?.id === platform.id;
          return (
            <button
              key={platform.id}
              type="button"
              onClick={() => onSelectPlatform(platform.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] border ${
                selected
                  ? 'border-teal-600 dark:border-teal-400 bg-teal-50/80 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-teal-400 dark:hover:border-teal-600'
              }`}
            >
              {platform.name}
            </button>
          );
        })}
      </div>

      {/* Level 3: Plan Variant (only shown when chosen platform has multiple plans) */}
      {activePlatform && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          {activePlatform.variants.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 clean-scroll sm:flex-wrap">
              <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                مدل طرح:
              </span>
              {activePlatform.variants.map((variant) => {
                const selected = activePresetId === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => onSelectPreset(variant, activePlatform.id, activeCategory)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[36px] ${
                      selected
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                    }`}
                  >
                    {variant.name}
                  </button>
                );
              })}
            </div>
          )}

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {activePlatform.note}{' '}
            <span className="text-slate-500 dark:text-slate-400">
              (نرخ‌ها و شرایط پیش‌فرض تخمینی و نیازمند بررسی با قرارداد یا بخشنامه رسمی هستند.)
            </span>
          </p>
        </div>
      )}
    </section>
  );
};

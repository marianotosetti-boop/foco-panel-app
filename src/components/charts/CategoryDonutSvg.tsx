import { useState } from 'react';
import type { CountryCode, ExpenseCategory } from '../../types/finance';
import { formatMoney } from '../../utils/formatters';

export interface DonutSlice {
  category: ExpenseCategory;
  label: string;
  amount: number;
  color: string;
}

interface CategoryDonutSvgProps {
  slices: DonutSlice[];
  country: CountryCode;
  privacyMode: boolean;
}

export default function CategoryDonutSvg({ slices, country, privacyMode }: CategoryDonutSvgProps) {
  const [selectedCat, setSelectedCat] = useState<string | null>(slices[0]?.category || null);
  const total = slices.reduce((s, d) => s + d.amount, 0);
  const blurCls = privacyMode ? 'blur-sm select-none' : '';

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  const activeSlice = slices.find((s) => s.category === selectedCat) || slices[0] || null;
  const activePct = activeSlice && total > 0 ? (activeSlice.amount / total) * 100 : 0;

  return (
    <div className="bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold text-[#0B1528] dark:text-white">
            Dona interactiva de gastos
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Toca una categoría para resaltar su peso
          </p>
        </div>
        <span className={`text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums ${blurCls}`}>
          {formatMoney(total, country)}
        </span>
      </div>

      {total <= 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
          No hay gastos registrados en este mes.
        </p>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative w-40 h-40 shrink-0">
            <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="transparent"
                stroke="currentColor"
                strokeWidth="20"
                className="text-slate-100 dark:text-slate-800"
              />
              {slices.map((sl) => {
                const pct = sl.amount / total;
                const dashLength = pct * circumference;
                const dashOffset = -cumulativePct * circumference;
                cumulativePct += pct;
                const isSelected = activeSlice?.category === sl.category;

                return (
                  <circle
                    key={sl.category}
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="transparent"
                    stroke={sl.color}
                    strokeWidth={isSelected ? 24 : 18}
                    strokeDasharray={`${dashLength} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    onClick={() => setSelectedCat(sl.category)}
                    onMouseEnter={() => setSelectedCat(sl.category)}
                    className="cursor-pointer transition-all duration-300"
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate max-w-full">
                {activeSlice?.label}
              </span>
              <strong className={`text-sm font-extrabold text-[#0B1528] dark:text-white tabular-nums ${blurCls}`}>
                {activePct.toFixed(1)}%
              </strong>
              <span className={`text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums ${blurCls}`}>
                {activeSlice ? formatMoney(activeSlice.amount, country) : ''}
              </span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-2">
            {slices.map((sl) => {
              const pct = (sl.amount / total) * 100;
              const isSelected = activeSlice?.category === sl.category;
              return (
                <button
                  key={sl.category}
                  type="button"
                  onClick={() => setSelectedCat(sl.category)}
                  className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-100 dark:bg-white/10 font-bold'
                      : 'hover:bg-slate-50 dark:hover:bg-white/5'
                  }`}
                >
                  <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200 truncate">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: sl.color }} />
                    <span className="truncate">{sl.label}</span>
                  </span>
                  <span className={`flex items-center gap-2 tabular-nums shrink-0 ${blurCls}`}>
                    <strong className="text-[#0B1528] dark:text-white">{formatMoney(sl.amount, country)}</strong>
                    <span className="text-slate-400 w-10 text-right">{pct.toFixed(0)}%</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import type { CountryCode } from '../../types/finance';
import { formatMoney } from '../../utils/formatters';

interface CashflowPoint {
  ym: string;
  label: string;
  income: number;
  expense: number;
}

interface CashflowSvgChartProps {
  data: CashflowPoint[];
  country: CountryCode;
  privacyMode: boolean;
}

export default function CashflowSvgChart({ data, country, privacyMode }: CashflowSvgChartProps) {
  const [activeIdx, setActiveIdx] = useState<number>(data.length - 1);
  const maxVal = Math.max(...data.flatMap((d) => [d.income, d.expense]), 1);
  const active = data[activeIdx] || data[data.length - 1];
  const blurCls = privacyMode ? 'blur-sm select-none' : '';

  const chartHeight = 140;
  const chartWidth = 360;
  const groupW = chartWidth / Math.max(1, data.length);

  return (
    <div className="bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold text-[#0B1528] dark:text-white">
            Flujo Mensual (últimos 6 meses)
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Toca una barra para ver el balance neto
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Ingresos
          </span>
          <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" /> Gastos
          </span>
        </div>
      </div>

      {/* Tooltip Banner */}
      {active && (
        <div className="px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-extrabold text-[#0B1528] dark:text-white">{active.label} ({active.ym})</span>
          <div className={`flex flex-wrap items-center gap-3 tabular-nums ${blurCls}`}>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              +{formatMoney(active.income, country)}
            </span>
            <span className="text-amber-600 dark:text-amber-400 font-bold">
              -{formatMoney(active.expense, country)}
            </span>
            <span className="font-extrabold text-[#0B1528] dark:text-white">
              Neto: {formatMoney(active.income - active.expense, country)}
            </span>
          </div>
        </div>
      )}

      {/* Responsive SVG */}
      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight + 28}`}
        className="w-full h-44 overflow-visible"
        role="img"
        aria-label="Gráfico de barras de ingresos y gastos de los últimos 6 meses"
      >
        {[0.25, 0.5, 0.75, 1].map((frac) => (
          <line
            key={frac}
            x1={0}
            x2={chartWidth}
            y1={chartHeight * (1 - frac)}
            y2={chartHeight * (1 - frac)}
            stroke="currentColor"
            className="text-slate-100 dark:text-slate-800"
            strokeWidth="1"
          />
        ))}

        {data.map((pt, idx) => {
          const xCenter = idx * groupW + groupW / 2;
          const incH = Math.max(4, (pt.income / maxVal) * (chartHeight - 10));
          const expH = Math.max(4, (pt.expense / maxVal) * (chartHeight - 10));
          const isSelected = idx === activeIdx;

          return (
            <g
              key={pt.ym}
              className="cursor-pointer"
              onClick={() => setActiveIdx(idx)}
              onMouseEnter={() => setActiveIdx(idx)}
            >
              {isSelected && (
                <rect
                  x={xCenter - 22}
                  y={0}
                  width={44}
                  height={chartHeight + 22}
                  rx={10}
                  className="fill-slate-100/70 dark:fill-white/5"
                />
              )}
              <rect
                x={xCenter - 14}
                y={chartHeight - incH}
                width={12}
                height={incH}
                rx={4}
                fill="#10B981"
                opacity={isSelected ? 1 : 0.75}
                className="transition-all duration-300"
              />
              <rect
                x={xCenter + 2}
                y={chartHeight - expH}
                width={12}
                height={expH}
                rx={4}
                fill="#F59E0B"
                opacity={isSelected ? 1 : 0.75}
                className="transition-all duration-300"
              />
              <text
                x={xCenter}
                y={chartHeight + 16}
                textAnchor="middle"
                className={`text-[10px] font-bold ${
                  isSelected
                    ? 'fill-[#0B1528] dark:fill-white'
                    : 'fill-slate-400 dark:fill-slate-500'
                }`}
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

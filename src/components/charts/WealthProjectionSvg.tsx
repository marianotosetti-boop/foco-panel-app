import { useMemo, useState } from 'react';
import type { CountryCode } from '../../types/finance';
import { formatMoney } from '../../utils/formatters';
import { projectWealthCurve } from '../../utils/projections';

interface WealthProjectionSvgProps {
  initialLiquid: number;
  monthlySavings: number;
  country: CountryCode;
  privacyMode: boolean;
}

export default function WealthProjectionSvg({
  initialLiquid,
  monthlySavings,
  country,
  privacyMode,
}: WealthProjectionSvgProps) {
  const [horizonYears, setHorizonYears] = useState(10);
  const [annualReturnPct, setAnnualReturnPct] = useState(9.5);
  const [activeYear, setActiveYear] = useState<number | null>(null);

  const points = useMemo(
    () => projectWealthCurve(initialLiquid, monthlySavings, annualReturnPct, horizonYears),
    [initialLiquid, monthlySavings, annualReturnPct, horizonYears]
  );

  const maxVal = Math.max(...points.map((p) => p.invested), 1);
  const last = points[points.length - 1];
  const selected = points.find((p) => p.year === activeYear) || last;
  const blurCls = privacyMode ? 'blur-sm select-none' : '';

  const w = 380;
  const h = 150;
  const padX = 12;
  const padY = 12;

  const toX = (year: number) => padX + (year / Math.max(1, horizonYears)) * (w - padX * 2);
  const toY = (val: number) => h - padY - (val / maxVal) * (h - padY * 2);

  const cashPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.year).toFixed(1)} ${toY(p.cashOnly).toFixed(1)}`)
    .join(' ');
  const invPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.year).toFixed(1)} ${toY(p.invested).toFixed(1)}`)
    .join(' ');

  const extraGenerated = Math.max(0, last.invested - last.cashOnly);

  return (
    <section className="bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold text-[#0B1528] dark:text-white">
            Proyector Patrimonial Interactivo (1 a 20 años)
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Dinero quieto vs. invertido usando tu liquidez y ahorro mensual actual
          </p>
        </div>
        <span className={`px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold tabular-nums ${blurCls}`}>
          +{formatMoney(extraGenerated, country)} extra
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            <label htmlFor="wp-yrs">Horizonte</label>
            <strong className="text-[#0B1528] dark:text-white">{horizonYears} años</strong>
          </div>
          <input
            id="wp-yrs"
            type="range"
            min={1}
            max={20}
            value={horizonYears}
            onChange={(e) => {
              setHorizonYears(Number(e.target.value));
              setActiveYear(null);
            }}
            className="w-full accent-emerald-600"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            <label htmlFor="wp-ret">Rendimiento anual esperado</label>
            <strong className="text-emerald-600 dark:text-emerald-400">{annualReturnPct.toFixed(1)}%</strong>
          </div>
          <input
            id="wp-ret"
            type="range"
            min={2}
            max={16}
            step={0.5}
            value={annualReturnPct}
            onChange={(e) => setAnnualReturnPct(Number(e.target.value))}
            className="w-full accent-emerald-600"
          />
        </div>
      </div>

      {/* Selected Year Tooltip */}
      <div className="px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-extrabold text-[#0B1528] dark:text-white">Año {selected.year}</span>
        <div className={`flex flex-wrap items-center gap-3 tabular-nums ${blurCls}`}>
          <span className="text-slate-500 dark:text-slate-400 font-semibold">
            Quieto: {formatMoney(selected.cashOnly, country)}
          </span>
          <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">
            Invertido: {formatMoney(selected.invested, country)}
          </span>
        </div>
      </div>

      {/* SVG Dual Curve */}
      <svg viewBox={`0 0 ${w} ${h + 18}`} className="w-full h-44 overflow-visible">
        <path d={cashPath} fill="none" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="5 4" />
        <path d={invPath} fill="none" stroke="#10B981" strokeWidth="3.2" strokeLinecap="round" />

        {points.map((pt) => {
          const cx = toX(pt.year);
          const cyInv = toY(pt.invested);
          const isSel = selected.year === pt.year;
          return (
            <g
              key={pt.year}
              className="cursor-pointer"
              onClick={() => setActiveYear(pt.year)}
              onMouseEnter={() => setActiveYear(pt.year)}
            >
              <circle cx={cx} cy={cyInv} r={isSel ? 5 : 3} fill={isSel ? '#F59E0B' : '#10B981'} />
              {(pt.year === 0 || pt.year === horizonYears || pt.year === Math.round(horizonYears / 2)) && (
                <text
                  x={cx}
                  y={h + 12}
                  textAnchor="middle"
                  className="text-[10px] font-bold fill-slate-400 dark:fill-slate-500"
                >
                  Año {pt.year}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <div className="flex items-center justify-center gap-6 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-slate-400 inline-block" /> Dinero quieto (efectivo)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-emerald-500 inline-block" /> Invertido ({annualReturnPct.toFixed(1)}% anual)
        </span>
      </div>
    </section>
  );
}

import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, ShieldAlert, TrendingUp, Wallet } from 'lucide-react';
import { COUNTRIES } from '../config/countries';
import type { ExpenseCategory, UserFinancialState } from '../types/finance';
import { convertCurrency, formatCurrencyAmount } from '../utils/currency';
import {
  computeHealthScore,
  computeMonthlyMetrics,
  formatMonthLabel,
  getLast6MonthsCashflow,
  shiftMonthKey,
} from '../utils/diagnostics';
import { formatMoney, formatPercent } from '../utils/formatters';
import CashflowSvgChart from './charts/CashflowSvgChart';
import CategoryDonutSvg, { type DonutSlice } from './charts/CategoryDonutSvg';

interface OverviewViewProps {
  state: UserFinancialState;
  selectedMonth: string;
  privacyMode: boolean;
  onChangeMonth: (ym: string) => void;
  onNavigateDiagnostics: () => void;
  onNavigateWallets: () => void;
  onNavigateCalendar: () => void;
}

const CATEGORY_META: Record<ExpenseCategory, { label: string; color: string }> = {
  vivienda: { label: 'Vivienda', color: '#0284C7' },
  alimentacion: { label: 'Alimentación', color: '#10B981' },
  transporte: { label: 'Transporte', color: '#F59E0B' },
  servicios: { label: 'Servicios', color: '#6366F1' },
  ocio: { label: 'Ocio', color: '#EC4899' },
  deudas: { label: 'Deudas', color: '#EF4444' },
  otros: { label: 'Otros', color: '#64748B' },
  salario: { label: 'Salario', color: '#10B981' },
  freelance: { label: 'Freelance', color: '#0284C7' },
  rendimientos: { label: 'Rendimientos', color: '#F59E0B' },
  transferencia: { label: 'Transferencia', color: '#38BDF8' },
};

export default function OverviewView({
  state,
  selectedMonth,
  privacyMode,
  onChangeMonth,
  onNavigateDiagnostics,
  onNavigateWallets,
  onNavigateCalendar,
}: OverviewViewProps) {
  const [viewInUsd, setViewInUsd] = useState(false);
  const m = computeMonthlyMetrics(state, selectedMonth);
  const health = computeHealthScore(state, selectedMonth);
  const cashflow6m = getLast6MonthsCashflow(state, selectedMonth);
  const accent = state.whiteLabel.enabled ? state.whiteLabel.accentColor : '#10B981';
  const blurCls = privacyMode ? 'blur-sm select-none' : '';
  const baseCurrency = COUNTRIES[state.country].currency;
  const displayedNetWorth = viewInUsd
    ? formatCurrencyAmount(convertCurrency(m.netLiquidWorth, baseCurrency, 'USD', state.exchangeRates), 'USD')
    : formatMoney(m.netLiquidWorth, state.country);
  const displayedLiquid = viewInUsd
    ? formatCurrencyAmount(convertCurrency(m.effectiveLiquid, baseCurrency, 'USD', state.exchangeRates), 'USD')
    : formatMoney(m.effectiveLiquid, state.country);

  const monthExpenses = state.transactions.filter(
    (t) => t.type === 'expense' && t.date.startsWith(selectedMonth)
  );
  const byCat = monthExpenses.reduce<Record<string, number>>((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + t.amount;
    return acc;
  }, {});
  const donutSlices: DonutSlice[] = Object.entries(byCat)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, amount]) => {
      const meta = CATEGORY_META[cat as ExpenseCategory] || CATEGORY_META.otros;
      return {
        category: cat as ExpenseCategory,
        label: meta.label,
        amount,
        color: meta.color,
      };
    });

  const gaugeColor =
    health.totalScore >= 75 ? '#10B981' : health.totalScore >= 50 ? '#F59E0B' : '#EF4444';

  return (
    <div className="space-y-5">
      {/* Month Navigator */}
      <div className="flex items-center justify-between bg-white dark:bg-[#0F172A] px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <button
          type="button"
          onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, -1))}
          aria-label="Mes anterior"
          className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs sm:text-sm font-extrabold text-[#0B1528] dark:text-white">
          {formatMonthLabel(selectedMonth)}
        </span>
        <button
          type="button"
          onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, 1))}
          aria-label="Mes siguiente"
          className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Top Row: Consolidated Net Worth + Health Score (2 columns on lg) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Main Balance & Consolidated Wallets */}
        <section className="bg-[#0B1528] text-white rounded-3xl p-6 shadow-lg border border-slate-800 space-y-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Patrimonio Neto Consolidado
                </p>
                {baseCurrency !== 'USD' && (
                  <button
                    type="button"
                    onClick={() => setViewInUsd((v) => !v)}
                    className="px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-bold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {viewInUsd ? `Ver en ${baseCurrency}` : 'Ver en USD'}
                  </button>
                )}
              </div>
              <p className={`text-3xl sm:text-4xl font-extrabold tabular-nums mt-1 ${blurCls}`}>
                {displayedNetWorth}
              </p>
              <p className={`text-xs text-slate-400 mt-1 tabular-nums ${blurCls}`}>
                Liquidez en {state.wallets.length} cuentas: {displayedLiquid}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-xs font-bold text-emerald-300 tabular-nums shrink-0">
              <TrendingUp className="w-3.5 h-3.5" />
              Ahorro {formatPercent(m.savingsRatePct)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
              <span className="text-[11px] text-slate-400 block">Ingresos del mes</span>
              <strong className={`text-base font-bold text-white tabular-nums ${blurCls}`}>
                {formatMoney(m.effectiveIncome, state.country)}
              </strong>
            </div>
            <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
              <span className="text-[11px] text-slate-400 block">Gastos del mes</span>
              <strong className={`text-base font-bold text-amber-300 tabular-nums ${blurCls}`}>
                {formatMoney(m.monthlyExpenses, state.country)}
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onNavigateWallets}
              className="w-full py-2.5 px-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-2 text-xs text-slate-200 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 font-semibold truncate">
                <Wallet className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">Cuentas y tarjetas</span>
              </span>
              <span className="text-emerald-400 font-bold whitespace-nowrap shrink-0">Abrir →</span>
            </button>

            <button
              type="button"
              onClick={onNavigateCalendar}
              className="w-full py-2.5 px-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-2 text-xs text-slate-200 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 font-semibold truncate">
                <CalendarDays className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="truncate">Calendario de flujo</span>
              </span>
              <span className="text-sky-400 font-bold whitespace-nowrap shrink-0">Ver →</span>
            </button>
          </div>
        </section>

        {/* Health Score 0-100 */}
        <section className="bg-white dark:bg-[#0F172A] rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Score de Salud Financiera
              </span>
              <h2 className="text-xl font-extrabold text-[#0B1528] dark:text-white mt-0.5">
                {health.totalScore} / 100 · <span style={{ color: gaugeColor }}>{health.label}</span>
              </h2>
            </div>

            <div className="relative w-16 h-16 shrink-0">
              <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-slate-100 dark:text-slate-800"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke={gaugeColor}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${(health.totalScore / 100) * 163.36} 163.36`}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold tabular-nums text-[#0B1528] dark:text-white">
                {health.totalScore}
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            {[
              {
                label: 'Tasa de ahorro mensual (ideal ≥ 20%)',
                val: `${health.savingsRatePct.toFixed(1)}%`,
                pct: (health.savingsScore / 35) * 100,
                color: '#10B981',
              },
              {
                label: `Fondo de emergencia (meta ${state.emergencyTargetMonths} meses)`,
                val: `${health.emergencyMonthsCovered.toFixed(1)} m`,
                pct: (health.emergencyScore / 35) * 100,
                color: accent,
              },
              {
                label: 'Cuota deuda / ingreso (ideal < 30%)',
                val: `${health.debtToIncomePct.toFixed(1)}%`,
                pct: (health.debtScore / 30) * 100,
                color: health.debtToIncomePct > 30 ? '#EF4444' : '#0284C7',
              },
            ].map((p) => (
              <div key={p.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">{p.label}</span>
                  <strong className="text-[#0B1528] dark:text-white tabular-nums">{p.val}</strong>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(4, p.pct))}%`, backgroundColor: p.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          {m.emergencyMonthsCovered >= 2 && (
            <button
              type="button"
              onClick={onNavigateDiagnostics}
              className="w-full p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-left flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="flex items-center gap-2 text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                Liquidez superior a 2 meses: revisa oportunidades
              </span>
              <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300 shrink-0">Ver →</span>
            </button>
          )}
        </section>
      </div>

      {/* Charts Row (2 columns on lg) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <CashflowSvgChart data={cashflow6m} country={state.country} privacyMode={privacyMode} />
        <CategoryDonutSvg slices={donutSlices} country={state.country} privacyMode={privacyMode} />
      </div>
    </div>
  );
}

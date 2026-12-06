import { ShieldAlert, TrendingUp, Wallet } from 'lucide-react';
import type { ExpenseCategory, UserFinancialState } from '../types/finance';
import { computeMonthlyMetrics } from '../utils/diagnostics';
import { formatMoney, formatPercent } from '../utils/formatters';

interface OverviewViewProps {
  state: UserFinancialState;
  onUpdateLiquidBalance: (val: number) => void;
  onNavigateDiagnostics: () => void;
}

const CATEGORY_LABELS: Record<ExpenseCategory, { label: string; color: string }> = {
  vivienda: { label: 'Vivienda', color: '#0284C7' },
  alimentacion: { label: 'Alimentación', color: '#10B981' },
  transporte: { label: 'Transporte', color: '#F59E0B' },
  servicios: { label: 'Servicios', color: '#6366F1' },
  ocio: { label: 'Ocio y suscripciones', color: '#EC4899' },
  deudas: { label: 'Deudas', color: '#EF4444' },
  otros: { label: 'Otros', color: '#64748B' },
  salario: { label: 'Salario', color: '#10B981' },
  freelance: { label: 'Freelance', color: '#0284C7' },
  rendimientos: { label: 'Rendimientos', color: '#F59E0B' },
};

export default function OverviewView({
  state,
  onUpdateLiquidBalance,
  onNavigateDiagnostics,
}: OverviewViewProps) {
  const m = computeMonthlyMetrics(state);
  const accent = state.whiteLabel.enabled ? state.whiteLabel.accentColor : '#10B981';

  const expenseTotals = state.transactions
    .filter((t) => t.type === 'expense')
    .reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

  const sortedCategories = Object.entries(expenseTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const totalExpSum = sortedCategories.reduce((s, [, v]) => s + v, 0) || 1;

  return (
    <div className="space-y-5">
      {/* Main Dark Balance Card */}
      <section className="bg-[#0B1528] text-white rounded-3xl p-6 shadow-lg border border-slate-800 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Patrimonio Neto Líquido
            </p>
            <p className="text-3xl sm:text-4xl font-extrabold tabular-nums mt-1">
              {formatMoney(m.netLiquidWorth, state.country)}
            </p>
            <p className="text-xs text-slate-400 mt-1 tabular-nums">
              Efectivo: {formatMoney(state.liquidBalance, state.country)} · Deudas:{' '}
              {formatMoney(m.totalDebtBalance, state.country)}
            </p>
          </div>
          <div className="text-right">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-xs font-bold text-emerald-300 tabular-nums">
              <TrendingUp className="w-3.5 h-3.5" />
              Ahorro {formatPercent(m.savingsRatePct)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
            <span className="text-[11px] text-slate-400 block">Ingresos del mes</span>
            <strong className="text-base font-bold text-white tabular-nums">
              {formatMoney(m.effectiveIncome, state.country)}
            </strong>
          </div>
          <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
            <span className="text-[11px] text-slate-400 block">Gastos registrados</span>
            <strong className="text-base font-bold text-amber-300 tabular-nums">
              {formatMoney(m.monthlyExpenses, state.country)}
            </strong>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/10">
          <label htmlFor="quick-liquid" className="text-xs text-slate-300 flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-emerald-400" />
            Ajustar liquidez hoy:
          </label>
          <input
            id="quick-liquid"
            type="number"
            min={0}
            value={state.liquidBalance}
            onChange={(e) => onUpdateLiquidBalance(Number(e.target.value) || 0)}
            className="w-36 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-right text-xs font-bold text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
        </div>
      </section>

      {/* Emergency Fund Progress */}
      <section className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[#0B1528]">
              Fondo de Emergencia ({state.emergencyTargetMonths} meses)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Cubres {m.emergencyMonthsCovered.toFixed(1)} meses de gastos · Meta:{' '}
              {formatMoney(m.emergencyTarget, state.country)}
            </p>
          </div>
          <span className="text-sm font-extrabold tabular-nums" style={{ color: accent }}>
            {m.emergencyProgressPct.toFixed(0)}%
          </span>
        </div>

        <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${m.emergencyProgressPct}%`, backgroundColor: accent }}
          />
        </div>

        {m.emergencyMonthsCovered >= 2 && (
          <button
            type="button"
            onClick={onNavigateDiagnostics}
            className="w-full mt-1 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-amber-100/60 transition-colors"
          >
            <div className="flex items-center gap-2.5 text-xs text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Tienes más de 2 meses de liquidez. Revisa tu <strong>Diagnóstico</strong> para optimizar rendimiento.
              </span>
            </div>
            <span className="text-xs font-extrabold text-amber-700 shrink-0">Ver →</span>
          </button>
        )}
      </section>

      {/* Expense Breakdown Chart */}
      <section className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[#0B1528]">Distribución de gastos por categoría</h2>
          <span className="text-xs font-semibold text-slate-400 tabular-nums">
            Total: {formatMoney(m.monthlyExpenses, state.country)}
          </span>
        </div>

        {sortedCategories.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            Aún no registras gastos. Añade uno en la pestaña Movimientos.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="h-3 w-full rounded-full overflow-hidden bg-slate-100 flex">
              {sortedCategories.map(([cat, amt]) => {
                const meta = CATEGORY_LABELS[cat as ExpenseCategory] || CATEGORY_LABELS.otros;
                return (
                  <div
                    key={cat}
                    style={{ width: `${(amt / totalExpSum) * 100}%`, backgroundColor: meta.color }}
                    className="h-full transition-all duration-300"
                  />
                );
              })}
            </div>

            <div className="space-y-2.5 pt-1">
              {sortedCategories.map(([cat, amt]) => {
                const meta = CATEGORY_LABELS[cat as ExpenseCategory] || CATEGORY_LABELS.otros;
                const pct = (amt / totalExpSum) * 100;
                return (
                  <div key={cat} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="font-semibold text-slate-700">{meta.label}</span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <strong className="text-[#0B1528]">{formatMoney(amt, state.country)}</strong>
                      <span className="text-slate-400 w-11 text-right">{pct.toFixed(1)}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

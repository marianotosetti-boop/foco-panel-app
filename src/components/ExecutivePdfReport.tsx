import { COUNTRIES } from '../config/countries';
import type { UserFinancialState } from '../types/finance';
import { computeHealthScore, computeMonthlyMetrics, formatMonthLabel } from '../utils/diagnostics';
import { formatMoney, getInitials } from '../utils/formatters';

interface ExecutivePdfReportProps {
  state: UserFinancialState;
  selectedMonth: string;
}

export default function ExecutivePdfReport({ state, selectedMonth }: ExecutivePdfReportProps) {
  const m = computeMonthlyMetrics(state, selectedMonth);
  const health = computeHealthScore(state, selectedMonth);
  const cfg = COUNTRIES[state.country];
  const wl = state.whiteLabel;
  const isCustom = wl.enabled && wl.brandName.trim().length > 0;

  const spentByCategory = state.transactions
    .filter((t) => t.type === 'expense' && t.date.startsWith(selectedMonth))
    .reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

  return (
    <div className="hidden print:block print-report p-8 max-w-4xl mx-auto space-y-6 text-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
        <div className="flex items-center gap-3">
          {isCustom ? (
            wl.logoUrl ? (
              <img src={wl.logoUrl} alt={wl.brandName} className="w-12 h-12 rounded-xl object-cover" />
            ) : (
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-extrabold text-base"
                style={{ backgroundColor: wl.accentColor || '#0284C7' }}
              >
                {getInitials(wl.brandName)}
              </div>
            )
          ) : (
            <div className="w-12 h-12 rounded-xl bg-[#0B1528] text-white flex items-center justify-center font-extrabold">
              FF
            </div>
          )}
          <div>
            <h1 className="text-xl font-extrabold text-[#0B1528]">
              {isCustom ? wl.brandName : 'Mi Panel FocoFinanciero'}
            </h1>
            <p className="text-xs text-slate-500">
              {isCustom ? wl.subtitle : `Informe Financiero Ejecutivo · ${cfg.name} (${cfg.currency})`}
            </p>
          </div>
        </div>
        <div className="text-right text-xs">
          <p className="font-bold text-[#0B1528]">Periodo: {formatMonthLabel(selectedMonth)}</p>
          <p className="text-slate-500">Generado el {new Date().toLocaleDateString('es-ES')}</p>
        </div>
      </div>

      {/* Executive Summary + Health Score */}
      <div className="grid grid-cols-4 gap-3">
        <div className="p-3 rounded-xl border border-slate-300">
          <span className="text-[10px] uppercase font-bold text-slate-500 block">Score de Salud</span>
          <strong className="text-xl font-extrabold text-[#0B1528]">{health.totalScore} / 100</strong>
          <span className="text-[11px] text-slate-600 block">{health.label}</span>
        </div>
        <div className="p-3 rounded-xl border border-slate-300">
          <span className="text-[10px] uppercase font-bold text-slate-500 block">Patrimonio Neto</span>
          <strong className="text-lg font-extrabold text-[#0B1528] tabular-nums">
            {formatMoney(m.netLiquidWorth, state.country)}
          </strong>
        </div>
        <div className="p-3 rounded-xl border border-slate-300">
          <span className="text-[10px] uppercase font-bold text-slate-500 block">Ingresos Mes</span>
          <strong className="text-lg font-extrabold text-emerald-700 tabular-nums">
            {formatMoney(m.effectiveIncome, state.country)}
          </strong>
        </div>
        <div className="p-3 rounded-xl border border-slate-300">
          <span className="text-[10px] uppercase font-bold text-slate-500 block">Gastos Mes</span>
          <strong className="text-lg font-extrabold text-rose-700 tabular-nums">
            {formatMoney(m.monthlyExpenses, state.country)}
          </strong>
        </div>
      </div>

      {/* Wallets Table */}
      <section>
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0B1528] mb-2">
          1. Cuentas y Billeteras
        </h2>
        <table className="w-full text-xs border border-slate-300">
          <thead className="bg-slate-100">
            <tr>
              <th className="text-left p-2 border-b border-slate-300">Cuenta</th>
              <th className="text-left p-2 border-b border-slate-300">Tipo</th>
              <th className="text-right p-2 border-b border-slate-300">Saldo</th>
            </tr>
          </thead>
          <tbody>
            {state.wallets.map((w) => (
              <tr key={w.id} className="border-b border-slate-200">
                <td className="p-2 font-semibold">{w.name}</td>
                <td className="p-2">{w.type}</td>
                <td className="p-2 text-right font-bold tabular-nums">{formatMoney(w.balance, state.country)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Budgets Table */}
      <section>
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0B1528] mb-2">
          2. Presupuestos del mes ({selectedMonth})
        </h2>
        <table className="w-full text-xs border border-slate-300">
          <thead className="bg-slate-100">
            <tr>
              <th className="text-left p-2 border-b border-slate-300">Categoría</th>
              <th className="text-right p-2 border-b border-slate-300">Gastado</th>
              <th className="text-right p-2 border-b border-slate-300">Tope</th>
              <th className="text-right p-2 border-b border-slate-300">% Uso</th>
            </tr>
          </thead>
          <tbody>
            {state.budgets.map((b) => {
              const spent = spentByCategory[b.category] || 0;
              const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0;
              return (
                <tr key={b.category} className="border-b border-slate-200">
                  <td className="p-2 font-semibold capitalize">{b.category}</td>
                  <td className="p-2 text-right tabular-nums">{formatMoney(spent, state.country)}</td>
                  <td className="p-2 text-right tabular-nums">{formatMoney(b.limit, state.country)}</td>
                  <td className="p-2 text-right font-bold tabular-nums">{pct.toFixed(0)}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Debts & Goals */}
      <div className="grid grid-cols-2 gap-4">
        <section>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0B1528] mb-2">
            3. Deudas registradas
          </h2>
          <table className="w-full text-xs border border-slate-300">
            <thead className="bg-slate-100">
              <tr>
                <th className="text-left p-2 border-b border-slate-300">Deuda</th>
                <th className="text-right p-2 border-b border-slate-300">Tasa</th>
                <th className="text-right p-2 border-b border-slate-300">Saldo</th>
              </tr>
            </thead>
            <tbody>
              {state.debts.map((d) => (
                <tr key={d.id} className="border-b border-slate-200">
                  <td className="p-2 font-semibold">{d.name}</td>
                  <td className="p-2 text-right">{d.annualRatePct.toFixed(1)}%</td>
                  <td className="p-2 text-right font-bold tabular-nums">{formatMoney(d.balance, state.country)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0B1528] mb-2">
            4. Metas de ahorro
          </h2>
          <table className="w-full text-xs border border-slate-300">
            <thead className="bg-slate-100">
              <tr>
                <th className="text-left p-2 border-b border-slate-300">Meta</th>
                <th className="text-right p-2 border-b border-slate-300">Actual / Objetivo</th>
              </tr>
            </thead>
            <tbody>
              {state.goals.map((g) => (
                <tr key={g.id} className="border-b border-slate-200">
                  <td className="p-2 font-semibold">{g.name}</td>
                  <td className="p-2 text-right tabular-nums">
                    {formatMoney(g.currentAmount, state.country)} / {formatMoney(g.targetAmount, state.country)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {isCustom && wl.contactUrl && (
        <p className="text-xs text-slate-600 border-t border-slate-300 pt-3">
          Contacto de tu asesor ({wl.brandName}): {wl.contactUrl}
        </p>
      )}
    </div>
  );
}

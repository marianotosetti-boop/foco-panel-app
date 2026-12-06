import { useState } from 'react';
import { CalendarCheck2, CheckCircle2, PieChart, Plus, Repeat, Trash2 } from 'lucide-react';
import type { BudgetCategoryKey, RecurringExpense, UserFinancialState } from '../types/finance';
import { computeMonthlyMetrics, getMonthKey } from '../utils/diagnostics';
import { formatMoney } from '../utils/formatters';

interface BudgetsRecurringViewProps {
  state: UserFinancialState;
  selectedMonth: string;
  privacyMode: boolean;
  onUpdateBudgetLimit: (cat: BudgetCategoryKey, limit: number) => void;
  onAddRecurring: (item: Omit<RecurringExpense, 'id'>) => void;
  onDeleteRecurring: (id: string) => void;
  onPayRecurringThisMonth: (item: RecurringExpense) => void;
}

const BUDGET_CATEGORIES: { key: BudgetCategoryKey; label: string; bucket: 'necesidades' | 'deseos' }[] = [
  { key: 'vivienda', label: 'Vivienda', bucket: 'necesidades' },
  { key: 'alimentacion', label: 'Alimentación / Comida', bucket: 'necesidades' },
  { key: 'transporte', label: 'Transporte', bucket: 'necesidades' },
  { key: 'servicios', label: 'Servicios del hogar', bucket: 'necesidades' },
  { key: 'deudas', label: 'Pago de deudas', bucket: 'necesidades' },
  { key: 'ocio', label: 'Ocio y estilo de vida', bucket: 'deseos' },
  { key: 'otros', label: 'Otros gastos', bucket: 'deseos' },
];

export default function BudgetsRecurringView({
  state,
  selectedMonth,
  privacyMode,
  onUpdateBudgetLimit,
  onAddRecurring,
  onDeleteRecurring,
  onPayRecurringThisMonth,
}: BudgetsRecurringViewProps) {
  const [recName, setRecName] = useState('');
  const [recCategory, setRecCategory] = useState<BudgetCategoryKey>('servicios');
  const [recAmount, setRecAmount] = useState('');
  const [recDay, setRecDay] = useState('5');
  const [recWallet, setRecWallet] = useState(state.wallets[0]?.id || 'w-bank');

  const m = computeMonthlyMetrics(state, selectedMonth);
  const currentYm = getMonthKey();
  const blurCls = privacyMode ? 'blur-sm select-none' : '';
  const accent = state.whiteLabel.enabled ? state.whiteLabel.accentColor : '#10B981';

  const spentByCategory = state.transactions
    .filter((t) => t.type === 'expense' && t.date.startsWith(selectedMonth))
    .reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

  const inc = Math.max(1, m.effectiveIncome);
  const needsPct = (m.needsSpent / inc) * 100;
  const wantsPct = (m.wantsSpent / inc) * 100;
  const savingsPct = Math.max(0, (m.monthlySavings / inc) * 100);

  const totalAnnualRecurring = state.recurring.reduce((s, r) => s + r.amount * 12, 0);

  const handleAddRec = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(recAmount);
    if (!recName.trim() || !Number.isFinite(amt) || amt <= 0) return;
    onAddRecurring({
      name: recName.trim(),
      category: recCategory,
      amount: amt,
      billingDay: Math.min(28, Math.max(1, Number(recDay) || 1)),
      walletId: recWallet,
    });
    setRecName('');
    setRecAmount('');
  };

  return (
    <div className="space-y-6">
      {/* 50/30/20 Smart Summary */}
      <section className="bg-[#0B1528] text-white rounded-3xl p-6 border border-slate-800 shadow-lg space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PieChart className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-extrabold">Regla Inteligente 50 / 30 / 20</h2>
              <p className="text-xs text-slate-400">Cómo se reparte tu ingreso este mes ({selectedMonth})</p>
            </div>
          </div>
          <span className={`text-xs font-bold text-emerald-300 tabular-nums ${blurCls}`}>
            Ingreso: {formatMoney(m.effectiveIncome, state.country)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { title: 'Necesidades (ideal 50%)', pct: needsPct, target: 50, amt: m.needsSpent, bar: '#0284C7' },
            { title: 'Deseos / Ocio (ideal 30%)', pct: wantsPct, target: 30, amt: m.wantsSpent, bar: '#F59E0B' },
            { title: 'Ahorro / Inversión (ideal ≥ 20%)', pct: savingsPct, target: 20, amt: Math.max(0, m.monthlySavings), bar: '#10B981' },
          ].map((b) => (
            <div key={b.title} className="bg-white/5 rounded-2xl p-3.5 border border-white/10 space-y-2">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-300 font-semibold">{b.title}</span>
                <strong className="tabular-nums text-white">{b.pct.toFixed(1)}%</strong>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, b.pct)}%`, backgroundColor: b.bar }}
                />
              </div>
              <span className={`text-xs font-bold text-slate-300 block tabular-nums ${blurCls}`}>
                {formatMoney(b.amt, state.country)}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Category Traffic-Light Budgets */}
        <section className="bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-extrabold text-[#0B1528] dark:text-white">
              Límites mensuales por categoría
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Semáforo automático: verde &lt; 75%, ámbar 75–95%, rojo &gt; 95%
            </p>
          </div>

          <div className="space-y-4">
            {BUDGET_CATEGORIES.map(({ key, label }) => {
              const limit = state.budgets.find((b) => b.category === key)?.limit || 0;
              const spent = spentByCategory[key] || 0;
              const pct = limit > 0 ? (spent / limit) * 100 : spent > 0 ? 100 : 0;
              const barColor =
                pct > 95 ? '#EF4444' : pct >= 75 ? '#F59E0B' : '#10B981';

              return (
                <div key={key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0B1528] dark:text-white">{label}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] text-slate-500 dark:text-slate-400 tabular-nums ${blurCls}`}>
                        {formatMoney(spent, state.country)} /
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={limit}
                        aria-label={`Tope mensual para ${label}`}
                        onChange={(e) => onUpdateBudgetLimit(key, Math.max(0, Number(e.target.value) || 0))}
                        className="w-24 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-right text-xs font-bold tabular-nums text-[#0B1528] dark:text-white"
                      />
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, pct)}%`, backgroundColor: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Subscriptions & Recurring Expenses */}
        <section className="bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Repeat className="w-4 h-4 text-amber-500 shrink-0" />
              <div>
                <h2 className="text-sm font-extrabold text-[#0B1528] dark:text-white">
                  Suscripciones y gastos fijos
                </h2>
                <p className={`text-[11px] text-slate-500 dark:text-slate-400 tabular-nums ${blurCls}`}>
                  Costo anual acumulado: <strong className="text-amber-600 dark:text-amber-400">{formatMoney(totalAnnualRecurring, state.country)} al año</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {state.recurring.map((r) => {
              const paidThisMonth = r.lastPaidMonth === currentYm;
              return (
                <div
                  key={r.id}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-[#0B1528] dark:text-white">{r.name}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        Día {r.billingDay}
                      </span>
                    </div>
                    <p className={`text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums ${blurCls}`}>
                      <strong>{formatMoney(r.amount, state.country)}</strong>/mes ·{' '}
                      {formatMoney(r.amount * 12, state.country)} al año
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPayRecurringThisMonth(r)}
                      disabled={paidThisMonth}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                        paidThisMonth
                          ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 cursor-default'
                          : 'bg-[#0B1528] dark:bg-white text-white dark:text-[#0B1528] hover:opacity-90'
                      }`}
                    >
                      {paidThisMonth ? <CheckCircle2 className="w-3.5 h-3.5" /> : <CalendarCheck2 className="w-3.5 h-3.5" />}
                      {paidThisMonth ? 'Pagado este mes' : 'Registrar pago de este mes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecurring(r.id)}
                      aria-label="Eliminar gasto fijo"
                      className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddRec} className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input
              type="text"
              required
              placeholder="Ej. Netflix / Luz"
              value={recName}
              onChange={(e) => setRecName(e.target.value)}
              className="col-span-2 sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0B1528] dark:text-white"
            />
            <input
              type="number"
              required
              min={1}
              placeholder="Monto/mes"
              value={recAmount}
              onChange={(e) => setRecAmount(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums text-[#0B1528] dark:text-white"
            />
            <input
              type="number"
              min={1}
              max={28}
              placeholder="Día cobro"
              value={recDay}
              onChange={(e) => setRecDay(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums text-[#0B1528] dark:text-white"
            />
            <select
              value={recCategory}
              onChange={(e) => setRecCategory(e.target.value as BudgetCategoryKey)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0B1528] dark:text-white"
            >
              {BUDGET_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>{c.label}</option>
              ))}
            </select>
            <select
              value={recWallet}
              onChange={(e) => setRecWallet(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0B1528] dark:text-white"
            >
              {state.wallets.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
            <button
              type="submit"
              className="col-span-2 py-2 px-3 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              <Plus className="w-3.5 h-3.5" />
              Añadir gasto recurrente
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

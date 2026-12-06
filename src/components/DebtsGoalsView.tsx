import { useState } from 'react';
import { CreditCard, Plus, Target, Trash2 } from 'lucide-react';
import type { DebtItem, SavingsGoal, UserFinancialState } from '../types/finance';
import { formatMoney } from '../utils/formatters';

interface DebtsGoalsViewProps {
  state: UserFinancialState;
  onAddDebt: (debt: Omit<DebtItem, 'id'>) => void;
  onDeleteDebt: (id: string) => void;
  onAddGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  onDepositGoal: (id: string, delta: number) => void;
  onDeleteGoal: (id: string) => void;
}

export default function DebtsGoalsView({
  state,
  onAddDebt,
  onDeleteDebt,
  onAddGoal,
  onDepositGoal,
  onDeleteGoal,
}: DebtsGoalsViewProps) {
  const [debtName, setDebtName] = useState('');
  const [debtBalance, setDebtBalance] = useState('');
  const [debtRate, setDebtRate] = useState('');
  const [debtMonthly, setDebtMonthly] = useState('');
  const [debtKind, setDebtKind] = useState<DebtItem['kind']>('tarjeta');

  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('');

  const accent = state.whiteLabel.enabled ? state.whiteLabel.accentColor : '#10B981';

  const totalAnnualInterest = state.debts.reduce(
    (s, d) => s + d.balance * (d.annualRatePct / 100),
    0
  );
  const totalMonthlyInterest = totalAnnualInterest / 12;

  const submitDebt = (e: React.FormEvent) => {
    e.preventDefault();
    const bal = Number(debtBalance);
    const rate = Number(debtRate);
    if (!debtName.trim() || bal <= 0) return;
    onAddDebt({
      name: debtName.trim(),
      balance: bal,
      annualRatePct: Number.isFinite(rate) ? rate : 0,
      monthlyPayment: Number(debtMonthly) || Math.round(bal * 0.05),
      kind: debtKind,
    });
    setDebtName('');
    setDebtBalance('');
    setDebtRate('');
    setDebtMonthly('');
  };

  const submitGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(goalTarget);
    if (!goalName.trim() || target <= 0) return;
    onAddGoal({
      name: goalName.trim(),
      targetAmount: target,
      currentAmount: Math.max(0, Number(goalCurrent) || 0),
    });
    setGoalName('');
    setGoalTarget('');
    setGoalCurrent('');
  };

  return (
    <div className="space-y-6">
      {/* Debts Summary + Tracker */}
      <section className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-rose-600" />
            <div>
              <h2 className="text-sm font-extrabold text-[#0B1528]">Tarjetas y préstamos</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                Interés mensual: <strong>{formatMoney(totalMonthlyInterest, state.country)}</strong> · Anual:{' '}
                <strong className="text-rose-600">{formatMoney(totalAnnualInterest, state.country)}</strong>
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {state.debts.map((d) => {
            const monthlyInt = (d.balance * (d.annualRatePct / 100)) / 12;
            const annualInt = monthlyInt * 12;
            return (
              <div key={d.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#0B1528]">{d.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                      {d.annualRatePct.toFixed(1)}% anual
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    Saldo: <strong>{formatMoney(d.balance, state.country)}</strong> · Costo intereses:{' '}
                    {formatMoney(monthlyInt, state.country)}/mes ({formatMoney(annualInt, state.country)}/año)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteDebt(d.id)}
                  aria-label="Eliminar deuda"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        <form onSubmit={submitDebt} className="pt-2 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-5 gap-2">
          <input
            type="text"
            placeholder="Nombre deuda"
            value={debtName}
            onChange={(e) => setDebtName(e.target.value)}
            className="col-span-2 sm:col-span-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />
          <input
            type="number"
            placeholder="Saldo"
            value={debtBalance}
            onChange={(e) => setDebtBalance(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs tabular-nums"
          />
          <input
            type="number"
            step="0.1"
            placeholder="% anual"
            value={debtRate}
            onChange={(e) => setDebtRate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs tabular-nums"
          />
          <select
            value={debtKind}
            onChange={(e) => setDebtKind(e.target.value as DebtItem['kind'])}
            className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="tarjeta">Tarjeta</option>
            <option value="prestamo">Préstamo</option>
            <option value="hipoteca">Hipoteca</option>
          </select>
          <button
            type="submit"
            className="col-span-2 sm:col-span-1 py-2 px-3 rounded-xl bg-[#0B1528] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Añadir
          </button>
        </form>
      </section>

      {/* Savings Goals */}
      <section className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-emerald-600" />
          <h2 className="text-sm font-extrabold text-[#0B1528]">Metas de ahorro</h2>
        </div>

        <div className="space-y-3">
          {state.goals.map((g) => {
            const pct = Math.min(100, (g.currentAmount / Math.max(1, g.targetAmount)) * 100);
            const quickAdd = Math.max(100, Math.round(g.targetAmount * 0.05));
            return (
              <div key={g.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-[#0B1528]">{g.name}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {formatMoney(g.currentAmount, state.country)} de {formatMoney(g.targetAmount, state.country)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onDepositGoal(g.id, quickAdd)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#0B1528] hover:border-emerald-400 cursor-pointer tabular-nums"
                    >
                      +{formatMoney(quickAdd, state.country)}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(g.id)}
                      aria-label="Eliminar meta"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: accent }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={submitGoal} className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="text"
            placeholder="Nueva meta (ej. Viaje)"
            value={goalName}
            onChange={(e) => setGoalName(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />
          <input
            type="number"
            placeholder="Objetivo"
            value={goalTarget}
            onChange={(e) => setGoalTarget(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs tabular-nums"
          />
          <input
            type="number"
            placeholder="Ahorro inicial"
            value={goalCurrent}
            onChange={(e) => setGoalCurrent(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs tabular-nums"
          />
          <button
            type="submit"
            className="py-2 px-3 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            style={{ backgroundColor: accent }}
          >
            <Plus className="w-3.5 h-3.5" />
            Crear meta
          </button>
        </form>
      </section>
    </div>
  );
}

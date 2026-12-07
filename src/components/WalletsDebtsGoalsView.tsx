import { useMemo, useState } from 'react';
import { Banknote, CreditCard, Flame, Landmark, Plus, Snowflake, Target, Trash2, TrendingUp } from 'lucide-react';
import { COUNTRIES } from '../config/countries';
import type { CurrencyCode, DebtItem, SavingsGoal, UserFinancialState, WalletAccount, WalletType } from '../types/finance';
import { convertCurrency, getWalletCurrency } from '../utils/currency';
import { computeMonthlyMetrics } from '../utils/diagnostics';
import { formatMoney } from '../utils/formatters';
import { compareDebtStrategies } from '../utils/projections';
import { getConsolidatedNetWorth, getTotalLiquidFromWallets } from '../utils/storage';
import WealthProjectionSvg from './charts/WealthProjectionSvg';

interface WalletsDebtsGoalsViewProps {
  state: UserFinancialState;
  privacyMode: boolean;
  onAddWallet: (w: Omit<WalletAccount, 'id'>) => void;
  onUpdateWalletBalance: (id: string, balance: number) => void;
  onDeleteWallet: (id: string) => void;
  onAddDebt: (debt: Omit<DebtItem, 'id'>) => void;
  onDeleteDebt: (id: string) => void;
  onAddGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  onDepositGoal: (id: string, delta: number) => void;
  onDeleteGoal: (id: string) => void;
}

function WalletIcon({ type }: { type: WalletType }) {
  const cls = 'w-4 h-4';
  switch (type) {
    case 'bank': return <Landmark className={`${cls} text-sky-500`} />;
    case 'investment': return <TrendingUp className={`${cls} text-emerald-500`} />;
    case 'credit': return <CreditCard className={`${cls} text-rose-500`} />;
    default: return <Banknote className={`${cls} text-amber-500`} />;
  }
}

export default function WalletsDebtsGoalsView({
  state,
  privacyMode,
  onAddWallet,
  onUpdateWalletBalance,
  onDeleteWallet,
  onAddDebt,
  onDeleteDebt,
  onAddGoal,
  onDepositGoal,
  onDeleteGoal,
}: WalletsDebtsGoalsViewProps) {
  const [wName, setWName] = useState('');
  const [wType, setWType] = useState<WalletType>('bank');
  const [wCurrency, setWCurrency] = useState<CurrencyCode>(COUNTRIES[state.country].currency);
  const [wBalance, setWBalance] = useState('');
  const [wClosing, setWClosing] = useState('18');
  const [wDue, setWDue] = useState('5');

  const [debtName, setDebtName] = useState('');
  const [debtBalance, setDebtBalance] = useState('');
  const [debtRate, setDebtRate] = useState('');
  const [debtMinPay, setDebtMinPay] = useState('');
  const [debtKind, setDebtKind] = useState<DebtItem['kind']>('tarjeta');

  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('');

  const countryCfg = COUNTRIES[state.country];
  const defaultExtra = Math.max(100, Math.round(countryCfg.defaultIncome * 0.08));
  const [extraMonthlyDebtPay, setExtraMonthlyDebtPay] = useState<number>(defaultExtra);

  const blurCls = privacyMode ? 'blur-sm select-none' : '';
  const accent = state.whiteLabel.enabled ? state.whiteLabel.accentColor : '#10B981';

  const metrics = computeMonthlyMetrics(state);
  const totalLiquid = getTotalLiquidFromWallets(state.wallets, state.country, state.exchangeRates);
  const totalDebtItems = state.debts.reduce((s, d) => s + d.balance, 0);
  const consolidatedWorth = getConsolidatedNetWorth(state.wallets, totalDebtItems, state.country, state.exchangeRates);
  const totalAnnualInterest = state.debts.reduce((s, d) => s + d.balance * (d.annualRatePct / 100), 0);

  const debtSim = useMemo(
    () => compareDebtStrategies(state.debts, extraMonthlyDebtPay),
    [state.debts, extraMonthlyDebtPay]
  );

  const handleAddWallet = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(wBalance) || 0;
    if (!wName.trim()) return;
    onAddWallet({
      name: wName.trim(),
      type: wType,
      currency: wCurrency,
      balance: wType === 'credit' ? -Math.abs(num) : num,
      closingDay: wType === 'credit' ? Number(wClosing) || 18 : undefined,
      dueDay: wType === 'credit' ? Number(wDue) || 5 : undefined,
    });
    setWName('');
    setWBalance('');
  };

  const submitDebt = (e: React.FormEvent) => {
    e.preventDefault();
    const bal = Number(debtBalance);
    const rate = Number(debtRate);
    if (!debtName.trim() || bal <= 0) return;
    onAddDebt({
      name: debtName.trim(),
      balance: bal,
      annualRatePct: Number.isFinite(rate) ? rate : 0,
      monthlyPayment: Number(debtMinPay) || Math.round(bal * 0.05),
      kind: debtKind,
    });
    setDebtName('');
    setDebtBalance('');
    setDebtRate('');
    setDebtMinPay('');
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

  const sliderMaxExtra = Math.max(1000, Math.round(countryCfg.defaultIncome * 0.45));

  return (
    <div className="space-y-6">
      {/* Multi-Accounts / Wallets */}
      <section className="bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-[#0B1528] dark:text-white">Cuentas y Billeteras</h2>
          <p className={`text-xs text-slate-500 dark:text-slate-400 tabular-nums ${blurCls}`}>
            Liquidez activa: <strong>{formatMoney(totalLiquid, state.country)}</strong> · Patrimonio consolidado:{' '}
            <strong className="text-emerald-600 dark:text-emerald-400">{formatMoney(consolidatedWorth, state.country)}</strong>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {state.wallets.map((w) => (
            <div
              key={w.id}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <WalletIcon type={w.type} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-xs font-extrabold text-[#0B1528] dark:text-white break-words">{w.name}</p>
                    <span className="px-1.5 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 shrink-0">
                      {getWalletCurrency(w, state.country)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {w.type === 'credit'
                      ? `Cierre día ${w.closingDay || 18} · Vence día ${w.dueDay || 5}`
                      : w.type === 'investment'
                        ? 'Inversiones / Rendimientos'
                        : w.type === 'cash'
                          ? 'Efectivo'
                          : 'Cuenta Bancaria'}
                    {getWalletCurrency(w, state.country) !== countryCfg.currency && (
                      <span className={`block text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums ${blurCls}`}>
                        ≈{' '}
                        {formatMoney(
                          convertCurrency(
                            w.balance,
                            getWalletCurrency(w, state.country),
                            countryCfg.currency,
                            state.exchangeRates
                          ),
                          state.country
                        )}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  type="number"
                  value={w.balance}
                  aria-label={`Saldo de ${w.name}`}
                  onChange={(e) => onUpdateWalletBalance(w.id, Number(e.target.value) || 0)}
                  className={`w-28 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-right text-xs font-extrabold tabular-nums ${
                    w.balance < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[#0B1528] dark:text-white'
                  } ${blurCls}`}
                />
                {state.wallets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteWallet(w.id)}
                    aria-label="Eliminar cuenta"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddWallet} className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-6 gap-2">
          <input
            type="text"
            required
            placeholder="Nombre cuenta / tarjeta"
            value={wName}
            onChange={(e) => setWName(e.target.value)}
            className="col-span-2 sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0B1528] dark:text-white"
          />
          <select
            value={wType}
            onChange={(e) => setWType(e.target.value as WalletType)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0B1528] dark:text-white"
          >
            <option value="bank">Cuenta Bancaria</option>
            <option value="cash">Efectivo</option>
            <option value="investment">Inversiones</option>
            <option value="credit">Tarjeta Crédito</option>
          </select>
          <select
            value={wCurrency}
            onChange={(e) => setWCurrency(e.target.value as CurrencyCode)}
            aria-label="Divisa de la billetera"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#0B1528] dark:text-white"
          >
            <option value={countryCfg.currency}>{countryCfg.currency} (Local)</option>
            {countryCfg.currency !== 'USD' && <option value="USD">USD ($)</option>}
            {countryCfg.currency !== 'EUR' && <option value="EUR">EUR (€)</option>}
          </select>
          <input
            type="number"
            placeholder={wType === 'credit' ? 'Deuda actual' : 'Saldo inicial'}
            value={wBalance}
            onChange={(e) => setWBalance(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums text-[#0B1528] dark:text-white"
          />
          <button
            type="submit"
            className="col-span-2 sm:col-span-1 py-2 px-3 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            style={{ backgroundColor: accent }}
          >
            <Plus className="w-3.5 h-3.5" />
            Crear
          </button>
          {wType === 'credit' && (
            <div className="col-span-2 sm:col-span-5 grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                max={31}
                placeholder="Día de cierre"
                value={wClosing}
                onChange={(e) => setWClosing(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0B1528] dark:text-white"
              />
              <input
                type="number"
                min={1}
                max={31}
                placeholder="Día vencimiento"
                value={wDue}
                onChange={(e) => setWDue(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0B1528] dark:text-white"
              />
            </div>
          )}
        </form>
      </section>

      {/* Strategic Debt Optimizer + Wealth Projector */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="bg-[#0B1528] text-white rounded-3xl p-5 border border-slate-800 shadow-lg space-y-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Optimizador Automático de Deudas
            </span>
            <h2 className="text-base font-extrabold mt-0.5">Avalancha vs. Bola de Nieve</h2>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1.5">
              <label htmlFor="debt-extra">Aporte extra mensual disponible</label>
              <strong className={`text-emerald-400 tabular-nums ${blurCls}`}>
                {formatMoney(extraMonthlyDebtPay, state.country)}/mes
              </strong>
            </div>
            <input
              id="debt-extra"
              type="range"
              min={0}
              max={sliderMaxExtra}
              step={Math.max(50, Math.round(sliderMaxExtra / 40))}
              value={extraMonthlyDebtPay}
              onChange={(e) => setExtraMonthlyDebtPay(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </div>

          {state.debts.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">Agrega al menos una deuda abajo para simular tu fecha libre de deudas.</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-white/5 border border-emerald-500/30 space-y-1">
                  <span className="flex items-center gap-1.5 text-emerald-300 font-bold">
                    <Flame className="w-3.5 h-3.5" /> Avalancha (mayor tasa)
                  </span>
                  <p className="text-base font-extrabold text-white">{debtSim.avalanche.debtFreeDateLabel}</p>
                  <p className={`text-[11px] text-slate-400 tabular-nums ${blurCls}`}>
                    Intereses: {formatMoney(debtSim.avalanche.totalInterest, state.country)}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/5 border border-sky-500/30 space-y-1">
                  <span className="flex items-center gap-1.5 text-sky-300 font-bold">
                    <Snowflake className="w-3.5 h-3.5" /> Bola de Nieve (menor saldo)
                  </span>
                  <p className="text-base font-extrabold text-white">{debtSim.snowball.debtFreeDateLabel}</p>
                  <p className={`text-[11px] text-slate-400 tabular-nums ${blurCls}`}>
                    Intereses: {formatMoney(debtSim.snowball.totalInterest, state.country)}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs flex items-center justify-between gap-2">
                <span className="text-emerald-200 font-semibold">Ahorro total en intereses vs. pagos mínimos:</span>
                <strong className={`text-emerald-300 font-extrabold tabular-nums ${blurCls}`}>
                  {formatMoney(debtSim.savedVsMinimum, state.country)}
                </strong>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Orden recomendado de liquidación (Avalancha):
                </p>
                {debtSim.avalanche.payoffOrder.map((p, idx) => (
                  <div key={p.id} className="flex items-center justify-between text-xs bg-white/5 px-3 py-2 rounded-xl">
                    <span className="font-semibold text-white">
                      {idx + 1}. {p.name}
                    </span>
                    <span className="text-emerald-300 font-bold">Mes {p.paidMonth}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <WealthProjectionSvg
          initialLiquid={totalLiquid}
          monthlySavings={Math.max(0, metrics.monthlySavings)}
          country={state.country}
          privacyMode={privacyMode}
        />
      </div>

      {/* Debts List + Savings Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-rose-500" />
            <div>
              <h2 className="text-sm font-extrabold text-[#0B1528] dark:text-white">Préstamos y deuda con interés</h2>
              <p className={`text-xs text-slate-500 dark:text-slate-400 tabular-nums ${blurCls}`}>
                Costo anual en intereses: <strong className="text-rose-500">{formatMoney(totalAnnualInterest, state.country)}</strong>
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {state.debts.map((d) => (
              <div key={d.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#0B1528] dark:text-white">{d.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300">
                      {d.annualRatePct.toFixed(1)}% anual
                    </span>
                  </div>
                  <p className={`text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums ${blurCls}`}>
                    Saldo: <strong>{formatMoney(d.balance, state.country)}</strong> · Pago mín.:{' '}
                    {formatMoney(d.monthlyPayment, state.country)}/mes
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteDebt(d.id)}
                  aria-label="Eliminar deuda"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={submitDebt} className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Nombre deuda"
              value={debtName}
              onChange={(e) => setDebtName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0B1528] dark:text-white"
            />
            <input
              type="number"
              placeholder="Saldo"
              value={debtBalance}
              onChange={(e) => setDebtBalance(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums text-[#0B1528] dark:text-white"
            />
            <input
              type="number"
              step="0.1"
              placeholder="% tasa anual"
              value={debtRate}
              onChange={(e) => setDebtRate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums text-[#0B1528] dark:text-white"
            />
            <input
              type="number"
              placeholder="Pago mínimo/mes"
              value={debtMinPay}
              onChange={(e) => setDebtMinPay(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums text-[#0B1528] dark:text-white"
            />
            <select
              value={debtKind}
              onChange={(e) => setDebtKind(e.target.value as DebtItem['kind'])}
              className="px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0B1528] dark:text-white"
            >
              <option value="tarjeta">Tarjeta</option>
              <option value="prestamo">Préstamo</option>
              <option value="hipoteca">Hipoteca</option>
            </select>
            <button
              type="submit"
              className="py-2 px-3 rounded-xl bg-[#0B1528] dark:bg-white text-white dark:text-[#0B1528] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Añadir deuda
            </button>
          </form>
        </section>

        <section className="bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-emerald-500" />
            <h2 className="text-sm font-extrabold text-[#0B1528] dark:text-white">Metas de ahorro</h2>
          </div>

          <div className="space-y-3">
            {state.goals.map((g) => {
              const pct = Math.min(100, (g.currentAmount / Math.max(1, g.targetAmount)) * 100);
              const quickAdd = Math.max(100, Math.round(g.targetAmount * 0.05));
              return (
                <div key={g.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-[#0B1528] dark:text-white">{g.name}</p>
                      <p className={`text-[11px] text-slate-500 dark:text-slate-400 tabular-nums ${blurCls}`}>
                        {formatMoney(g.currentAmount, state.country)} de {formatMoney(g.targetAmount, state.country)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDepositGoal(g.id, quickAdd)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-[#0B1528] dark:text-white cursor-pointer tabular-nums"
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
                  <div className="h-2.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: accent }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={submitGoal} className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="Nueva meta"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0B1528] dark:text-white"
            />
            <input
              type="number"
              placeholder="Objetivo"
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums text-[#0B1528] dark:text-white"
            />
            <input
              type="number"
              placeholder="Inicial"
              value={goalCurrent}
              onChange={(e) => setGoalCurrent(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums text-[#0B1528] dark:text-white"
            />
            <button
              type="submit"
              className="sm:col-span-3 py-2 px-3 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              <Plus className="w-3.5 h-3.5" />
              Crear meta
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

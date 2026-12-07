import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Repeat,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { COUNTRIES } from '../config/countries';
import type { RecurringExpense, Transaction, UserFinancialState, WalletAccount } from '../types/finance';
import { convertCurrency, formatCurrencyAmount, getWalletCurrency } from '../utils/currency';
import { formatMonthLabel, shiftMonthKey } from '../utils/diagnostics';
import { formatMoney } from '../utils/formatters';

interface FinancialCalendarViewProps {
  state: UserFinancialState;
  selectedMonth: string;
  privacyMode: boolean;
  onChangeMonth: (ym: string) => void;
}

interface DaySummary {
  day: number;
  dateStr: string;
  incomes: Transaction[];
  expenses: Transaction[];
  recurringDue: RecurringExpense[];
  creditClosings: WalletAccount[];
  creditDues: WalletAccount[];
}

export default function FinancialCalendarView({
  state,
  selectedMonth,
  privacyMode,
  onChangeMonth,
}: FinancialCalendarViewProps) {
  const [yStr, mStr] = selectedMonth.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const month = Number(mStr) || new Date().getMonth() + 1;
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayOffset = (new Date(year, month - 1, 1).getDay() + 6) % 7; // Monday = 0

  const today = new Date();
  const isCurrentMonth =
    today.getFullYear() === year && today.getMonth() + 1 === month;
  const initialDay = isCurrentMonth ? Math.min(daysInMonth, today.getDate()) : 1;

  const [selectedDay, setSelectedDay] = useState<number>(initialDay);

  const blurCls = privacyMode ? 'blur-sm select-none' : '';
  const baseCurrency = COUNTRIES[state.country].currency;

  const dayMap = useMemo(() => {
    const map = new Map<number, DaySummary>();
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      map.set(d, {
        day: d,
        dateStr,
        incomes: [],
        expenses: [],
        recurringDue: [],
        creditClosings: [],
        creditDues: [],
      });
    }

    for (const tx of state.transactions) {
      if (!tx.date.startsWith(selectedMonth)) continue;
      const d = Number(tx.date.slice(8, 10));
      const entry = map.get(d);
      if (!entry) continue;
      if (tx.type === 'income') entry.incomes.push(tx);
      if (tx.type === 'expense') entry.expenses.push(tx);
    }

    for (const rec of state.recurring) {
      const clamped = Math.min(daysInMonth, Math.max(1, rec.billingDay));
      map.get(clamped)?.recurringDue.push(rec);
    }

    for (const w of state.wallets) {
      if (w.type !== 'credit') continue;
      if (w.closingDay) {
        const clamped = Math.min(daysInMonth, Math.max(1, w.closingDay));
        map.get(clamped)?.creditClosings.push(w);
      }
      if (w.dueDay) {
        const clamped = Math.min(daysInMonth, Math.max(1, w.dueDay));
        map.get(clamped)?.creditDues.push(w);
      }
    }

    return map;
  }, [state.transactions, state.recurring, state.wallets, selectedMonth, daysInMonth, year, month]);

  // Calculate immediate cash liquidity (bank + cash wallets) vs upcoming obligations in month
  const liquidityAlert = useMemo(() => {
    const immediateLiquidity = state.wallets
      .filter((w) => w.type === 'bank' || w.type === 'cash')
      .reduce(
        (sum, w) =>
          sum + convertCurrency(w.balance, getWalletCurrency(w, state.country), baseCurrency, state.exchangeRates),
        0
      );

    const pendingRecurring = state.recurring
      .filter((r) => r.lastPaidMonth !== selectedMonth)
      .reduce((s, r) => s + r.amount, 0);

    const creditCardsPayable = state.wallets
      .filter((w) => w.type === 'credit')
      .reduce(
        (sum, w) =>
          sum +
          Math.abs(
            convertCurrency(w.balance, getWalletCurrency(w, state.country), baseCurrency, state.exchangeRates)
          ),
        0
      );

    const monthlyDebtMins = state.debts.reduce((s, d) => s + d.monthlyPayment, 0);
    const totalCommitments = pendingRecurring + creditCardsPayable + monthlyDebtMins;

    return {
      immediateLiquidity,
      totalCommitments,
      shortfall: Math.max(0, totalCommitments - immediateLiquidity),
      isAlert: totalCommitments > immediateLiquidity && totalCommitments > 0,
    };
  }, [state.wallets, state.recurring, state.debts, state.country, state.exchangeRates, baseCurrency, selectedMonth]);

  const activeDay = dayMap.get(Math.min(daysInMonth, selectedDay)) || dayMap.get(1);

  return (
    <div className="space-y-4">
      {/* Liquidity vs upcoming dues alert */}
      <div
        className={`rounded-2xl p-4 border flex items-start gap-3 ${
          liquidityAlert.isAlert
            ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-900 dark:text-rose-200'
            : 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
        }`}
      >
        {liquidityAlert.isAlert ? (
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        )}
        <div className="text-xs leading-relaxed">
          <p className="font-extrabold">
            {liquidityAlert.isAlert
              ? 'Alerta de flujo: tus vencimientos próximos superan tu liquidez inmediata'
              : 'Liquidez saludable para tus vencimientos del mes'}
          </p>
          <p className={`mt-0.5 opacity-90 tabular-nums ${blurCls}`}>
            Disponible (banco + efectivo): <strong>{formatMoney(liquidityAlert.immediateLiquidity, state.country)}</strong> ·
            Compromisos programados (tarjetas, deudas y fijos):{' '}
            <strong>{formatMoney(liquidityAlert.totalCommitments, state.country)}</strong>
            {liquidityAlert.isAlert && (
              <>
                {' '}
                · Faltante estimado: <strong>{formatMoney(liquidityAlert.shortfall, state.country)}</strong>
              </>
            )}
          </p>
        </div>
      </div>

      {/* Month Calendar Card */}
      <section className="bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-emerald-500" />
            <h3 className="text-sm font-extrabold text-[#0B1528] dark:text-white">
              Calendario Financiero · {formatMonthLabel(selectedMonth)}
            </h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, -1))}
              aria-label="Mes anterior"
              className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, 1))}
              aria-label="Mes siguiente"
              className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Ingresos
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Gastos
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-500" /> Suscripciones
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Cierre / Venc. Tarjeta
          </span>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
            <div key={d} className="text-[10px] font-bold uppercase tracking-wider text-slate-400 py-1">
              {d}
            </div>
          ))}

          {Array.from({ length: firstDayOffset }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-12 sm:h-14" />
          ))}

          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
            const info = dayMap.get(day);
            const hasInc = (info?.incomes.length || 0) > 0;
            const hasExp = (info?.expenses.length || 0) > 0;
            const hasRec = (info?.recurringDue.length || 0) > 0;
            const hasCard = (info?.creditClosings.length || 0) + (info?.creditDues.length || 0) > 0;
            const isSel = selectedDay === day;

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`h-12 sm:h-14 rounded-2xl border flex flex-col items-center justify-between p-1.5 transition-all cursor-pointer ${
                  isSel
                    ? 'bg-[#0B1528] text-white border-[#0B1528] dark:bg-emerald-500 dark:text-[#0B1528] dark:border-emerald-400 shadow-sm'
                    : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-[#0B1528] dark:text-slate-200 hover:border-slate-400'
                }`}
              >
                <span className="text-xs font-extrabold tabular-nums">{day}</span>
                <div className="flex items-center gap-0.5 min-h-[6px]">
                  {hasInc && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                  {hasExp && <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
                  {hasRec && <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />}
                  {hasCard && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Day Details */}
        {activeDay && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <p className="text-xs font-extrabold text-[#0B1528] dark:text-white">
              Detalle del día {activeDay.day} ({activeDay.dateStr})
            </p>

            {activeDay.incomes.length === 0 &&
            activeDay.expenses.length === 0 &&
            activeDay.recurringDue.length === 0 &&
            activeDay.creditClosings.length === 0 &&
            activeDay.creditDues.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                Sin movimientos ni vencimientos programados en esta fecha.
              </p>
            ) : (
              <div className="space-y-2">
                {activeDay.creditDues.map((w) => (
                  <div
                    key={`due-${w.id}`}
                    className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200">
                      <CreditCard className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Vencimiento tarjeta: {w.name}</span>
                    </div>
                    <strong className={`tabular-nums text-amber-900 dark:text-amber-200 ${blurCls}`}>
                      {formatCurrencyAmount(Math.abs(w.balance), getWalletCurrency(w, state.country))}
                    </strong>
                  </div>
                ))}

                {activeDay.creditClosings.map((w) => (
                  <div
                    key={`close-${w.id}`}
                    className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/70 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                      <CreditCard className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>Cierre de estado de cuenta: {w.name}</span>
                    </div>
                    <span className="text-[11px] font-bold text-slate-500">Día corte</span>
                  </div>
                ))}

                {activeDay.recurringDue.map((r) => (
                  <div
                    key={`rec-${r.id}`}
                    className="p-3 rounded-2xl bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-500/30 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 font-bold text-violet-900 dark:text-violet-200">
                      <Repeat className="w-4 h-4 text-violet-600 shrink-0" />
                      <span>Cobro recurrente: {r.name}</span>
                    </div>
                    <strong className={`tabular-nums text-violet-900 dark:text-violet-200 ${blurCls}`}>
                      {formatMoney(r.amount, state.country)}
                    </strong>
                  </div>
                ))}

                {activeDay.incomes.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200">
                      <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{tx.description}</span>
                    </div>
                    <strong className={`tabular-nums text-emerald-700 dark:text-emerald-300 ${blurCls}`}>
                      +{formatMoney(tx.amount, state.country)}
                    </strong>
                  </div>
                ))}

                {activeDay.expenses.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 font-bold text-rose-900 dark:text-rose-200">
                      <TrendingDown className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{tx.description}</span>
                    </div>
                    <strong className={`tabular-nums text-rose-700 dark:text-rose-300 ${blurCls}`}>
                      -{formatMoney(tx.amount, state.country)}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

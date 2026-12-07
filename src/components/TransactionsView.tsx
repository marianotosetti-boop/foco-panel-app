import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  CalendarDays,
  Car,
  CreditCard,
  Download,
  Home,
  List,
  Pencil,
  Plus,
  ShoppingCart,
  Sparkles,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { ExpenseCategory, Transaction, TransactionType, UserFinancialState } from '../types/finance';
import { exportTransactionsCsv } from '../utils/exporters';
import { formatMoney } from '../utils/formatters';
import FinancialCalendarView from './FinancialCalendarView';

interface TransactionsViewProps {
  state: UserFinancialState;
  selectedMonth: string;
  privacyMode: boolean;
  initialViewMode?: 'list' | 'calendar';
  onChangeMonth: (ym: string) => void;
  onAdd: (tx: Omit<Transaction, 'id'>) => void;
  onUpdate: (tx: Transaction) => void;
  onDelete: (id: string) => void;
}

const EXPENSE_CATEGORIES: { id: ExpenseCategory; label: string }[] = [
  { id: 'alimentacion', label: 'Alimentación' },
  { id: 'vivienda', label: 'Vivienda' },
  { id: 'transporte', label: 'Transporte' },
  { id: 'servicios', label: 'Servicios' },
  { id: 'ocio', label: 'Ocio' },
  { id: 'deudas', label: 'Deudas' },
  { id: 'otros', label: 'Otros' },
];

const INCOME_CATEGORIES: { id: ExpenseCategory; label: string }[] = [
  { id: 'salario', label: 'Salario' },
  { id: 'freelance', label: 'Freelance' },
  { id: 'rendimientos', label: 'Rendimientos' },
  { id: 'otros', label: 'Otros' },
];

function CategoryIcon({ category }: { category: ExpenseCategory }) {
  const cls = 'w-4 h-4';
  switch (category) {
    case 'vivienda': return <Home className={cls} />;
    case 'alimentacion': return <ShoppingCart className={cls} />;
    case 'transporte': return <Car className={cls} />;
    case 'servicios': return <Zap className={cls} />;
    case 'ocio': return <Sparkles className={cls} />;
    case 'deudas': return <CreditCard className={cls} />;
    case 'salario': return <Briefcase className={cls} />;
    case 'rendimientos':
    case 'freelance': return <TrendingUp className={cls} />;
    case 'transferencia': return <ArrowLeftRight className={cls} />;
    default: return <CreditCard className={cls} />;
  }
}

export default function TransactionsView({
  state,
  selectedMonth,
  privacyMode,
  initialViewMode = 'list',
  onChangeMonth,
  onAdd,
  onUpdate,
  onDelete,
}: TransactionsViewProps) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>(initialViewMode);
  useEffect(() => {
    setViewMode(initialViewMode);
  }, [initialViewMode]);

  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<ExpenseCategory>('alimentacion');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [walletId, setWalletId] = useState(state.wallets[0]?.id || 'w-bank');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [monthFilter, setMonthFilter] = useState<string>(selectedMonth);
  const [walletFilter, setWalletFilter] = useState<string>('all');

  const blurCls = privacyMode ? 'blur-sm select-none' : '';
  const accent = state.whiteLabel.enabled ? state.whiteLabel.accentColor : '#10B981';

  const availableMonths = useMemo(() => {
    const set = new Set(state.transactions.map((t) => t.date.slice(0, 7)));
    return Array.from(set).sort().reverse();
  }, [state.transactions]);

  const filteredTransactions = useMemo(() => {
    return state.transactions
      .filter((t) => (monthFilter === 'all' ? true : t.date.startsWith(monthFilter)))
      .filter((t) => (walletFilter === 'all' ? true : t.walletId === walletFilter || t.toWalletId === walletFilter))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.transactions, monthFilter, walletFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return;

    const payload = {
      type,
      category: type === 'transfer' ? 'transferencia' : category,
      amount: num,
      description: description.trim() || (type === 'income' ? 'Ingreso registrado' : 'Gasto rápido'),
      date,
      walletId,
    };

    if (editingId) {
      onUpdate({ id: editingId, ...payload });
      setEditingId(null);
    } else {
      onAdd(payload);
    }

    setAmount('');
    setDescription('');
  };

  const startEdit = (tx: Transaction) => {
    setEditingId(tx.id);
    setType(tx.type);
    setCategory(tx.category);
    setAmount(String(tx.amount));
    setDescription(tx.description);
    setDate(tx.date);
    if (tx.walletId) setWalletId(tx.walletId);
  };

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 bg-white dark:bg-[#0F172A] px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[#0B1528] dark:bg-white text-white dark:text-[#0B1528]'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            Movimientos
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === 'calendar'
                ? 'bg-[#0B1528] dark:bg-white text-white dark:text-[#0B1528]'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Calendario
          </button>
        </div>
        <span className="hidden sm:inline text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          Flujo diario, suscripciones y vencimientos
        </span>
      </div>

      {viewMode === 'calendar' ? (
        <FinancialCalendarView
          state={state}
          selectedMonth={selectedMonth}
          privacyMode={privacyMode}
          onChangeMonth={onChangeMonth}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#0B1528] dark:text-white">
            {editingId ? 'Editar movimiento' : 'Registro en 2 toques'}
          </h2>
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                setCategory('alimentacion');
              }}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                type === 'expense' ? 'bg-rose-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Gasto
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                setCategory('salario');
              }}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                type === 'income' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Ingreso
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B1528] dark:bg-white text-white dark:text-[#0B1528] border-transparent'
                    : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                <CategoryIcon category={cat.id} />
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          <input
            type="number"
            min={1}
            step="any"
            required
            placeholder="Monto"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold tabular-nums text-[#0B1528] dark:text-white"
          />
          <input
            type="text"
            placeholder="Concepto (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#0B1528] dark:text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#0B1528] dark:text-white"
            >
              {state.wallets.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0B1528] dark:text-white"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 py-3 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: accent }}
          >
            <Plus className="w-4 h-4" />
            {editingId ? 'Guardar cambios' : type === 'expense' ? 'Registrar gasto' : 'Registrar ingreso'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setAmount('');
                setDescription('');
              }}
              className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <section className="lg:col-span-7 bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#0B1528] dark:text-white">Historial</h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportTransactionsCsv(state)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-emerald-400 text-xs font-bold text-[#0B1528] dark:text-white flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-500" />
              Excel (.csv)
            </button>
            <select
              value={walletFilter}
              onChange={(e) => setWalletFilter(e.target.value)}
              aria-label="Filtrar por cuenta"
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-[#0B1528] dark:text-white"
            >
              <option value="all">Todas las cuentas</option>
              {state.wallets.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Filtrar por mes"
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-[#0B1528] dark:text-white"
            >
              <option value="all">Todos los meses</option>
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>{ym}</option>
              ))}
            </select>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
            No hay movimientos con este filtro.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredTransactions.map((tx) => {
              const walletName = state.wallets.find((w) => w.id === tx.walletId)?.name;
              return (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        tx.type === 'income'
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : tx.type === 'transfer'
                            ? 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <CategoryIcon category={tx.category} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0B1528] dark:text-white truncate">{tx.description}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {tx.date} · {tx.category}{walletName ? ` · ${walletName}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs sm:text-sm font-extrabold tabular-nums ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : tx.type === 'transfer'
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-[#0B1528] dark:text-white'
                      } ${blurCls}`}
                    >
                      {tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄ ' : '-'}
                      {formatMoney(tx.amount, state.country)}
                    </span>
                    <button
                      type="button"
                      onClick={() => startEdit(tx)}
                      aria-label="Editar"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(tx.id)}
                      aria-label="Eliminar"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
        </div>
      )}
    </div>
  );
}

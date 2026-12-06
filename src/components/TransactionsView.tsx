import { useState, useMemo } from 'react';
import {
  Briefcase,
  Car,
  CreditCard,
  Home,
  Pencil,
  Plus,
  ShoppingCart,
  Sparkles,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { ExpenseCategory, Transaction, TransactionType, UserFinancialState } from '../types/finance';
import { formatMoney } from '../utils/formatters';

interface TransactionsViewProps {
  state: UserFinancialState;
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
    case 'vivienda':
      return <Home className={cls} />;
    case 'alimentacion':
      return <ShoppingCart className={cls} />;
    case 'transporte':
      return <Car className={cls} />;
    case 'servicios':
      return <Zap className={cls} />;
    case 'ocio':
      return <Sparkles className={cls} />;
    case 'deudas':
      return <CreditCard className={cls} />;
    case 'salario':
      return <Briefcase className={cls} />;
    case 'rendimientos':
    case 'freelance':
      return <TrendingUp className={cls} />;
    default:
      return <CreditCard className={cls} />;
  }
}

export default function TransactionsView({
  state,
  onAdd,
  onUpdate,
  onDelete,
}: TransactionsViewProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<ExpenseCategory>('alimentacion');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [monthFilter, setMonthFilter] = useState<string>('all');

  const accent = state.whiteLabel.enabled ? state.whiteLabel.accentColor : '#10B981';

  const availableMonths = useMemo(() => {
    const set = new Set(state.transactions.map((t) => t.date.slice(0, 7)));
    return Array.from(set).sort().reverse();
  }, [state.transactions]);

  const filteredTransactions = useMemo(() => {
    return state.transactions
      .filter((t) => (monthFilter === 'all' ? true : t.date.startsWith(monthFilter)))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.transactions, monthFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return;

    const payload = {
      type,
      category,
      amount: num,
      description: description.trim() || (type === 'income' ? 'Ingreso registrado' : 'Gasto rápido'),
      date,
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
  };

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <div className="space-y-5">
      {/* 2-Tap Quick Registration Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#0B1528]">
            {editingId ? 'Editar movimiento' : 'Registro en 2 toques'}
          </h2>
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                setCategory('alimentacion');
              }}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                type === 'expense' ? 'bg-rose-600 text-white' : 'text-slate-600'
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
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                type === 'income' ? 'bg-emerald-600 text-white' : 'text-slate-600'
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
                    ? 'bg-[#0B1528] text-white border-[#0B1528]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                <CategoryIcon category={cat.id} />
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="number"
            min={1}
            step="any"
            required
            placeholder="Monto"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="text"
            placeholder="Concepto (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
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
              className="px-4 py-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      {/* Transactions List */}
      <section className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-extrabold text-[#0B1528]">Historial de movimientos</h2>
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filtrar por mes"
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
          >
            <option value="all">Todos los meses</option>
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>{ym}</option>
            ))}
          </select>
        </div>

        {filteredTransactions.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">No hay movimientos en este periodo.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTransactions.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.type === 'income'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <CategoryIcon category={tx.category} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0B1528] truncate">{tx.description}</p>
                    <p className="text-[11px] text-slate-400">
                      {tx.date} · {tx.category}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-xs sm:text-sm font-extrabold tabular-nums ${
                      tx.type === 'income' ? 'text-emerald-600' : 'text-[#0B1528]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatMoney(tx.amount, state.country)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(tx)}
                    aria-label="Editar"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(tx.id)}
                    aria-label="Eliminar"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

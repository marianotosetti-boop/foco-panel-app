import { useState } from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  Car,
  CreditCard,
  Home,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { COUNTRIES } from '../config/countries';
import type { ExpenseCategory, Transaction, TransactionType, UserFinancialState } from '../types/finance';
import { formatMoney } from '../utils/formatters';
import { parseMagicTransaction } from '../utils/magicParser';

interface QuickActionSheetProps {
  isOpen: boolean;
  state: UserFinancialState;
  onClose: () => void;
  onSubmit: (tx: Omit<Transaction, 'id'>) => void;
}

const EXPENSE_CATS: { id: ExpenseCategory; label: string }[] = [
  { id: 'alimentacion', label: 'Comida' },
  { id: 'vivienda', label: 'Vivienda' },
  { id: 'transporte', label: 'Transporte' },
  { id: 'servicios', label: 'Servicios' },
  { id: 'ocio', label: 'Ocio' },
  { id: 'deudas', label: 'Deudas' },
  { id: 'otros', label: 'Otros' },
];

const INCOME_CATS: { id: ExpenseCategory; label: string }[] = [
  { id: 'salario', label: 'Salario' },
  { id: 'freelance', label: 'Freelance' },
  { id: 'rendimientos', label: 'Rendimientos' },
  { id: 'otros', label: 'Otros' },
];

function CatIcon({ cat }: { cat: ExpenseCategory }) {
  const cls = 'w-3.5 h-3.5';
  switch (cat) {
    case 'vivienda': return <Home className={cls} />;
    case 'alimentacion': return <ShoppingCart className={cls} />;
    case 'transporte': return <Car className={cls} />;
    case 'servicios': return <Zap className={cls} />;
    case 'ocio': return <Sparkles className={cls} />;
    case 'deudas': return <CreditCard className={cls} />;
    case 'salario': return <Briefcase className={cls} />;
    case 'freelance':
    case 'rendimientos': return <TrendingUp className={cls} />;
    default: return <ArrowLeftRight className={cls} />;
  }
}

export default function QuickActionSheet({ isOpen, state, onClose, onSubmit }: QuickActionSheetProps) {
  const [magicText, setMagicText] = useState('');
  const [magicHints, setMagicHints] = useState<string[]>([]);
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<ExpenseCategory>('alimentacion');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [walletId, setWalletId] = useState<string>(state.wallets[0]?.id || 'w-bank');
  const [toWalletId, setToWalletId] = useState<string>(state.wallets[1]?.id || 'w-inv');

  if (!isOpen) return null;

  const countryCfg = COUNTRIES[state.country];
  const baseUnit = Math.max(50, Math.round(countryCfg.defaultIncome / 100));
  const quickAmounts = [baseUnit, baseUnit * 2, baseUnit * 5, baseUnit * 10];
  const accent = state.whiteLabel.enabled ? state.whiteLabel.accentColor : '#10B981';

  const handleMagicChange = (val: string) => {
    setMagicText(val);
    if (!val.trim()) {
      setMagicHints([]);
      return;
    }
    const parsed = parseMagicTransaction(val, state.wallets);
    setType(parsed.type);
    setCategory(parsed.category);
    if (parsed.amount !== null) setAmount(String(parsed.amount));
    if (parsed.walletId) setWalletId(parsed.walletId);
    if (parsed.description) setDescription(parsed.description);
    setMagicHints(parsed.detectedHints);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return;

    onSubmit({
      type,
      category: type === 'transfer' ? 'transferencia' : category,
      amount: num,
      description:
        description.trim() ||
        (type === 'transfer'
          ? 'Transferencia entre cuentas'
          : type === 'income'
            ? 'Ingreso rápido'
            : 'Gasto rápido'),
      date: new Date().toISOString().slice(0, 10),
      walletId,
      toWalletId: type === 'transfer' ? toWalletId : undefined,
    });

    setMagicText('');
    setMagicHints([]);
    setAmount('');
    setDescription('');
    onClose();
  };

  const cats = type === 'expense' ? EXPENSE_CATS : INCOME_CATS;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="animate-sheet-up bg-white dark:bg-[#0F172A] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden safe-bottom-nav">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#0B1528] dark:text-white">Registro rápido</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel rápido"
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          {/* Natural Language Magic Input */}
          <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 space-y-2">
            <label htmlFor="magic-tx-input" className="flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">
              <Wand2 className="w-3.5 h-3.5" />
              Carga Mágica (lenguaje natural)
            </label>
            <input
              id="magic-tx-input"
              type="text"
              placeholder='Ej: "supermercado 450 tarjeta" o "sueldo 2500 banco"'
              value={magicText}
              onChange={(e) => handleMagicChange(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-slate-900 text-xs font-medium text-[#0B1528] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {magicHints.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {magicHints.map((h) => (
                  <span
                    key={h}
                    className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold"
                  >
                    {h}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Type Switch */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
            {[
              { id: 'expense' as const, label: 'Gasto', activeCls: 'bg-rose-600 text-white' },
              { id: 'income' as const, label: 'Ingreso', activeCls: 'bg-emerald-600 text-white' },
              { id: 'transfer' as const, label: 'Transferir', activeCls: 'bg-sky-600 text-white' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setType(t.id);
                  if (t.id === 'expense') setCategory('alimentacion');
                  if (t.id === 'income') setCategory('salario');
                }}
                className={`py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  type === t.id ? t.activeCls : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Amount + Quick chips */}
          <div className="space-y-2">
            <input
              type="number"
              min={1}
              step="any"
              required
              autoFocus
              placeholder={`Monto en ${countryCfg.currency}`}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xl font-extrabold tabular-nums text-[#0B1528] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <div className="flex flex-wrap gap-1.5">
              {quickAmounts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setAmount(String(q))}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-bold tabular-nums text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  +{formatMoney(q, state.country)}
                </button>
              ))}
            </div>
          </div>

          {/* Categories (for income / expense) */}
          {type !== 'transfer' && (
            <div className="flex flex-wrap gap-1.5">
              {cats.map((c) => {
                const active = category === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B1528] dark:bg-white text-white dark:text-[#0B1528] border-transparent'
                        : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <CatIcon cat={c.id} />
                    {c.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Wallet selectors */}
          <div className={`grid gap-3 ${type === 'transfer' ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                {type === 'transfer' ? 'Desde cuenta' : 'Cuenta / Billetera'}
              </label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#0B1528] dark:text-white"
              >
                {state.wallets.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>

            {type === 'transfer' ? (
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  Hacia cuenta
                </label>
                <select
                  value={toWalletId}
                  onChange={(e) => setToWalletId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#0B1528] dark:text-white"
                >
                  {state.wallets.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  Nota opcional
                </label>
                <input
                  type="text"
                  placeholder="Ej. Supermercado"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0B1528] dark:text-white"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl text-white font-bold text-sm shadow-md hover:opacity-95 transition-opacity cursor-pointer"
            style={{ backgroundColor: accent }}
          >
            Guardar en 1 toque
          </button>
        </form>
      </div>
    </div>
  );
}

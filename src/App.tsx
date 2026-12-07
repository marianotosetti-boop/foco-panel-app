import { useEffect, useState } from 'react';
import { ArrowRight, Plus, Sparkles, X } from 'lucide-react';
import AppHeader from './components/AppHeader';
import BottomNav, { type AppTab } from './components/BottomNav';
import BudgetsRecurringView from './components/BudgetsRecurringView';
import DesktopSidebar from './components/DesktopSidebar';
import DiagnosticsView from './components/DiagnosticsView';
import ExecutivePdfReport from './components/ExecutivePdfReport';
import OnboardingWizard from './components/OnboardingWizard';
import OverviewView from './components/OverviewView';
import PinLockScreen from './components/PinLockScreen';
import PwaInstallBanner from './components/PwaInstallBanner';
import QuickActionSheet from './components/QuickActionSheet';
import SettingsModal from './components/SettingsModal';
import TransactionsView from './components/TransactionsView';
import WalletsDebtsGoalsView from './components/WalletsDebtsGoalsView';
import { COUNTRIES } from './config/countries';
import type {
  BudgetCategoryKey,
  CountryCode,
  DebtItem,
  EcosystemBridgeSuggestion,
  ExchangeRatesPerUsd,
  RecurringExpense,
  SavingsGoal,
  Transaction,
  UserFinancialState,
  WalletAccount,
  WhiteLabelConfig,
} from './types/finance';
import { convertCurrency, getWalletCurrency } from './utils/currency';
import { getMonthKey } from './utils/diagnostics';
import { formatMoney } from './utils/formatters';
import {
  createSampleState,
  getTotalLiquidFromWallets,
  loadInitialState,
  loadTheme,
  parseEcosystemBridgeParams,
  saveState,
  saveTheme,
} from './utils/storage';

export default function App() {
  const [state, setState] = useState<UserFinancialState>(() => loadInitialState());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const t = loadTheme();
    saveTheme(t);
    return t;
  });
  const [privacyMode, setPrivacyMode] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(() => getMonthKey());
  const [activeTab, setActiveTab] = useState<AppTab>('resumen');
  const [transactionsViewMode, setTransactionsViewMode] = useState<'list' | 'calendar'>('list');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      return p.get('accion') === 'nuevo-gasto';
    } catch {
      return false;
    }
  });
  const [unlocked, setUnlocked] = useState<boolean>(() => !state.pinHash);
  const [bridgeSuggestion, setBridgeSuggestion] = useState<EcosystemBridgeSuggestion | null>(() =>
    parseEcosystemBridgeParams()
  );

  useEffect(() => {
    saveState(state);
  }, [state]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    saveTheme(next);
  };

  if (state.onboarded && state.pinHash && !unlocked) {
    const pinBrand = state.whiteLabel.enabled ? state.whiteLabel.brandName : 'Mi Panel FocoFinanciero';
    const pinAccent = state.whiteLabel.enabled ? state.whiteLabel.accentColor : '#10B981';
    return (
      <PinLockScreen
        expectedHash={state.pinHash}
        brandName={pinBrand}
        accentColor={pinAccent}
        onUnlock={() => setUnlocked(true)}
        onResetApp={() => {
          localStorage.removeItem('foco_panel_app_state_v1');
          setState(createSampleState('MX', false));
          setUnlocked(true);
        }}
      />
    );
  }

  if (!state.onboarded) {
    return (
      <OnboardingWizard
        initialCountry={state.country}
        whiteLabel={state.whiteLabel}
        onExploreDemo={(demoCountry) => {
          setState((prev) => ({
            ...createSampleState(demoCountry, true),
            whiteLabel: prev.whiteLabel,
          }));
        }}
        onComplete={({ country, liquidBalance, monthlyIncome, emergencyTargetMonths }) => {
          const base = createSampleState(country, true);
          const bankBal = Math.round(liquidBalance * 0.45);
          const invBal = Math.round(liquidBalance * 0.45);
          const cashBal = Math.max(0, liquidBalance - bankBal - invBal);
          const updatedWallets = base.wallets
            .filter((w) => w.id !== 'w-usd')
            .map((w) => {
              if (w.id === 'w-bank') return { ...w, balance: bankBal };
              if (w.id === 'w-inv') return { ...w, balance: invBal };
              if (w.id === 'w-cash') return { ...w, balance: cashBal };
              return w;
            });
          setState((prev) => ({
            ...base,
            liquidBalance,
            monthlyIncome,
            emergencyTargetMonths,
            wallets: updatedWallets,
            whiteLabel: prev.whiteLabel,
          }));
        }}
      />
    );
  }

  const accentColor = state.whiteLabel.enabled ? state.whiteLabel.accentColor : '#10B981';

  const applyWalletDelta = (
    wallets: WalletAccount[],
    tx: Omit<Transaction, 'id'>,
    sign: 1 | -1 = 1,
    country: CountryCode = state.country,
    rates: ExchangeRatesPerUsd = state.exchangeRates
  ): WalletAccount[] => {
    const baseCurrency = COUNTRIES[country].currency;
    return wallets.map((w) => {
      const wCurrency = getWalletCurrency(w, country);
      const convertedDelta = convertCurrency(tx.amount, baseCurrency, wCurrency, rates) * sign;
      if (tx.type === 'income' && w.id === tx.walletId) {
        return { ...w, balance: w.balance + convertedDelta };
      }
      if (tx.type === 'expense' && w.id === tx.walletId) {
        return { ...w, balance: w.balance - convertedDelta };
      }
      if (tx.type === 'transfer') {
        if (w.id === tx.walletId) return { ...w, balance: w.balance - convertedDelta };
        if (w.id === tx.toWalletId) return { ...w, balance: w.balance + convertedDelta };
      }
      return w;
    });
  };

  const addTransaction = (tx: Omit<Transaction, 'id'>) => {
    const newTx: Transaction = { ...tx, id: `tx-${Date.now()}` };
    setState((prev) => {
      const nextWallets = applyWalletDelta(prev.wallets, tx, 1, prev.country, prev.exchangeRates);
      return {
        ...prev,
        wallets: nextWallets,
        liquidBalance: getTotalLiquidFromWallets(nextWallets, prev.country, prev.exchangeRates),
        transactions: [newTx, ...prev.transactions],
      };
    });
  };

  const updateTransaction = (updated: Transaction) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) => (t.id === updated.id ? updated : t)),
    }));
  };

  const deleteTransaction = (id: string) => {
    setState((prev) => {
      const target = prev.transactions.find((t) => t.id === id);
      const nextWallets = target
        ? applyWalletDelta(prev.wallets, target, -1, prev.country, prev.exchangeRates)
        : prev.wallets;
      return {
        ...prev,
        wallets: nextWallets,
        liquidBalance: getTotalLiquidFromWallets(nextWallets, prev.country, prev.exchangeRates),
        transactions: prev.transactions.filter((t) => t.id !== id),
      };
    });
  };

  const addWallet = (w: Omit<WalletAccount, 'id'>) => {
    setState((prev) => {
      const nextWallets = [...prev.wallets, { ...w, id: `w-${Date.now()}` }];
      return {
        ...prev,
        wallets: nextWallets,
        liquidBalance: getTotalLiquidFromWallets(nextWallets, prev.country, prev.exchangeRates),
      };
    });
  };

  const updateWalletBalance = (id: string, balance: number) => {
    setState((prev) => {
      const nextWallets = prev.wallets.map((w) => (w.id === id ? { ...w, balance } : w));
      return {
        ...prev,
        wallets: nextWallets,
        liquidBalance: getTotalLiquidFromWallets(nextWallets, prev.country, prev.exchangeRates),
      };
    });
  };

  const deleteWallet = (id: string) => {
    setState((prev) => {
      const nextWallets = prev.wallets.filter((w) => w.id !== id);
      return {
        ...prev,
        wallets: nextWallets,
        liquidBalance: getTotalLiquidFromWallets(nextWallets, prev.country, prev.exchangeRates),
      };
    });
  };

  const addDebt = (debt: Omit<DebtItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      debts: [{ ...debt, id: `debt-${Date.now()}` }, ...prev.debts],
    }));
  };

  const deleteDebt = (id: string) => {
    setState((prev) => ({
      ...prev,
      debts: prev.debts.filter((d) => d.id !== id),
    }));
  };

  const addGoal = (goal: Omit<SavingsGoal, 'id'>) => {
    setState((prev) => ({
      ...prev,
      goals: [{ ...goal, id: `goal-${Date.now()}` }, ...prev.goals],
    }));
  };

  const depositGoal = (id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id ? { ...g, currentAmount: Math.min(g.targetAmount, g.currentAmount + delta) } : g
      ),
    }));
  };

  const deleteGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
  };

  const updateBudgetLimit = (category: BudgetCategoryKey, limit: number) => {
    setState((prev) => {
      const exists = prev.budgets.some((b) => b.category === category);
      const nextBudgets = exists
        ? prev.budgets.map((b) => (b.category === category ? { ...b, limit } : b))
        : [...prev.budgets, { category, limit }];
      return { ...prev, budgets: nextBudgets };
    });
  };

  const addRecurring = (item: Omit<RecurringExpense, 'id'>) => {
    setState((prev) => ({
      ...prev,
      recurring: [...prev.recurring, { ...item, id: `rec-${Date.now()}` }],
    }));
  };

  const deleteRecurring = (id: string) => {
    setState((prev) => ({
      ...prev,
      recurring: prev.recurring.filter((r) => r.id !== id),
    }));
  };

  const payRecurringThisMonth = (item: RecurringExpense) => {
    const currentYm = getMonthKey();
    if (item.lastPaidMonth === currentYm) return;
    const tx: Omit<Transaction, 'id'> = {
      type: 'expense',
      category: item.category,
      description: `${item.name} (pago fijo)`,
      amount: item.amount,
      date: new Date().toISOString().slice(0, 10),
      walletId: item.walletId || state.wallets[0]?.id,
    };
    setState((prev) => {
      const nextWallets = applyWalletDelta(prev.wallets, tx, 1, prev.country, prev.exchangeRates);
      return {
        ...prev,
        wallets: nextWallets,
        liquidBalance: getTotalLiquidFromWallets(nextWallets, prev.country, prev.exchangeRates),
        transactions: [{ ...tx, id: `tx-${Date.now()}` }, ...prev.transactions],
        recurring: prev.recurring.map((r) =>
          r.id === item.id ? { ...r, lastPaidMonth: currentYm } : r
        ),
      };
    });
  };

  const handleAcceptBridgeSuggestion = () => {
    if (!bridgeSuggestion) return;
    const originText = bridgeSuggestion.origin ? ` (${bridgeSuggestion.origin.toUpperCase()})` : '';
    if (bridgeSuggestion.kind === 'meta') {
      addGoal({
        name: `Meta importada${originText}`,
        targetAmount: bridgeSuggestion.amount,
        currentAmount: 0,
      });
    } else {
      addDebt({
        name: `Deuda importada${originText}`,
        balance: bridgeSuggestion.amount,
        annualRatePct: COUNTRIES[bridgeSuggestion.country].highRateThreshold,
        monthlyPayment: Math.max(1, Math.round(bridgeSuggestion.amount * 0.05)),
        kind: 'tarjeta',
      });
    }
    setBridgeSuggestion(null);
    setActiveTab('billeteras');
  };

  const handleChangeCountry = (code: CountryCode) => {
    setState((prev) => ({ ...prev, country: code }));
  };

  const handleUpdateWhiteLabel = (wl: WhiteLabelConfig) => {
    setState((prev) => ({ ...prev, whiteLabel: wl }));
  };

  const handleResetSample = () => {
    setState((prev) => ({
      ...createSampleState(prev.country, true),
      whiteLabel: prev.whiteLabel,
    }));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#060D1A] flex flex-col transition-colors duration-200">
      <AppHeader
        country={state.country}
        whiteLabel={state.whiteLabel}
        theme={theme}
        privacyMode={privacyMode}
        onToggleTheme={toggleTheme}
        onTogglePrivacy={() => setPrivacyMode((p) => !p)}
        onPrintPdf={() => window.print()}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 pt-5 lg:flex lg:gap-6 items-start no-print">
        <DesktopSidebar
          activeTab={activeTab}
          accentColor={accentColor}
          onSelect={setActiveTab}
          onQuickAdd={() => setQuickOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="flex-1 min-w-0 safe-main-padding transition-opacity duration-200">
          <PwaInstallBanner accentColor={accentColor} />

          {/* Ecosystem Bridge Banner from ?pais=...&meta=...&origen=... or ?pais=...&deuda=... */}
          {bridgeSuggestion && (
            <div className="mb-4 bg-[#0B1528] text-white rounded-2xl p-4 border border-emerald-500/40 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-extrabold">
                    Simulación recibida desde {COUNTRIES[bridgeSuggestion.country].portalName}
                    {bridgeSuggestion.origin ? ` (${bridgeSuggestion.origin.toUpperCase()})` : ''}
                  </p>
                  <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                    ¿Quieres agregar esta {bridgeSuggestion.kind === 'meta' ? 'meta de ahorro/inversión' : 'deuda'} de{' '}
                    <strong>{formatMoney(bridgeSuggestion.amount, bridgeSuggestion.country)}</strong> a tu panel?
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleAcceptBridgeSuggestion}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1528] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  Agregar en 1 clic <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setBridgeSuggestion(null)}
                  aria-label="Descartar sugerencia"
                  className="p-1.5 rounded-lg bg-white/10 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'resumen' && (
            <OverviewView
              state={state}
              selectedMonth={selectedMonth}
              privacyMode={privacyMode}
              onChangeMonth={setSelectedMonth}
              onNavigateDiagnostics={() => setActiveTab('diagnostico')}
              onNavigateWallets={() => setActiveTab('billeteras')}
              onNavigateCalendar={() => {
                setTransactionsViewMode('calendar');
                setActiveTab('movimientos');
              }}
            />
          )}

          {activeTab === 'movimientos' && (
            <TransactionsView
              state={state}
              selectedMonth={selectedMonth}
              privacyMode={privacyMode}
              initialViewMode={transactionsViewMode}
              onChangeMonth={setSelectedMonth}
              onAdd={addTransaction}
              onUpdate={updateTransaction}
              onDelete={deleteTransaction}
            />
          )}

          {activeTab === 'presupuestos' && (
            <BudgetsRecurringView
              state={state}
              selectedMonth={selectedMonth}
              privacyMode={privacyMode}
              onUpdateBudgetLimit={updateBudgetLimit}
              onAddRecurring={addRecurring}
              onDeleteRecurring={deleteRecurring}
              onPayRecurringThisMonth={payRecurringThisMonth}
            />
          )}

          {activeTab === 'billeteras' && (
            <WalletsDebtsGoalsView
              state={state}
              privacyMode={privacyMode}
              onAddWallet={addWallet}
              onUpdateWalletBalance={updateWalletBalance}
              onDeleteWallet={deleteWallet}
              onAddDebt={addDebt}
              onDeleteDebt={deleteDebt}
              onAddGoal={addGoal}
              onDepositGoal={depositGoal}
              onDeleteGoal={deleteGoal}
            />
          )}

          {activeTab === 'diagnostico' && (
            <DiagnosticsView state={state} privacyMode={privacyMode} />
          )}
        </main>
      </div>

      {/* Floating Quick Action Button (+) */}
      <button
        type="button"
        onClick={() => setQuickOpen(true)}
        aria-label="Registrar movimiento rápido"
        style={{ backgroundColor: accentColor, bottom: 'calc(4.75rem + env(safe-area-inset-bottom))' }}
        className="lg:hidden fixed right-4 z-40 w-13 h-13 rounded-2xl text-white shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer no-print"
      >
        <Plus className="w-6 h-6" strokeWidth={2.75} />
      </button>

      <BottomNav
        activeTab={activeTab}
        accentColor={accentColor}
        onSelect={setActiveTab}
      />

      <QuickActionSheet
        isOpen={quickOpen}
        state={state}
        onClose={() => setQuickOpen(false)}
        onSubmit={addTransaction}
      />

      <SettingsModal
        isOpen={settingsOpen}
        state={state}
        onClose={() => setSettingsOpen(false)}
        onChangeCountry={handleChangeCountry}
        onUpdateExchangeRates={(rates) => {
          setState((prev) => ({
            ...prev,
            exchangeRates: rates,
            liquidBalance: getTotalLiquidFromWallets(prev.wallets, prev.country, rates),
          }));
        }}
        onUpdatePinHash={(pinHash) => {
          setState((prev) => ({ ...prev, pinHash }));
          setUnlocked(true);
        }}
        onUpdateWhiteLabel={handleUpdateWhiteLabel}
        onRestoreBackup={(restored) => setState(restored)}
        onResetSample={handleResetSample}
        onPrintPdf={() => window.print()}
      />

      {/* Executive Print / PDF View */}
      <ExecutivePdfReport state={state} selectedMonth={selectedMonth} />
    </div>
  );
}

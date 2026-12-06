import { useEffect, useState } from 'react';
import AppHeader from './components/AppHeader';
import BottomNav, { type AppTab } from './components/BottomNav';
import DebtsGoalsView from './components/DebtsGoalsView';
import DiagnosticsView from './components/DiagnosticsView';
import OnboardingWizard from './components/OnboardingWizard';
import OverviewView from './components/OverviewView';
import SettingsModal from './components/SettingsModal';
import TransactionsView from './components/TransactionsView';
import type { CountryCode, DebtItem, SavingsGoal, Transaction, UserFinancialState, WhiteLabelConfig } from './types/finance';
import { createSampleState, loadInitialState, saveState } from './utils/storage';

export default function App() {
  const [state, setState] = useState<UserFinancialState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<AppTab>('resumen');
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    saveState(state);
  }, [state]);

  if (!state.onboarded) {
    return (
      <OnboardingWizard
        initialCountry={state.country}
        whiteLabel={state.whiteLabel}
        onComplete={({ country, liquidBalance, monthlyIncome, emergencyTargetMonths }) => {
          const base = createSampleState(country, true);
          setState((prev) => ({
            ...base,
            liquidBalance,
            monthlyIncome,
            emergencyTargetMonths,
            whiteLabel: prev.whiteLabel,
          }));
        }}
      />
    );
  }

  const accentColor = state.whiteLabel.enabled ? state.whiteLabel.accentColor : '#10B981';

  const addTransaction = (tx: Omit<Transaction, 'id'>) => {
    const newTx: Transaction = { ...tx, id: `tx-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      liquidBalance:
        tx.type === 'income' ? prev.liquidBalance + tx.amount : Math.max(0, prev.liquidBalance - tx.amount),
      transactions: [newTx, ...prev.transactions],
    }));
  };

  const updateTransaction = (updated: Transaction) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) => (t.id === updated.id ? updated : t)),
    }));
  };

  const deleteTransaction = (id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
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
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <AppHeader
        country={state.country}
        whiteLabel={state.whiteLabel}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 pt-5 safe-main-padding">
        {activeTab === 'resumen' && (
          <OverviewView
            state={state}
            onUpdateLiquidBalance={(val) => setState((prev) => ({ ...prev, liquidBalance: val }))}
            onNavigateDiagnostics={() => setActiveTab('diagnostico')}
          />
        )}

        {activeTab === 'movimientos' && (
          <TransactionsView
            state={state}
            onAdd={addTransaction}
            onUpdate={updateTransaction}
            onDelete={deleteTransaction}
          />
        )}

        {activeTab === 'deudas' && (
          <DebtsGoalsView
            state={state}
            onAddDebt={addDebt}
            onDeleteDebt={deleteDebt}
            onAddGoal={addGoal}
            onDepositGoal={depositGoal}
            onDeleteGoal={deleteGoal}
          />
        )}

        {activeTab === 'diagnostico' && <DiagnosticsView state={state} />}
      </main>

      <BottomNav
        activeTab={activeTab}
        accentColor={accentColor}
        onSelect={setActiveTab}
      />

      <SettingsModal
        isOpen={settingsOpen}
        state={state}
        onClose={() => setSettingsOpen(false)}
        onChangeCountry={handleChangeCountry}
        onUpdateWhiteLabel={handleUpdateWhiteLabel}
        onRestoreBackup={(restored) => setState(restored)}
        onResetSample={handleResetSample}
      />
    </div>
  );
}

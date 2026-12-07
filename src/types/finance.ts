export type CountryCode = 'MX' | 'ES' | 'US' | 'CO' | 'CL';

export type CurrencyCode = 'MXN' | 'EUR' | 'USD' | 'COP' | 'CLP';

export type ExchangeRatesPerUsd = Record<CurrencyCode, number>;

export type TransactionType = 'income' | 'expense' | 'transfer';

export type ExpenseCategory =
  | 'vivienda'
  | 'alimentacion'
  | 'transporte'
  | 'servicios'
  | 'ocio'
  | 'deudas'
  | 'otros'
  | 'salario'
  | 'freelance'
  | 'rendimientos'
  | 'transferencia';

export type WalletType = 'bank' | 'cash' | 'investment' | 'credit';

export interface WalletAccount {
  id: string;
  name: string;
  type: WalletType;
  balance: number;
  currency?: CurrencyCode;
  closingDay?: number;
  dueDay?: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  category: ExpenseCategory;
  description: string;
  amount: number;
  date: string; // YYYY-MM-DD
  walletId?: string;
  toWalletId?: string;
}

export interface DebtItem {
  id: string;
  name: string;
  balance: number;
  annualRatePct: number;
  monthlyPayment: number;
  kind: 'tarjeta' | 'prestamo' | 'hipoteca';
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
}

export type BudgetCategoryKey =
  | 'vivienda'
  | 'alimentacion'
  | 'transporte'
  | 'servicios'
  | 'ocio'
  | 'deudas'
  | 'otros';

export interface CategoryBudget {
  category: BudgetCategoryKey;
  limit: number;
}

export interface RecurringExpense {
  id: string;
  name: string;
  category: BudgetCategoryKey;
  amount: number;
  billingDay: number;
  walletId?: string;
  lastPaidMonth?: string; // YYYY-MM
}

export interface WhiteLabelConfig {
  enabled: boolean;
  brandName: string;
  subtitle: string;
  logoUrl: string;
  accentColor: string;
  contactUrl: string;
  ctaLabel: string;
  welcomeMessage?: string;
}

export interface EcosystemBridgeSuggestion {
  country: CountryCode;
  kind: 'meta' | 'deuda';
  amount: number;
  origin?: string;
}

export interface UserFinancialState {
  onboarded: boolean;
  country: CountryCode;
  liquidBalance: number;
  monthlyIncome: number;
  emergencyTargetMonths: number;
  wallets: WalletAccount[];
  exchangeRates: ExchangeRatesPerUsd;
  pinHash?: string;
  transactions: Transaction[];
  debts: DebtItem[];
  goals: SavingsGoal[];
  budgets: CategoryBudget[];
  recurring: RecurringExpense[];
  whiteLabel: WhiteLabelConfig;
  updatedAt: string;
}

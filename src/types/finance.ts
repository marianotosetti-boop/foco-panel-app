export type CountryCode = 'MX' | 'ES' | 'US' | 'CO' | 'CL';

export type TransactionType = 'income' | 'expense';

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
  | 'rendimientos';

export interface Transaction {
  id: string;
  type: TransactionType;
  category: ExpenseCategory;
  description: string;
  amount: number;
  date: string; // YYYY-MM-DD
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

export interface WhiteLabelConfig {
  enabled: boolean;
  brandName: string;
  subtitle: string;
  logoUrl: string;
  accentColor: string;
  contactUrl: string;
  ctaLabel: string;
}

export interface UserFinancialState {
  onboarded: boolean;
  country: CountryCode;
  liquidBalance: number;
  monthlyIncome: number;
  emergencyTargetMonths: number;
  transactions: Transaction[];
  debts: DebtItem[];
  goals: SavingsGoal[];
  whiteLabel: WhiteLabelConfig;
  updatedAt: string;
}

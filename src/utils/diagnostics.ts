import { COUNTRIES } from '../config/countries';
import type { UserFinancialState } from '../types/finance';
import { formatMoney } from './formatters';
import { getConsolidatedNetWorth, getTotalLiquidFromWallets } from './storage';

export interface DiagnosticCard {
  id: string;
  severity: 'opportunity' | 'warning' | 'growth';
  badge: string;
  title: string;
  description: string;
  metricLabel: string;
  metricValue: string;
  actionUrl: string;
  actionLabel: string;
}

export interface HealthScoreBreakdown {
  totalScore: number; // 0-100
  label: string;
  savingsScore: number; // 0-35
  emergencyScore: number; // 0-35
  debtScore: number; // 0-30
  savingsRatePct: number;
  emergencyMonthsCovered: number;
  debtToIncomePct: number;
}

export function getMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonthKey(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  const raw = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function computeMonthlyMetrics(state: UserFinancialState, monthKey = getMonthKey()) {
  const monthTx = state.transactions.filter((t) => t.date.startsWith(monthKey));

  const txIncome = monthTx
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const monthlyExpenses = monthTx
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const effectiveIncome = txIncome > 0 ? txIncome : state.monthlyIncome;
  const monthlySavings = effectiveIncome - monthlyExpenses;
  const savingsRatePct = effectiveIncome > 0 ? (monthlySavings / effectiveIncome) * 100 : 0;

  const walletLiquid =
    state.wallets.length > 0
      ? getTotalLiquidFromWallets(state.wallets, state.country, state.exchangeRates)
      : state.liquidBalance;
  const effectiveLiquid = walletLiquid > 0 ? walletLiquid : state.liquidBalance;

  const baseExpenseForEmergency =
    monthlyExpenses > 0 ? monthlyExpenses : Math.max(1, state.monthlyIncome * 0.65);
  const emergencyTarget = baseExpenseForEmergency * state.emergencyTargetMonths;
  const emergencyMonthsCovered = effectiveLiquid / baseExpenseForEmergency;
  const emergencyProgressPct = Math.min(100, (effectiveLiquid / Math.max(1, emergencyTarget)) * 100);

  const totalDebtBalance = state.debts.reduce((sum, d) => sum + d.balance, 0);
  const totalMonthlyDebtPayments = state.debts.reduce((sum, d) => sum + d.monthlyPayment, 0);
  const totalMonthlyDebtInterest = state.debts.reduce(
    (sum, d) => sum + (d.balance * (d.annualRatePct / 100)) / 12,
    0
  );

  const netLiquidWorth =
    state.wallets.length > 0
      ? getConsolidatedNetWorth(state.wallets, totalDebtBalance, state.country, state.exchangeRates)
      : state.liquidBalance - totalDebtBalance;

  // Rule 50/30/20 split based on expenses in month
  const needsCats = new Set(['vivienda', 'alimentacion', 'servicios', 'transporte', 'deudas']);
  const wantsCats = new Set(['ocio', 'otros']);
  const needsSpent = monthTx
    .filter((t) => t.type === 'expense' && needsCats.has(t.category))
    .reduce((s, t) => s + t.amount, 0);
  const wantsSpent = monthTx
    .filter((t) => t.type === 'expense' && wantsCats.has(t.category))
    .reduce((s, t) => s + t.amount, 0);

  return {
    effectiveIncome,
    monthlyExpenses,
    monthlySavings,
    savingsRatePct,
    effectiveLiquid,
    baseExpenseForEmergency,
    emergencyTarget,
    emergencyMonthsCovered,
    emergencyProgressPct,
    totalDebtBalance,
    totalMonthlyDebtPayments,
    totalMonthlyDebtInterest,
    netLiquidWorth,
    needsSpent,
    wantsSpent,
  };
}

export function computeHealthScore(state: UserFinancialState, monthKey = getMonthKey()): HealthScoreBreakdown {
  const m = computeMonthlyMetrics(state, monthKey);

  // Pillar 1: Savings Rate (target >= 20%) -> up to 35 pts
  const savingsRatio = Math.max(0, Math.min(1, m.savingsRatePct / 20));
  const savingsScore = Math.round(savingsRatio * 35);

  // Pillar 2: Emergency Fund (target 3-6 months, ideal >= 4 months) -> up to 35 pts
  const targetMonths = Math.max(3, state.emergencyTargetMonths);
  const emgRatio = Math.max(0, Math.min(1, m.emergencyMonthsCovered / targetMonths));
  const emergencyScore = Math.round(emgRatio * 35);

  // Pillar 3: Debt-to-Income Ratio (ideal < 30%; 0% = 30pts, >= 50% = 0pts) -> up to 30 pts
  const dtiPct = m.effectiveIncome > 0 ? (m.totalMonthlyDebtPayments / m.effectiveIncome) * 100 : 0;
  let debtRatio = 1;
  if (dtiPct > 30) {
    debtRatio = Math.max(0, 1 - (dtiPct - 30) / 25);
  } else if (dtiPct > 15) {
    debtRatio = 1 - ((dtiPct - 15) / 15) * 0.2;
  }
  const debtScore = Math.round(debtRatio * 30);

  const totalScore = Math.max(0, Math.min(100, savingsScore + emergencyScore + debtScore));
  const label =
    totalScore >= 80
      ? 'Excelente'
      : totalScore >= 60
        ? 'Saludable'
        : totalScore >= 40
          ? 'En mejora'
          : 'Atención prioritaria';

  return {
    totalScore,
    label,
    savingsScore,
    emergencyScore,
    debtScore,
    savingsRatePct: m.savingsRatePct,
    emergencyMonthsCovered: m.emergencyMonthsCovered,
    debtToIncomePct: dtiPct,
  };
}

export function getLast6MonthsCashflow(state: UserFinancialState, anchorYm = getMonthKey()) {
  const result: { ym: string; label: string; income: number; expense: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const ym = shiftMonthKey(anchorYm, -i);
    const [y, m] = ym.split('-').map(Number);
    const shortLabel = new Date(y, (m || 1) - 1, 1)
      .toLocaleDateString('es-ES', { month: 'short' })
      .replace('.', '');
    const txs = state.transactions.filter((t) => t.date.startsWith(ym));
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    result.push({
      ym,
      label: shortLabel.charAt(0).toUpperCase() + shortLabel.slice(1),
      income,
      expense,
    });
  }
  return result;
}

export function generateDiagnostics(state: UserFinancialState): DiagnosticCard[] {
  const country = COUNTRIES[state.country];
  const m = computeMonthlyMetrics(state);
  const cards: DiagnosticCard[] = [];

  if (m.emergencyMonthsCovered >= 2) {
    const idleExcess = Math.max(
      Math.round(m.effectiveLiquid - m.baseExpenseForEmergency * 2),
      Math.round(m.effectiveLiquid * 0.5)
    );
    cards.push({
      id: 'idle-cash',
      severity: 'opportunity',
      badge: 'Liquidez ociosa detectada',
      title: country.idleCashRoutes.title,
      description: country.idleCashRoutes.description,
      metricLabel: 'Monto sugerido a rentabilizar',
      metricValue: formatMoney(idleExcess, state.country),
      actionUrl: `${country.portalUrl}${country.idleCashRoutes.path}?monto=${idleExcess}`,
      actionLabel: country.idleCashRoutes.cta,
    });
  }

  const highRateDebt = state.debts.find((d) => d.annualRatePct >= country.highRateThreshold && d.balance > 0);
  if (highRateDebt) {
    const annualCost = Math.round(highRateDebt.balance * (highRateDebt.annualRatePct / 100));
    cards.push({
      id: 'high-debt',
      severity: 'warning',
      badge: `Alerta tasa ${highRateDebt.annualRatePct.toFixed(1)}%`,
      title: country.debtRoutes.title,
      description: `${highRateDebt.name}: ${country.debtRoutes.description}`,
      metricLabel: 'Costo estimado en intereses / año',
      metricValue: formatMoney(annualCost, state.country),
      actionUrl: `${country.portalUrl}${country.debtRoutes.path}?monto=${Math.round(highRateDebt.balance)}`,
      actionLabel: country.debtRoutes.cta,
    });
  }

  if (m.savingsRatePct >= 15 || m.effectiveLiquid >= m.baseExpenseForEmergency * 3) {
    const suggestedHousingValue = Math.round(m.effectiveLiquid * 4.5);
    cards.push({
      id: 'mortgage-capacity',
      severity: 'growth',
      badge: 'Capacidad patrimonial',
      title: country.mortgageRoutes.title,
      description: country.mortgageRoutes.description,
      metricLabel: 'Capacidad de ahorro mensual',
      metricValue: formatMoney(Math.max(0, m.monthlySavings), state.country),
      actionUrl: `${country.portalUrl}${country.mortgageRoutes.path}?monto=${suggestedHousingValue}`,
      actionLabel: country.mortgageRoutes.cta,
    });
  }

  if (cards.length === 0) {
    cards.push({
      id: 'starter-emergency',
      severity: 'opportunity',
      badge: 'Primer paso recomendado',
      title: 'Construye tu colchón de 3 a 6 meses en cuenta líquida remunerada',
      description:
        'Antes de asumir deudas o inversiones ilíquidas, reúne al menos 3 meses de gastos fijos en un instrumento con liquidez diaria y respaldo regulado.',
      metricLabel: 'Meta inicial sugerida',
      metricValue: formatMoney(m.emergencyTarget, state.country),
      actionUrl: `${country.portalUrl}${country.idleCashRoutes.path}?monto=${Math.round(m.emergencyTarget)}`,
      actionLabel: country.idleCashRoutes.cta,
    });
  }

  return cards;
}

export interface FinancialMilestone {
  id: string;
  label: string;
  achieved: boolean;
  progressLabel: string;
}

export interface FireProjection {
  annualExpenses: number;
  fireTarget: number;
  currentWealth: number;
  monthlySavings: number;
  progressPct: number;
  yearsToFire: number | null; // null if monthlySavings <= 0 and not yet reached
}

export function computeMilestonesAndFire(
  state: UserFinancialState,
  monthKey = getMonthKey(),
  realAnnualReturnPct = 7
): { milestones: FinancialMilestone[]; fire: FireProjection } {
  const m = computeMonthlyMetrics(state, monthKey);
  const health = computeHealthScore(state, monthKey);

  const milestones: FinancialMilestone[] = [
    {
      id: 'emg-1',
      label: 'Fondo emergencia 1 mes',
      achieved: m.emergencyMonthsCovered >= 1,
      progressLabel: `${m.emergencyMonthsCovered.toFixed(1)}/1.0 m`,
    },
    {
      id: 'emg-3',
      label: 'Fondo 3+ meses',
      achieved: m.emergencyMonthsCovered >= 3,
      progressLabel: `${m.emergencyMonthsCovered.toFixed(1)}/3.0 m`,
    },
    {
      id: 'sav-20',
      label: 'Ahorro ≥ 20%',
      achieved: m.savingsRatePct >= 20,
      progressLabel: `${Math.max(0, m.savingsRatePct).toFixed(0)}%/20%`,
    },
    {
      id: 'debt-20',
      label: 'Deuda controlada < 20%',
      achieved: health.debtToIncomePct < 20,
      progressLabel: `${health.debtToIncomePct.toFixed(0)}% DTI`,
    },
  ];

  const annualExpenses = Math.max(12, m.baseExpenseForEmergency * 12);
  const fireTarget = annualExpenses * 25; // Regla del 4% (25x gastos anuales)
  const currentWealth = Math.max(0, m.netLiquidWorth);
  const monthlySavings = Math.max(0, m.monthlySavings);
  const progressPct = Math.min(100, (currentWealth / Math.max(1, fireTarget)) * 100);

  let yearsToFire: number | null = null;
  if (currentWealth >= fireTarget) {
    yearsToFire = 0;
  } else if (monthlySavings > 0) {
    const rMonth = Math.pow(1 + realAnnualReturnPct / 100, 1 / 12) - 1;
    let bal = currentWealth;
    let months = 0;
    const maxMonths = 600; // 50 years cap
    while (bal < fireTarget && months < maxMonths) {
      bal = (bal + monthlySavings) * (1 + rMonth);
      months += 1;
    }
    yearsToFire = Number((months / 12).toFixed(1));
  }

  return {
    milestones,
    fire: {
      annualExpenses,
      fireTarget,
      currentWealth,
      monthlySavings,
      progressPct,
      yearsToFire,
    },
  };
}


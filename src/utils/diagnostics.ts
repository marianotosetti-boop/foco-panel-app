import { COUNTRIES } from '../config/countries';
import type { UserFinancialState } from '../types/finance';
import { formatMoney } from './formatters';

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

export function computeMonthlyMetrics(state: UserFinancialState) {
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const currentTx = state.transactions.filter((t) => t.date.startsWith(ym));
  const list = currentTx.length > 0 ? currentTx : state.transactions;

  const txIncome = list
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const monthlyExpenses = list
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const effectiveIncome = txIncome > 0 ? txIncome : state.monthlyIncome;
  const monthlySavings = effectiveIncome - monthlyExpenses;
  const savingsRatePct = effectiveIncome > 0 ? (monthlySavings / effectiveIncome) * 100 : 0;

  const baseExpenseForEmergency = monthlyExpenses > 0 ? monthlyExpenses : Math.max(1, state.monthlyIncome * 0.65);
  const emergencyTarget = baseExpenseForEmergency * state.emergencyTargetMonths;
  const emergencyMonthsCovered = state.liquidBalance / baseExpenseForEmergency;
  const emergencyProgressPct = Math.min(100, (state.liquidBalance / Math.max(1, emergencyTarget)) * 100);

  const totalDebtBalance = state.debts.reduce((sum, d) => sum + d.balance, 0);
  const totalMonthlyDebtInterest = state.debts.reduce(
    (sum, d) => sum + (d.balance * (d.annualRatePct / 100)) / 12,
    0
  );

  return {
    effectiveIncome,
    monthlyExpenses,
    monthlySavings,
    savingsRatePct,
    baseExpenseForEmergency,
    emergencyTarget,
    emergencyMonthsCovered,
    emergencyProgressPct,
    totalDebtBalance,
    totalMonthlyDebtInterest,
    netLiquidWorth: state.liquidBalance - totalDebtBalance,
  };
}

export function generateDiagnostics(state: UserFinancialState): DiagnosticCard[] {
  const country = COUNTRIES[state.country];
  const m = computeMonthlyMetrics(state);
  const cards: DiagnosticCard[] = [];

  // 1. Efectivo ocioso > 2 meses sin invertir
  if (m.emergencyMonthsCovered >= 2) {
    const idleExcess = Math.max(
      Math.round(state.liquidBalance - m.baseExpenseForEmergency * 2),
      Math.round(state.liquidBalance * 0.5)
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

  // 2. Interés alto en tarjetas o préstamos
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

  // 3. Capacidad de hipoteca o ahorro a largo plazo
  if (m.savingsRatePct >= 15 || state.liquidBalance >= m.baseExpenseForEmergency * 3) {
    const suggestedHousingValue = Math.round(state.liquidBalance * 4.5);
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

  // Fallback card if user has low balance and no debts yet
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

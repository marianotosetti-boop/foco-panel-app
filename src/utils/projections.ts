import type { DebtItem } from '../types/finance';

export interface StrategySimulationResult {
  strategy: 'avalanche' | 'snowball' | 'minimum';
  months: number;
  debtFreeDateLabel: string;
  totalInterest: number;
  payoffOrder: { id: string; name: string; paidMonth: number }[];
}

function formatFutureMonth(monthsFromNow: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + monthsFromNow, 1);
  const str = target.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' });
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function simulateDebtStrategy(
  debts: DebtItem[],
  extraMonthly: number,
  strategy: 'avalanche' | 'snowball' | 'minimum'
): StrategySimulationResult {
  const active = debts.filter((d) => d.balance > 0);
  if (active.length === 0) {
    return {
      strategy,
      months: 0,
      debtFreeDateLabel: 'Sin deudas',
      totalInterest: 0,
      payoffOrder: [],
    };
  }

  const working = active.map((d) => ({
    id: d.id,
    name: d.name,
    balance: d.balance,
    monthlyRate: d.annualRatePct / 100 / 12,
    minPay: Math.max(1, d.monthlyPayment),
    paidMonth: 0,
  }));

  let totalInterest = 0;
  let month = 0;
  const maxMonths = 360;
  const payoffOrder: { id: string; name: string; paidMonth: number }[] = [];

  while (working.some((w) => w.balance > 0.01) && month < maxMonths) {
    month += 1;

    // 1. Accrue monthly interest
    for (const w of working) {
      if (w.balance > 0) {
        const interest = w.balance * w.monthlyRate;
        totalInterest += interest;
        w.balance += interest;
      }
    }

    // 2. Pay minimum payments first; freed minimums + extra become snowball pool
    let extraPool = strategy === 'minimum' ? 0 : Math.max(0, extraMonthly);
    for (const w of working) {
      if (w.balance > 0) {
        const pay = Math.min(w.balance, w.minPay);
        w.balance -= pay;
        if (w.balance <= 0.01) {
          extraPool += w.minPay - pay;
          w.balance = 0;
          if (!w.paidMonth) {
            w.paidMonth = month;
            payoffOrder.push({ id: w.id, name: w.name, paidMonth: month });
          }
        }
      } else if (strategy !== 'minimum') {
        extraPool += w.minPay;
      }
    }

    // 3. Allocate extraPool according to strategy
    if (extraPool > 0) {
      const remaining = working.filter((w) => w.balance > 0.01);
      remaining.sort((a, b) =>
        strategy === 'avalanche' ? b.monthlyRate - a.monthlyRate : a.balance - b.balance
      );
      for (const target of remaining) {
        if (extraPool <= 0) break;
        const pay = Math.min(target.balance, extraPool);
        target.balance -= pay;
        extraPool -= pay;
        if (target.balance <= 0.01) {
          target.balance = 0;
          if (!target.paidMonth) {
            target.paidMonth = month;
            payoffOrder.push({ id: target.id, name: target.name, paidMonth: month });
          }
        }
      }
    }
  }

  return {
    strategy,
    months: month,
    debtFreeDateLabel: month >= maxMonths ? '+30 años' : formatFutureMonth(month),
    totalInterest,
    payoffOrder,
  };
}

export function compareDebtStrategies(debts: DebtItem[], extraMonthly: number) {
  const avalanche = simulateDebtStrategy(debts, extraMonthly, 'avalanche');
  const snowball = simulateDebtStrategy(debts, extraMonthly, 'snowball');
  const minimum = simulateDebtStrategy(debts, 0, 'minimum');

  const savedVsMinimum = Math.max(0, minimum.totalInterest - avalanche.totalInterest);
  const avalancheAdvantageOverSnowball = Math.max(0, snowball.totalInterest - avalanche.totalInterest);

  return {
    avalanche,
    snowball,
    minimum,
    savedVsMinimum,
    avalancheAdvantageOverSnowball,
  };
}

export interface WealthYearPoint {
  year: number;
  cashOnly: number;
  invested: number;
}

export function projectWealthCurve(
  initialLiquid: number,
  monthlySavings: number,
  annualReturnPct: number,
  horizonYears: number
): WealthYearPoint[] {
  const safeMonthly = Math.max(0, monthlySavings);
  const rMonth = Math.pow(1 + annualReturnPct / 100, 1 / 12) - 1;
  const points: WealthYearPoint[] = [{ year: 0, cashOnly: initialLiquid, invested: initialLiquid }];

  let cash = initialLiquid;
  let inv = initialLiquid;
  for (let y = 1; y <= horizonYears; y++) {
    for (let m = 0; m < 12; m++) {
      cash += safeMonthly;
      inv = (inv + safeMonthly) * (1 + rMonth);
    }
    points.push({
      year: y,
      cashOnly: Math.round(cash),
      invested: Math.round(inv),
    });
  }
  return points;
}

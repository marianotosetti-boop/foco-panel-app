import { COUNTRIES } from '../config/countries';
import type { CountryCode, UserFinancialState } from '../types/finance';
import { DEFAULT_WHITE_LABEL, decodeBrandParam } from './brand';

const STORAGE_KEY = 'foco_panel_app_state_v1';

function getCurrentMonthDate(day: number): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(Math.min(28, Math.max(1, day))).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createSampleState(country: CountryCode = 'MX', onboarded = false): UserFinancialState {
  const cfg = COUNTRIES[country];
  const scale = cfg.defaultIncome / 28000;
  const round = (val: number) => Math.max(1, Math.round(val * scale));

  return {
    onboarded,
    country,
    liquidBalance: cfg.defaultLiquid,
    monthlyIncome: cfg.defaultIncome,
    emergencyTargetMonths: 4,
    transactions: [
      {
        id: 'tx-1',
        type: 'income',
        category: 'salario',
        description: 'Nómina mensual principal',
        amount: cfg.defaultIncome,
        date: getCurrentMonthDate(1),
      },
      {
        id: 'tx-2',
        type: 'expense',
        category: 'vivienda',
        description: 'Alquiler / Hipoteca mensual',
        amount: round(8500),
        date: getCurrentMonthDate(3),
      },
      {
        id: 'tx-3',
        type: 'expense',
        category: 'alimentacion',
        description: 'Supermercado y despensa',
        amount: round(4200),
        date: getCurrentMonthDate(6),
      },
      {
        id: 'tx-4',
        type: 'expense',
        category: 'servicios',
        description: 'Luz, internet y telefonía',
        amount: round(1600),
        date: getCurrentMonthDate(9),
      },
      {
        id: 'tx-5',
        type: 'expense',
        category: 'transporte',
        description: 'Gasolina y movilidad',
        amount: round(2100),
        date: getCurrentMonthDate(12),
      },
      {
        id: 'tx-6',
        type: 'expense',
        category: 'ocio',
        description: 'Salidas y suscripciones',
        amount: round(1800),
        date: getCurrentMonthDate(14),
      },
    ],
    debts: [
      {
        id: 'debt-1',
        name: 'Tarjeta Principal',
        balance: round(14000),
        annualRatePct: cfg.highRateThreshold + 12,
        monthlyPayment: round(1600),
        kind: 'tarjeta',
      },
      {
        id: 'debt-2',
        name: 'Préstamo Personal / Auto',
        balance: round(45000),
        annualRatePct: 14.5,
        monthlyPayment: round(2200),
        kind: 'prestamo',
      },
    ],
    goals: [
      {
        id: 'goal-1',
        name: 'Fondo de Emergencia',
        targetAmount: Math.round(round(18200) * 4),
        currentAmount: cfg.defaultLiquid,
      },
      {
        id: 'goal-2',
        name: 'Enganche / Inversión',
        targetAmount: round(120000),
        currentAmount: round(32000),
      },
    ],
    whiteLabel: { ...DEFAULT_WHITE_LABEL },
    updatedAt: new Date().toISOString(),
  };
}

export function loadInitialState(): UserFinancialState {
  let state: UserFinancialState | null = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserFinancialState;
      if (parsed && parsed.country && COUNTRIES[parsed.country]) {
        state = {
          ...createSampleState(parsed.country, true),
          ...parsed,
          whiteLabel: { ...DEFAULT_WHITE_LABEL, ...(parsed.whiteLabel || {}) },
        };
      }
    }
  } catch {
    state = null;
  }

  if (!state) {
    state = createSampleState('MX', false);
  }

  // Check ?brand=... URL parameter for automatic White-Label B2B activation
  try {
    const params = new URLSearchParams(window.location.search);
    const brandParam = params.get('brand');
    if (brandParam) {
      const decoded = decodeBrandParam(brandParam);
      if (decoded) {
        state = {
          ...state,
          whiteLabel: decoded,
        };
      }
    }
  } catch {}

  return state;
}

export function saveState(state: UserFinancialState): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...state,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {}
}

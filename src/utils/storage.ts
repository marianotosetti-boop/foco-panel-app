import { COUNTRIES } from '../config/countries';
import type {
  CountryCode,
  EcosystemBridgeSuggestion,
  ExchangeRatesPerUsd,
  UserFinancialState,
  WalletAccount,
} from '../types/finance';
import { DEFAULT_WHITE_LABEL, decodeBrandParam } from './brand';
import { convertCurrency, DEFAULT_RATES_PER_USD, getWalletCurrency } from './currency';

const STORAGE_KEY = 'foco_panel_app_state_v1';
const THEME_KEY = 'foco_panel_theme';

function getMonthDate(monthsAgo: number, day: number): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, Math.min(28, Math.max(1, day)));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function getTotalLiquidFromWallets(
  wallets: WalletAccount[],
  country: CountryCode = 'MX',
  rates: ExchangeRatesPerUsd = DEFAULT_RATES_PER_USD
): number {
  const targetCurrency = COUNTRIES[country].currency;
  return wallets
    .filter((w) => w.type !== 'credit')
    .reduce(
      (sum, w) => sum + convertCurrency(w.balance, getWalletCurrency(w, country), targetCurrency, rates),
      0
    );
}

export function getConsolidatedNetWorth(
  wallets: WalletAccount[],
  debtItemsTotal: number,
  country: CountryCode = 'MX',
  rates: ExchangeRatesPerUsd = DEFAULT_RATES_PER_USD
): number {
  const targetCurrency = COUNTRIES[country].currency;
  const assets = wallets
    .filter((w) => w.type !== 'credit')
    .reduce(
      (s, w) => s + convertCurrency(w.balance, getWalletCurrency(w, country), targetCurrency, rates),
      0
    );
  const creditCards = wallets
    .filter((w) => w.type === 'credit')
    .reduce(
      (s, w) => s + Math.abs(convertCurrency(w.balance, getWalletCurrency(w, country), targetCurrency, rates)),
      0
    );
  return assets - creditCards - debtItemsTotal;
}

export function createSampleState(country: CountryCode = 'MX', onboarded = false): UserFinancialState {
  const cfg = COUNTRIES[country];
  const scale = cfg.defaultIncome / 28000;
  const round = (val: number) => Math.max(1, Math.round(val * scale));

  const bankBal = Math.round(cfg.defaultLiquid * 0.45);
  const invBal = Math.round(cfg.defaultLiquid * 0.45);
  const usdReserve = country === 'US' ? 0 : 400;
  const usdConverted = convertCurrency(usdReserve, 'USD', cfg.currency, DEFAULT_RATES_PER_USD);
  const cashBal = Math.max(0, Math.round(cfg.defaultLiquid - bankBal - invBal - usdConverted));

  const wallets: WalletAccount[] = [
    { id: 'w-bank', name: 'Cuenta Bancaria Principal', type: 'bank', balance: bankBal, currency: cfg.currency },
    { id: 'w-inv', name: 'Inversiones / Rendimientos', type: 'investment', balance: invBal, currency: cfg.currency },
    ...(country !== 'US'
      ? [{ id: 'w-usd', name: 'Reserva en USD', type: 'investment' as const, balance: usdReserve, currency: 'USD' as const }]
      : []),
    { id: 'w-cash', name: 'Efectivo', type: 'cash', balance: cashBal, currency: cfg.currency },
    {
      id: 'w-cc',
      name: 'Tarjeta de Crédito',
      type: 'credit',
      balance: -round(4500),
      currency: cfg.currency,
      closingDay: 18,
      dueDay: 5,
    },
  ];

  // Generate 6 months of realistic history for the SVG Cashflow chart
  const transactions = [
    // Current month (0)
    { id: 'tx-1', type: 'income' as const, category: 'salario' as const, description: 'Nómina mensual principal', amount: cfg.defaultIncome, date: getMonthDate(0, 1), walletId: 'w-bank' },
    { id: 'tx-2', type: 'expense' as const, category: 'vivienda' as const, description: 'Alquiler / Hipoteca mensual', amount: round(8500), date: getMonthDate(0, 3), walletId: 'w-bank' },
    { id: 'tx-3', type: 'expense' as const, category: 'alimentacion' as const, description: 'Supermercado y despensa', amount: round(4200), date: getMonthDate(0, 6), walletId: 'w-cc' },
    { id: 'tx-4', type: 'expense' as const, category: 'servicios' as const, description: 'Luz, internet y telefonía', amount: round(1600), date: getMonthDate(0, 9), walletId: 'w-bank' },
    { id: 'tx-5', type: 'expense' as const, category: 'transporte' as const, description: 'Gasolina y movilidad', amount: round(2100), date: getMonthDate(0, 12), walletId: 'w-cash' },
    { id: 'tx-6', type: 'expense' as const, category: 'ocio' as const, description: 'Salidas y suscripciones', amount: round(1800), date: getMonthDate(0, 14), walletId: 'w-cc' },
    // Previous 5 months for 6-month Cashflow SVG chart
    { id: 'tx-m1-in', type: 'income' as const, category: 'salario' as const, description: 'Nómina mensual', amount: cfg.defaultIncome, date: getMonthDate(1, 1), walletId: 'w-bank' },
    { id: 'tx-m1-ex', type: 'expense' as const, category: 'vivienda' as const, description: 'Gastos fijos del mes', amount: round(16900), date: getMonthDate(1, 10), walletId: 'w-bank' },
    { id: 'tx-m2-in', type: 'income' as const, category: 'salario' as const, description: 'Nómina + bono', amount: round(31000), date: getMonthDate(2, 1), walletId: 'w-bank' },
    { id: 'tx-m2-ex', type: 'expense' as const, category: 'alimentacion' as const, description: 'Gastos totales mes', amount: round(19200), date: getMonthDate(2, 12), walletId: 'w-bank' },
    { id: 'tx-m3-in', type: 'income' as const, category: 'salario' as const, description: 'Nómina mensual', amount: cfg.defaultIncome, date: getMonthDate(3, 1), walletId: 'w-bank' },
    { id: 'tx-m3-ex', type: 'expense' as const, category: 'servicios' as const, description: 'Gastos totales mes', amount: round(17600), date: getMonthDate(3, 15), walletId: 'w-bank' },
    { id: 'tx-m4-in', type: 'income' as const, category: 'salario' as const, description: 'Nómina + freelance', amount: round(30200), date: getMonthDate(4, 1), walletId: 'w-bank' },
    { id: 'tx-m4-ex', type: 'expense' as const, category: 'transporte' as const, description: 'Gastos totales mes', amount: round(18400), date: getMonthDate(4, 14), walletId: 'w-bank' },
    { id: 'tx-m5-in', type: 'income' as const, category: 'salario' as const, description: 'Nómina mensual', amount: cfg.defaultIncome, date: getMonthDate(5, 1), walletId: 'w-bank' },
    { id: 'tx-m5-ex', type: 'expense' as const, category: 'ocio' as const, description: 'Gastos totales mes', amount: round(20400), date: getMonthDate(5, 18), walletId: 'w-bank' },
  ];

  return {
    onboarded,
    country,
    liquidBalance: cfg.defaultLiquid,
    monthlyIncome: cfg.defaultIncome,
    emergencyTargetMonths: 4,
    wallets,
    exchangeRates: { ...DEFAULT_RATES_PER_USD },
    transactions,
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
    budgets: [
      { category: 'vivienda', limit: round(9500) },
      { category: 'alimentacion', limit: round(5000) },
      { category: 'transporte', limit: round(2800) },
      { category: 'servicios', limit: round(2000) },
      { category: 'ocio', limit: round(2400) },
      { category: 'deudas', limit: round(3800) },
    ],
    recurring: [
      { id: 'rec-1', name: 'Alquiler / Hipoteca', category: 'vivienda', amount: round(8500), billingDay: 5, walletId: 'w-bank' },
      { id: 'rec-2', name: 'Internet Fibra + Móvil', category: 'servicios', amount: round(900), billingDay: 10, walletId: 'w-bank' },
      { id: 'rec-3', name: 'Streaming + Música', category: 'ocio', amount: round(420), billingDay: 15, walletId: 'w-cc' },
      { id: 'rec-4', name: 'Gimnasio', category: 'ocio', amount: round(650), billingDay: 1, walletId: 'w-cc' },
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
      const parsed = JSON.parse(raw) as Partial<UserFinancialState>;
      if (parsed && parsed.country && COUNTRIES[parsed.country]) {
        const defaults = createSampleState(parsed.country, true);
        state = {
          ...defaults,
          ...parsed,
          wallets: parsed.wallets && parsed.wallets.length > 0 ? parsed.wallets : defaults.wallets,
          exchangeRates: { ...DEFAULT_RATES_PER_USD, ...(parsed.exchangeRates || {}) },
          budgets: parsed.budgets && parsed.budgets.length > 0 ? parsed.budgets : defaults.budgets,
          recurring: parsed.recurring && parsed.recurring.length > 0 ? parsed.recurring : defaults.recurring,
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

    const paisParam = (params.get('pais') || params.get('country') || '').toUpperCase() as CountryCode;
    if (paisParam && COUNTRIES[paisParam]) {
      state = {
        ...state,
        country: paisParam,
      };
    }
  } catch {}

  return state;
}

export function parseEcosystemBridgeParams(): EcosystemBridgeSuggestion | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawPais = (params.get('pais') || params.get('country') || 'MX').toUpperCase() as CountryCode;
    const country: CountryCode = COUNTRIES[rawPais] ? rawPais : 'MX';
    const metaAmt = Number(params.get('meta') || params.get('monto') || params.get('inversion') || 0);
    const debtAmt = Number(params.get('deuda') || 0);
    const origin = params.get('origen') || undefined;

    if (Number.isFinite(metaAmt) && metaAmt > 0) {
      return { country, kind: 'meta', amount: metaAmt, origin };
    }
    if (Number.isFinite(debtAmt) && debtAmt > 0) {
      return { country, kind: 'deuda', amount: debtAmt, origin };
    }
  } catch {}
  return null;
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

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {}
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

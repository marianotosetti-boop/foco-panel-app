import { COUNTRIES } from '../config/countries';
import type { CountryCode, CurrencyCode, ExchangeRatesPerUsd, WalletAccount } from '../types/finance';

export const DEFAULT_RATES_PER_USD: ExchangeRatesPerUsd = {
  USD: 1,
  EUR: 0.92,
  MXN: 20.2,
  COP: 4350,
  CLP: 975,
};

const CURRENCY_LOCALE_MAP: Record<CurrencyCode, string> = {
  MXN: 'es-MX',
  EUR: 'es-ES',
  USD: 'en-US',
  COP: 'es-CO',
  CLP: 'es-CL',
};

export function getWalletCurrency(wallet: WalletAccount, fallbackCountry: CountryCode): CurrencyCode {
  return wallet.currency || COUNTRIES[fallbackCountry].currency;
}

export function convertCurrency(
  amount: number,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  rates: ExchangeRatesPerUsd = DEFAULT_RATES_PER_USD
): number {
  if (!Number.isFinite(amount)) return 0;
  if (fromCurrency === toCurrency) return amount;
  const fromRate = Math.max(0.0001, rates[fromCurrency] || DEFAULT_RATES_PER_USD[fromCurrency] || 1);
  const toRate = Math.max(0.0001, rates[toCurrency] || DEFAULT_RATES_PER_USD[toCurrency] || 1);
  const inUsd = amount / fromRate;
  return inUsd * toRate;
}

export function formatCurrencyAmount(amount: number, currency: CurrencyCode): string {
  if (!Number.isFinite(amount)) return '$0';
  const locale = CURRENCY_LOCALE_MAP[currency] || 'es-ES';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

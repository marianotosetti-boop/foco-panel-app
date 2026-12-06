import { COUNTRIES } from '../config/countries';
import type { CountryCode } from '../types/finance';

export function formatMoney(amount: number, country: CountryCode): string {
  const cfg = COUNTRIES[country];
  if (!Number.isFinite(amount)) return '$0';
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.currency,
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  }).format(Math.round(amount));
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return '0,0%';
  return `${value.toFixed(1).replace('.', ',')}%`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

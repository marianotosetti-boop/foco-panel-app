import { COUNTRIES } from '../config/countries';
import type { UserFinancialState } from '../types/finance';

function csvEscape(val: string | number): string {
  const str = String(val ?? '');
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsCsv(state: UserFinancialState): void {
  const cfg = COUNTRIES[state.country];
  const headers = ['Fecha', 'Tipo', 'Categoría', 'Cuenta', 'Descripción', `Monto (${cfg.currency})`];

  const rows = state.transactions
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((tx) => {
      const walletName = state.wallets.find((w) => w.id === tx.walletId)?.name || 'Principal';
      const tipoLabel = tx.type === 'income' ? 'Ingreso' : tx.type === 'transfer' ? 'Transferencia' : 'Gasto';
      const signedAmount = tx.type === 'expense' ? -Math.abs(tx.amount) : tx.amount;
      return [
        tx.date,
        tipoLabel,
        tx.category,
        walletName,
        tx.description,
        signedAmount,
      ]
        .map(csvEscape)
        .join(',');
    });

  // UTF-8 BOM so Microsoft Excel opens accents and currency symbols cleanly
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `foco-panel-movimientos-${state.country.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

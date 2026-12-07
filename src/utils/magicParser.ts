import type { ExpenseCategory, TransactionType, WalletAccount } from '../types/finance';

export interface ParsedMagicTransaction {
  amount: number | null;
  type: TransactionType;
  category: ExpenseCategory;
  walletId?: string;
  description: string;
  detectedHints: string[];
}

const EXPENSE_RULES: { category: ExpenseCategory; keywords: string[] }[] = [
  {
    category: 'alimentacion',
    keywords: [
      'super',
      'supermercado',
      'despensa',
      'mercado',
      'comida',
      'almuerzo',
      'cena',
      'desayuno',
      'restaurante',
      'cafe',
      'café',
      'rappi',
      'ubereats',
      'pedidosya',
      'glovo',
      'panaderia',
      'carne',
      'fruta',
    ],
  },
  {
    category: 'vivienda',
    keywords: [
      'alquiler',
      'renta',
      'arriendo',
      'hipoteca',
      'expensas',
      'comunidad',
      'departamento',
      'casa',
      'dividendo',
    ],
  },
  {
    category: 'transporte',
    keywords: [
      'uber',
      'didi',
      'cabify',
      'taxi',
      'gasolina',
      'nafta',
      'bencina',
      'combustible',
      'metro',
      'subte',
      'bus',
      'camion',
      'camión',
      'peaje',
      'parking',
      'estacionamiento',
      'vuelo',
    ],
  },
  {
    category: 'servicios',
    keywords: [
      'luz',
      'agua',
      'gas',
      'internet',
      'wifi',
      'fibra',
      'telefono',
      'teléfono',
      'celular',
      'movil',
      'móvil',
      'electricidad',
      'cfe',
      'enel',
      'telefonia',
    ],
  },
  {
    category: 'ocio',
    keywords: [
      'cine',
      'netflix',
      'spotify',
      'streaming',
      'disney',
      'hbo',
      'prime',
      'gym',
      'gimnasio',
      'bar',
      'cerveza',
      'fiesta',
      'salida',
      'viaje',
      'vacaciones',
      'juego',
      'concierto',
    ],
  },
  {
    category: 'deudas',
    keywords: ['deuda', 'cuota', 'prestamo', 'préstamo', 'interes', 'interés', 'abono', 'financiamiento'],
  },
];

const INCOME_RULES: { category: ExpenseCategory; keywords: string[] }[] = [
  {
    category: 'salario',
    keywords: ['sueldo', 'nomina', 'nómina', 'salario', 'quincena', 'paga', 'aguinaldo'],
  },
  {
    category: 'freelance',
    keywords: ['freelance', 'cliente', 'honorarios', 'consultoria', 'consultoría', 'proyecto', 'venta'],
  },
  {
    category: 'rendimientos',
    keywords: ['rendimiento', 'rendimientos', 'cetes', 'cdt', 'dap', 'dividendo', 'interes ganado', 'hysa'],
  },
];

const TRANSFER_KEYWORDS = ['transfer', 'transferencia', 'traspaso', 'mover', 'envio', 'envío'];
const GENERIC_INCOME_KEYWORDS = ['ingreso', 'cobro', 'cobre', 'cobré', 'recibi', 'recibí', 'bono', 'reembolso'];

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function parseMagicTransaction(
  rawInput: string,
  wallets: WalletAccount[]
): ParsedMagicTransaction {
  const trimmed = rawInput.trim();
  const normalized = normalizeText(trimmed);
  const hints: string[] = [];

  // 1. Extract amount (supports 450, $450, 1,250.50, 1.500, 450k)
  let amount: number | null = null;
  let amountToken = '';
  const numMatch = trimmed.match(/(?:\$|\€|USD|MXN|COP|CLP)?\s*(\d+(?:[.,]\d{1,3})*(?:[.,]\d{1,2})?)\s*(k|mil)?/i);
  if (numMatch) {
    amountToken = numMatch[0];
    let rawNum = numMatch[1];
    // Handle thousand separators like 10.000 or 10,000 when 3 digits follow
    if (/^\d{1,3}([.,]\d{3})+$/.test(rawNum)) {
      rawNum = rawNum.replace(/[.,]/g, '');
    } else if (rawNum.includes(',') && !rawNum.includes('.')) {
      rawNum = rawNum.replace(',', '.');
    } else {
      rawNum = rawNum.replace(/,/g, '');
    }
    let parsed = Number(rawNum);
    if (Number.isFinite(parsed) && parsed > 0) {
      if (numMatch[2]) parsed *= 1000;
      amount = parsed;
      hints.push(`Monto: ${amount}`);
    }
  }

  // 2. Detect type & category
  let type: TransactionType = 'expense';
  let category: ExpenseCategory = 'otros';

  if (TRANSFER_KEYWORDS.some((kw) => normalized.includes(normalizeText(kw)))) {
    type = 'transfer';
    category = 'transferencia';
    hints.push('Transferencia');
  } else {
    let matchedIncome = false;
    for (const rule of INCOME_RULES) {
      if (rule.keywords.some((kw) => normalized.includes(normalizeText(kw)))) {
        type = 'income';
        category = rule.category;
        matchedIncome = true;
        hints.push(`Ingreso · ${rule.category}`);
        break;
      }
    }

    if (!matchedIncome && GENERIC_INCOME_KEYWORDS.some((kw) => normalized.includes(normalizeText(kw)))) {
      type = 'income';
      category = 'otros';
      matchedIncome = true;
      hints.push('Ingreso');
    }

    if (!matchedIncome) {
      for (const rule of EXPENSE_RULES) {
        if (rule.keywords.some((kw) => normalized.includes(normalizeText(kw)))) {
          category = rule.category;
          hints.push(`Gasto · ${rule.category}`);
          break;
        }
      }
    }
  }

  // 3. Detect wallet by wallet name tokens or wallet type alias
  let walletId: string | undefined;
  const walletAliases: Record<WalletAccount['type'], string[]> = {
    credit: ['tarjeta', 'credito', 'tc', 'visa', 'mastercard'],
    bank: ['banco', 'cuenta', 'debito', 'transferencia', 'ahorro'],
    cash: ['efectivo', 'cash', 'cartera', 'billetera'],
    investment: ['inversion', 'cetes', 'cdt', 'dap', 'fondo', 'broker'],
  };

  for (const w of wallets) {
    const wTokens = normalizeText(w.name)
      .split(/\s+/)
      .filter((t) => t.length >= 3);
    if (wTokens.some((tok) => normalized.includes(tok))) {
      walletId = w.id;
      hints.push(`Cuenta: ${w.name}`);
      break;
    }
  }

  if (!walletId) {
    for (const w of wallets) {
      const aliases = walletAliases[w.type] || [];
      if (aliases.some((a) => normalized.includes(a))) {
        walletId = w.id;
        hints.push(`Cuenta: ${w.name}`);
        break;
      }
    }
  }

  // 4. Clean description
  const cleanDescription = trimmed
    .replace(amountToken, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    amount,
    type,
    category,
    walletId,
    description: cleanDescription ? cleanDescription.charAt(0).toUpperCase() + cleanDescription.slice(1) : trimmed,
    detectedHints: hints,
  };
}

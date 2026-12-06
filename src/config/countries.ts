import type { CountryCode } from '../types/finance';

export interface CountryConfig {
  code: CountryCode;
  name: string;
  currency: 'MXN' | 'EUR' | 'USD' | 'COP' | 'CLP';
  locale: string;
  decimals: number;
  portalUrl: string;
  portalName: string;
  defaultLiquid: number;
  defaultIncome: number;
  highRateThreshold: number;
  idleCashRoutes: {
    path: string;
    title: string;
    cta: string;
    description: string;
  };
  debtRoutes: {
    path: string;
    title: string;
    cta: string;
    description: string;
  };
  mortgageRoutes: {
    path: string;
    title: string;
    cta: string;
    description: string;
  };
}

export const COUNTRIES: Record<CountryCode, CountryConfig> = {
  MX: {
    code: 'MX',
    name: 'México',
    currency: 'MXN',
    locale: 'es-MX',
    decimals: 0,
    portalUrl: 'https://focofinancieromx.com',
    portalName: 'FocoFinanciero MX',
    defaultLiquid: 95000,
    defaultIncome: 28000,
    highRateThreshold: 25,
    idleCashRoutes: {
      path: '/calculadora-cetes-pagares',
      title: 'Tienes efectivo ocioso sin generar rendimiento',
      cta: 'Simular en CETES y SOFIPOs',
      description: 'Superas 2 meses de gastos en liquidez. Compara cuánto ganarías al año en CETES, Pagarés o SOFIPOs sin perder contra la inflación.',
    },
    debtRoutes: {
      path: '/calculadora-prestamo-personal-cat',
      title: 'Detectamos intereses elevados en tarjetas o créditos',
      cta: 'Simular consolidación de deuda',
      description: 'Tu tasa anual supera el umbral saludable en México. Calcula cuánto ahorras consolidando o reduciendo el CAT.',
    },
    mortgageRoutes: {
      path: '/simulador-hipoteca',
      title: 'Capacidad activa para planear patrimonio o vivienda',
      cta: 'Simular hipoteca en México',
      description: 'Tu tasa de ahorro mensual permite proyectar un crédito hipotecario o compra de vivienda con mensualidad cómoda.',
    },
  },
  ES: {
    code: 'ES',
    name: 'España',
    currency: 'EUR',
    locale: 'es-ES',
    decimals: 0,
    portalUrl: 'https://focofinancieroes.com',
    portalName: 'FocoFinanciero ES',
    defaultLiquid: 12000,
    defaultIncome: 2400,
    highRateThreshold: 12,
    idleCashRoutes: {
      path: '/calculadora-letras-tesoro-depositos',
      title: 'Liquidez ociosa por encima de 2 meses de gastos',
      cta: 'Comparar Letras del Tesoro y Depósitos',
      description: 'Pon a trabajar tu excedente en Letras del Tesoro, depósitos o cuentas remuneradas en España con respaldo FGD.',
    },
    debtRoutes: {
      path: '/calculadora-prestamo-coche-consumo',
      title: 'Coste financiero elevado en tarjetas o préstamos',
      cta: 'Calcular ahorro en TAE',
      description: 'Pagas un interés superior al 12% TAE. Revisa cuánto ahorrarías amortizando o refinanciando a un préstamo más barato.',
    },
    mortgageRoutes: {
      path: '/simulador-hipoteca-euribor',
      title: 'Buena capacidad de ahorro para vivienda',
      cta: 'Simular hipoteca con Euríbor',
      description: 'Calcula tu cuota mensual entre hipoteca fija, mixta o variable con el Euríbor actual en España.',
    },
  },
  US: {
    code: 'US',
    name: 'EE. UU.',
    currency: 'USD',
    locale: 'en-US',
    decimals: 0,
    portalUrl: 'https://focofinancierous.com',
    portalName: 'FocoFinanciero US',
    defaultLiquid: 14500,
    defaultIncome: 4200,
    highRateThreshold: 18,
    idleCashRoutes: {
      path: '/calculadora-hysa-cd',
      title: 'Efectivo sin interés por encima de 2 meses de gastos',
      cta: 'Simular en HYSA y CDs (FDIC)',
      description: 'Mueve tu exceso de liquidez de una checking account al 0% hacia una High-Yield Savings Account o CD asegurado por FDIC.',
    },
    debtRoutes: {
      path: '/comparador-tarjetas-cashback-latinos',
      title: 'APR elevado detectado en tarjetas de crédito',
      cta: 'Optimizar tarjetas y balance',
      description: 'Tus tarjetas superan el 18% APR. Evalúa estrategias de pago o tarjetas 0% APR introductorio para frenar intereses.',
    },
    mortgageRoutes: {
      path: '/simulador-hipoteca-usa',
      title: 'Capacidad de ahorro para compra de vivienda en EE. UU.',
      cta: 'Simular hipoteca FHA / Convencional',
      description: 'Estima tu pago PITI mensual, down payment y tasas actuales para vivienda en Estados Unidos.',
    },
  },
  CO: {
    code: 'CO',
    name: 'Colombia',
    currency: 'COP',
    locale: 'es-CO',
    decimals: 0,
    portalUrl: 'https://focofinancieroco.com',
    portalName: 'FocoFinanciero CO',
    defaultLiquid: 16000000,
    defaultIncome: 4500000,
    highRateThreshold: 22,
    idleCashRoutes: {
      path: '/calculadora-cdts-cuentas-rentables',
      title: 'Tienes excedente líquido sin tasa Efectiva Anual',
      cta: 'Comparar CDTs y Cuentas Rentables',
      description: 'Superas 2 meses de gastos en efectivo. Simula tu ganancia neta tras retención en la fuente (4%/7%) con cobertura Fogafín.',
    },
    debtRoutes: {
      path: '/calculadora-credito-libre-inversion',
      title: 'Intereses altos detectados en crédito o tarjeta',
      cta: 'Simular Compra de Cartera',
      description: 'Tu tasa supera el 22% E.A. Calcula cuánto dinero ahorras trasladando tu saldo con una compra de cartera.',
    },
    mortgageRoutes: {
      path: '/simulador-credito-hipotecario-uvr',
      title: 'Capacidad financiera para simular vivienda',
      cta: 'Simular Hipoteca Pesos vs. UVR',
      description: 'Compara cuota fija en Pesos frente a UVR + IPC y revisa el impacto con cobertura VIS en Colombia.',
    },
  },
  CL: {
    code: 'CL',
    name: 'Chile',
    currency: 'CLP',
    locale: 'es-CL',
    decimals: 0,
    portalUrl: 'https://focofinancierocl.com',
    portalName: 'FocoFinanciero CL',
    defaultLiquid: 4200000,
    defaultIncome: 1400000,
    highRateThreshold: 18,
    idleCashRoutes: {
      path: '/calculadora-depositos-plazo-fondos',
      title: 'Liquidez ociosa sin reajuste ni interés',
      cta: 'Simular Depósitos a Plazo (CLP/UF)',
      description: 'Superas 2 meses de gastos en cuenta vista. Compara cuánto rinde tu dinero en DAP en pesos, DAP en UF o fondos mutuos.',
    },
    debtRoutes: {
      path: '/calculadora-credito-consumo-cae',
      title: 'Carga financiera elevada en tarjetas o consumo',
      cta: 'Evaluar Crédito de Consumo y CAE',
      description: 'Detectamos tasas superiores al 18% anual. Simula consolidación con menor CAE para reducir el Costo Total del Crédito.',
    },
    mortgageRoutes: {
      path: '/simulador-credito-hipotecario-uf',
      title: 'Margen mensual para proyectar vivienda en UF',
      cta: 'Simular Hipoteca en UF y CLP',
      description: 'Calcula tu dividendo mensual en UF y pesos chilenos según tu pie disponible y plazo.',
    },
  },
};

export const COUNTRY_LIST = Object.values(COUNTRIES);

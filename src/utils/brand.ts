import type { WhiteLabelConfig } from '../types/finance';

export const DEFAULT_WHITE_LABEL: WhiteLabelConfig = {
  enabled: false,
  brandName: 'Estudio Financiero',
  subtitle: 'Asesoría Patrimonial Independiente',
  logoUrl: '',
  accentColor: '#0284C7',
  contactUrl: 'https://wa.me/5215500000000',
  ctaLabel: 'Consultar con mi asesor',
  welcomeMessage: 'Bienvenido a tu panel financiero privado. Configura tu saldo y revisemos tu plan juntos.',
};

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Utf8(b64: string): string {
  const normalized = b64.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const bin = atob(normalized + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeBrandParam(cfg: WhiteLabelConfig): string {
  const compact = {
    b: cfg.brandName,
    s: cfg.subtitle,
    l: cfg.logoUrl,
    c: cfg.accentColor,
    u: cfg.contactUrl,
    cta: cfg.ctaLabel,
    w: cfg.welcomeMessage || '',
  };
  return toBase64Utf8(JSON.stringify(compact));
}

export function decodeBrandParam(encoded: string): WhiteLabelConfig | null {
  try {
    const raw = fromBase64Utf8(encoded.trim());
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (!parsed || typeof parsed !== 'object' || !parsed.b) return null;
    return {
      enabled: true,
      brandName: String(parsed.b).slice(0, 60),
      subtitle: String(parsed.s || 'Asesoría Financiera Personalizada').slice(0, 80),
      logoUrl: String(parsed.l || ''),
      accentColor: /^#[0-9A-Fa-f]{6}$/.test(String(parsed.c || '')) ? String(parsed.c) : '#0284C7',
      contactUrl: String(parsed.u || 'https://focofinancieromx.com'),
      ctaLabel: String(parsed.cta || `Consultar con ${parsed.b}`).slice(0, 60),
      welcomeMessage: String(parsed.w || '').slice(0, 200),
    };
  } catch {
    return null;
  }
}

export function buildWhiteLabelShareUrl(cfg: WhiteLabelConfig): string {
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('brand', encodeBrandParam({ ...cfg, enabled: true }));
  return url.toString();
}

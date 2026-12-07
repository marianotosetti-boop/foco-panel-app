import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Briefcase,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Lock,
  QrCode,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { COUNTRIES, COUNTRY_LIST } from '../config/countries';
import type { CountryCode, CurrencyCode, ExchangeRatesPerUsd, UserFinancialState, WhiteLabelConfig } from '../types/finance';
import { buildWhiteLabelShareUrl } from '../utils/brand';
import { exportTransactionsCsv } from '../utils/exporters';
import { getInitials } from '../utils/formatters';
import { hashPinSha256 } from '../utils/security';
import { createSampleState } from '../utils/storage';

interface SettingsModalProps {
  isOpen: boolean;
  state: UserFinancialState;
  onClose: () => void;
  onChangeCountry: (code: CountryCode) => void;
  onUpdateExchangeRates: (rates: ExchangeRatesPerUsd) => void;
  onUpdatePinHash: (pinHash: string | undefined) => void;
  onUpdateWhiteLabel: (wl: WhiteLabelConfig) => void;
  onRestoreBackup: (newState: UserFinancialState) => void;
  onResetSample: () => void;
  onPrintPdf: () => void;
}

export default function SettingsModal({
  isOpen,
  state,
  onClose,
  onChangeCountry,
  onUpdateExchangeRates,
  onUpdatePinHash,
  onUpdateWhiteLabel,
  onRestoreBackup,
  onResetSample,
  onPrintPdf,
}: SettingsModalProps) {
  const [showB2BPlan, setShowB2BPlan] = useState(false);
  const [pinDraft, setPinDraft] = useState('');
  const [pinFeedback, setPinFeedback] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [qrSvg, setQrSvg] = useState('');
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const wl = state.whiteLabel;

  useEffect(() => {
    if (!isOpen || !wl.enabled) {
      setQrSvg('');
      return;
    }
    const shareUrl = buildWhiteLabelShareUrl(wl);
    setGeneratedLink(shareUrl);
    QRCode.toString(shareUrl, {
      type: 'svg',
      margin: 1,
      color: { dark: '#0B1528', light: '#FFFFFF' },
    })
      .then((svg) => setQrSvg(svg))
      .catch(() => setQrSvg(''));
  }, [isOpen, wl]);

  if (!isOpen) return null;

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `foco-panel-respaldo-${state.country.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Copia de respaldo descargada en tu dispositivo.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as UserFinancialState;
        if (!parsed || !parsed.country || !Array.isArray(parsed.transactions)) {
          setStatusMsg('El archivo JSON no tiene el formato válido de Mi Panel FocoFinanciero.');
          return;
        }
        const defaults = createSampleState(parsed.country, true);
        onRestoreBackup({ ...defaults, ...parsed, onboarded: true });
        setStatusMsg('Respaldo restaurado correctamente.');
      } catch {
        setStatusMsg('Error leyendo el archivo JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleGenerateShareUrl = async () => {
    const url = buildWhiteLabelShareUrl(wl);
    setGeneratedLink(url);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  const downloadQrSvg = () => {
    if (!qrSvg) return;
    const blob = new Blob([qrSvg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-${wl.brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadQrPng = async () => {
    try {
      const dataUrl = await QRCode.toDataURL(generatedLink || buildWhiteLabelShareUrl(wl), {
        width: 640,
        margin: 2,
        color: { dark: '#0B1528', light: '#FFFFFF' },
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `qr-${wl.brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      a.click();
    } catch {}
  };

  const whatsappShareUrl = generatedLink
    ? `https://wa.me/?text=${encodeURIComponent(
        `Te comparto nuestra app privada de control financiero (${wl.brandName}): ${generatedLink}`
      )}`
    : '';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
      <div className="animate-sheet-up bg-white dark:bg-[#0F172A] w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800">
        <div className="sticky top-0 z-10 bg-[#0B1528] text-white px-6 py-4 flex items-center justify-between border-b border-white/10">
          <div>
            <h2 className="text-base font-extrabold">Ajustes, Reportes y Marca Blanca</h2>
            <p className="text-[11px] text-slate-400">Exportación CSV/PDF, respaldo JSON y licencia B2B</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Country selector */}
          <section className="space-y-2.5">
            <label htmlFor="set-country" className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              País y moneda activa
            </label>
            <select
              id="set-country"
              value={state.country}
              onChange={(e) => onChangeCountry(e.target.value as CountryCode)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-bold bg-white dark:bg-slate-900 text-[#0B1528] dark:text-white"
            >
              {COUNTRY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.currency}) — {c.portalName}
                </option>
              ))}
            </select>

            {/* Quick Reference Exchange Rates Panel */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-[#0B1528] dark:text-white">
                  Tipo de cambio de referencia (por 1 USD)
                </span>
                <span className="text-[10px] text-slate-400">Para billeteras multi-moneda</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['MXN', 'EUR', 'COP', 'CLP'] as CurrencyCode[]).map((curr) => (
                  <div key={curr}>
                    <label htmlFor={`fx-${curr}`} className="block text-[10px] font-bold text-slate-500 mb-0.5">
                      1 USD = {curr}
                    </label>
                    <input
                      id={`fx-${curr}`}
                      type="number"
                      step="any"
                      min={0.01}
                      value={state.exchangeRates[curr]}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val) && val > 0) {
                          onUpdateExchangeRates({ ...state.exchangeRates, [curr]: val });
                        }
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold tabular-nums text-[#0B1528] dark:text-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* PIN 4-digit security */}
          <section className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-500" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Bloqueo por PIN de 4 dígitos
                </h3>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  state.pinHash
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {state.pinHash ? 'Activo (SHA-256)' : 'Desactivado'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="Ingresa 4 dígitos"
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold tracking-widest text-[#0B1528] dark:text-white"
              />
              <button
                type="button"
                onClick={async () => {
                  if (pinDraft.length !== 4) {
                    setPinFeedback('Ingresa exactamente 4 dígitos numéricos.');
                    return;
                  }
                  const h = await hashPinSha256(pinDraft);
                  onUpdatePinHash(h);
                  setPinDraft('');
                  setPinFeedback('PIN de 4 dígitos guardado de forma segura.');
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                {state.pinHash ? 'Cambiar PIN' : 'Activar PIN'}
              </button>
              {state.pinHash && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdatePinHash(undefined);
                    setPinFeedback('Bloqueo por PIN desactivado.');
                  }}
                  className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold cursor-pointer"
                >
                  Desactivar
                </button>
              )}
            </div>
            {pinFeedback && <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">{pinFeedback}</p>}
          </section>

          {/* Demo 1-Click + Executive Reports + Local Backup */}
          <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Modo Demo, Reportes y Copias de Seguridad
            </h3>
            <button
              type="button"
              onClick={() => {
                onResetSample();
                setStatusMsg(`Modo Demo (6 meses en ${COUNTRIES[state.country].currency}) cargado con éxito.`);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Explorar con datos de ejemplo (6 meses · {COUNTRIES[state.country].name})
            </button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setTimeout(onPrintPdf, 150);
                }}
                className="px-3.5 py-2.5 rounded-xl bg-[#0B1528] dark:bg-white text-white dark:text-[#0B1528] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
                Descargar Informe PDF
              </button>
              <button
                type="button"
                onClick={() => exportTransactionsCsv(state)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-[#0B1528] dark:text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
                Exportar Excel (.csv)
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-[#0B1528] dark:text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-500" />
                Respaldo (.json)
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-[#0B1528] dark:text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-sky-500" />
                Restaurar (.json)
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSample();
                  setStatusMsg('Datos de ejemplo reiniciados.');
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reiniciar ejemplo
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportJson}
                className="hidden"
              />
            </div>
            {statusMsg && <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{statusMsg}</p>}
          </section>

          {/* Option B: White Label B2B Mode with Live Preview + QR SVG/PNG */}
          <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#0284C7]" />
                <div>
                  <h3 className="text-sm font-extrabold text-[#0B1528] dark:text-white">Soy profesional / Marca Blanca B2B</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Para contadores, asesores financieros y brókeres hipotecarios
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={wl.enabled}
                onChange={(e) => onUpdateWhiteLabel({ ...wl, enabled: e.target.checked })}
                aria-label="Activar Modo Marca Blanca"
                className="w-5 h-5 accent-[#0284C7] cursor-pointer"
              />
            </div>

            {wl.enabled && (
              <div className="bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
                {/* Live Header Preview */}
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Vista previa en vivo del encabezado de tus clientes
                  </span>
                  <div className="bg-[#0B1528] text-white rounded-2xl px-4 py-3 flex items-center gap-3 border border-white/10">
                    {wl.logoUrl ? (
                      <img src={wl.logoUrl} alt={wl.brandName} className="w-9 h-9 rounded-xl object-cover bg-white/10" />
                    ) : (
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs text-white shrink-0"
                        style={{ backgroundColor: wl.accentColor || '#0284C7' }}
                      >
                        {getInitials(wl.brandName)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs truncate">{wl.brandName || 'Tu Estudio'}</span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase"
                          style={{ backgroundColor: wl.accentColor || '#0284C7' }}
                        >
                          {state.country}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                        {wl.subtitle}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Nombre del Estudio / Marca</label>
                    <input
                      type="text"
                      value={wl.brandName}
                      onChange={(e) => onUpdateWhiteLabel({ ...wl, brandName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold bg-white dark:bg-slate-950 text-[#0B1528] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Subtítulo profesional</label>
                    <input
                      type="text"
                      value={wl.subtitle}
                      onChange={(e) => onUpdateWhiteLabel({ ...wl, subtitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-[#0B1528] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">URL de Logotipo (opcional)</label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={wl.logoUrl}
                      onChange={(e) => onUpdateWhiteLabel({ ...wl, logoUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-[#0B1528] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Color de Acento</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={wl.accentColor}
                        onChange={(e) => onUpdateWhiteLabel({ ...wl, accentColor: e.target.value })}
                        className="w-10 h-9 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={wl.accentColor}
                        onChange={(e) => onUpdateWhiteLabel({ ...wl, accentColor: e.target.value })}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-mono bg-white dark:bg-slate-950 text-[#0B1528] dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Enlace de Contacto Directo (WhatsApp, Calendly o mailto:)
                  </label>
                  <input
                    type="text"
                    value={wl.contactUrl}
                    onChange={(e) => onUpdateWhiteLabel({ ...wl, contactUrl: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-[#0B1528] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Mensaje de bienvenida en el onboarding del cliente
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Bienvenido a tu app privada de Estudio López..."
                    value={wl.welcomeMessage || ''}
                    onChange={(e) => onUpdateWhiteLabel({ ...wl, welcomeMessage: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-[#0B1528] dark:text-white"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleGenerateShareUrl}
                  className="w-full py-2.5 px-4 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: wl.accentColor || '#0284C7' }}
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? '¡Enlace copiado al portapapeles!' : 'Generar enlace para mis clientes'}
                </button>

                {/* QR Code SVG + Downloads */}
                {qrSvg && (
                  <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
                    <div
                      className="w-28 h-28 bg-white p-2 rounded-xl border border-slate-200 shrink-0 [&>svg]:w-full [&>svg]:h-full"
                      dangerouslySetInnerHTML={{ __html: qrSvg }}
                    />
                    <div className="flex-1 space-y-2 text-center sm:text-left">
                      <p className="text-xs font-extrabold text-[#0B1528] dark:text-white flex items-center justify-center sm:justify-start gap-1.5">
                        <QrCode className="w-4 h-4 text-[#0284C7]" />
                        Código QR de tu App Marca Blanca
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Descárgalo para imprimirlo en tu estudio, firmarlo en correos o pegarlo en tus PDFs.
                      </p>
                      <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                        <button
                          type="button"
                          onClick={downloadQrSvg}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-[#0B1528] dark:text-white cursor-pointer"
                        >
                          Descargar QR (SVG)
                        </button>
                        <button
                          type="button"
                          onClick={downloadQrPng}
                          className="px-3 py-1.5 rounded-lg bg-[#0B1528] dark:bg-white text-[11px] font-bold text-white dark:text-[#0B1528] cursor-pointer"
                        >
                          Descargar QR (PNG)
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {generatedLink && (
                  <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2">
                    <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300 break-all">{generatedLink}</p>
                    <a
                      href={whatsappShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Enviar por WhatsApp a mis clientes →
                    </a>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowB2BPlan((v) => !v)}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-[#0B1528] dark:text-white transition-colors cursor-pointer"
            >
              {showB2BPlan ? 'Ocultar Plan Profesionales B2B ↑' : 'Ver Plan Profesionales B2B (Licencia para Asesores) →'}
            </button>

            {showB2BPlan && (
              <div className="bg-[#0B1528] text-white rounded-2xl p-5 space-y-3 text-xs border border-slate-800">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold uppercase text-[10px]">
                  Plan Profesionales B2B
                </span>
                <h4 className="text-base font-extrabold">Entrega tu propia app financiera a tus clientes</h4>
                <p className="text-slate-300 leading-relaxed">
                  Ideal para despachos contables, asesores patrimoniales y brókeres hipotecarios en México, España, EE. UU., Colombia y Chile.
                </p>
                <a
                  href="mailto:contacto@focofinancieromx.com?subject=Licencia%20Marca%20Blanca%20B2B%20Mi%20Panel%20FocoFinanciero"
                  className="inline-block mt-1 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1528] font-extrabold"
                >
                  Solicitar versión personalizada bajo dominio propio →
                </a>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

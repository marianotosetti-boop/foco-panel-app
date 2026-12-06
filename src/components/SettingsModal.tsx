import { useRef, useState } from 'react';
import {
  Briefcase,
  Check,
  Copy,
  Download,
  RefreshCw,
  Share2,
  Upload,
  X,
} from 'lucide-react';
import { COUNTRY_LIST } from '../config/countries';
import type { CountryCode, UserFinancialState, WhiteLabelConfig } from '../types/finance';
import { buildWhiteLabelShareUrl } from '../utils/brand';

interface SettingsModalProps {
  isOpen: boolean;
  state: UserFinancialState;
  onClose: () => void;
  onChangeCountry: (code: CountryCode) => void;
  onUpdateWhiteLabel: (wl: WhiteLabelConfig) => void;
  onRestoreBackup: (newState: UserFinancialState) => void;
  onResetSample: () => void;
}

export default function SettingsModal({
  isOpen,
  state,
  onClose,
  onChangeCountry,
  onUpdateWhiteLabel,
  onRestoreBackup,
  onResetSample,
}: SettingsModalProps) {
  const [showB2BPlan, setShowB2BPlan] = useState(false);
  const [generatedLink, setGeneratedLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const wl = state.whiteLabel;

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
        onRestoreBackup({ ...parsed, onboarded: true });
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

  const whatsappShareUrl = generatedLink
    ? `https://wa.me/?text=${encodeURIComponent(
        `Te comparto nuestra app privada de control financiero (${wl.brandName}): ${generatedLink}`
      )}`
    : '';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200">
        <div className="sticky top-0 z-10 bg-[#0B1528] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold">Ajustes y Privacidad</h2>
            <p className="text-[11px] text-slate-400">País, copias JSON y Modo Marca Blanca B2B</p>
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
            <label htmlFor="set-country" className="block text-xs font-extrabold uppercase tracking-wider text-slate-500">
              País y moneda activa
            </label>
            <select
              id="set-country"
              value={state.country}
              onChange={(e) => onChangeCountry(e.target.value as CountryCode)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold bg-white text-[#0B1528]"
            >
              {COUNTRY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.currency}) — {c.portalName}
                </option>
              ))}
            </select>
          </section>

          {/* Local Backup Controls */}
          <section className="space-y-3 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Privacidad local y copias de seguridad
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 bg-slate-50 text-xs font-bold text-[#0B1528] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                Exportar respaldo (.json)
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-sky-400 bg-slate-50 text-xs font-bold text-[#0B1528] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-sky-600" />
                Restaurar copia (.json)
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSample();
                  setStatusMsg('Datos de ejemplo reiniciados.');
                }}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-rose-400 bg-slate-50 text-xs font-bold text-rose-700 flex items-center justify-center gap-1.5 cursor-pointer"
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
            {statusMsg && <p className="text-xs font-semibold text-emerald-700">{statusMsg}</p>}
          </section>

          {/* Option B: White Label B2B Mode */}
          <section className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#0284C7]" />
                <div>
                  <h3 className="text-sm font-extrabold text-[#0B1528]">Soy profesional / Marca Blanca B2B</h3>
                  <p className="text-[11px] text-slate-500">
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
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Nombre del Estudio / Marca</label>
                    <input
                      type="text"
                      value={wl.brandName}
                      onChange={(e) => onUpdateWhiteLabel({ ...wl, brandName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Subtítulo profesional</label>
                    <input
                      type="text"
                      value={wl.subtitle}
                      onChange={(e) => onUpdateWhiteLabel({ ...wl, subtitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">URL de Logotipo (opcional)</label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={wl.logoUrl}
                      onChange={(e) => onUpdateWhiteLabel({ ...wl, logoUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Color de Acento</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={wl.accentColor}
                        onChange={(e) => onUpdateWhiteLabel({ ...wl, accentColor: e.target.value })}
                        className="w-10 h-9 rounded-lg border border-slate-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={wl.accentColor}
                        onChange={(e) => onUpdateWhiteLabel({ ...wl, accentColor: e.target.value })}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Enlace de Contacto Directo (WhatsApp, Calendly o mailto:)
                  </label>
                  <input
                    type="text"
                    value={wl.contactUrl}
                    onChange={(e) => onUpdateWhiteLabel({ ...wl, contactUrl: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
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

                {generatedLink && (
                  <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                    <p className="text-[11px] font-mono text-slate-600 break-all">{generatedLink}</p>
                    <a
                      href={whatsappShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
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
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0B1528] transition-colors cursor-pointer"
            >
              {showB2BPlan ? 'Ocultar Plan Profesionales B2B ↑' : 'Ver Plan Profesionales B2B (Licencia para Asesores) →'}
            </button>

            {showB2BPlan && (
              <div className="bg-[#0B1528] text-white rounded-2xl p-5 space-y-3 text-xs">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold uppercase text-[10px]">
                  Plan Profesionales B2B
                </span>
                <h4 className="text-base font-extrabold">Entrega tu propia app financiera a tus clientes</h4>
                <p className="text-slate-300 leading-relaxed">
                  Ideal para despachos contables, asesores patrimoniales y brókeres hipotecarios en México, España, EE. UU., Colombia y Chile.
                </p>
                <ul className="space-y-1.5 text-slate-200 list-disc pl-4">
                  <li>Tu logotipo, colores y enlace directo de WhatsApp o Calendly en cada diagnóstico.</li>
                  <li>Cero mantenimiento ni servidores propios: funciona 100% offline como PWA instalable o bajo tu subdominio personalizado.</li>
                  <li>Sustituye enlaces de terceros por tu botón exclusivo de agendado de citas.</li>
                </ul>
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

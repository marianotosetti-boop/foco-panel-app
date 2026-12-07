import { useEffect, useState } from 'react';
import { Eye, EyeOff, FileText, Moon, Settings, ShieldCheck, Sun, WifiOff } from 'lucide-react';
import { COUNTRIES } from '../config/countries';
import type { CountryCode, WhiteLabelConfig } from '../types/finance';
import { getInitials } from '../utils/formatters';

interface AppHeaderProps {
  country: CountryCode;
  whiteLabel: WhiteLabelConfig;
  theme: 'light' | 'dark';
  privacyMode: boolean;
  onToggleTheme: () => void;
  onTogglePrivacy: () => void;
  onPrintPdf: () => void;
  onOpenSettings: () => void;
}

export default function AppHeader({
  country,
  whiteLabel,
  theme,
  privacyMode,
  onToggleTheme,
  onTogglePrivacy,
  onPrintPdf,
  onOpenSettings,
}: AppHeaderProps) {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const up = () => setIsOnline(true);
    const down = () => setIsOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  const countryCfg = COUNTRIES[country];
  const isCustom = whiteLabel.enabled && whiteLabel.brandName.trim().length > 0;

  return (
    <header className="sticky top-0 z-30 bg-[#0B1528] text-white border-b border-white/10 shadow-sm no-print">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          {isCustom ? (
            whiteLabel.logoUrl ? (
              <img
                src={whiteLabel.logoUrl}
                alt={whiteLabel.brandName}
                className="w-10 h-10 rounded-xl object-cover bg-white/10 border border-white/15 shrink-0"
              />
            ) : (
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm text-white shrink-0 shadow-inner"
                style={{ backgroundColor: whiteLabel.accentColor || '#0284C7' }}
              >
                {getInitials(whiteLabel.brandName)}
              </div>
            )
          ) : (
            <div className="w-10 h-10 rounded-xl bg-slate-900 border border-white/15 flex items-center justify-center shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                <path d="M4 17L10 11L14 14.5L20 7" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="20" cy="7" r="2.5" fill="#F59E0B" />
              </svg>
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm sm:text-base tracking-tight truncate">
                {isCustom ? whiteLabel.brandName : 'Mi Panel FocoFinanciero'}
              </span>
              <span
                className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0"
                style={{
                  backgroundColor: isCustom ? whiteLabel.accentColor : '#10B981',
                  color: '#FFFFFF',
                }}
              >
                {countryCfg.code}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate flex items-center gap-1">
              {isOnline ? (
                <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
              ) : (
                <WifiOff className="w-3 h-3 text-amber-400 shrink-0" />
              )}
              <span className="truncate">
                {!isOnline
                  ? 'Modo sin conexión · Funcionando 100% local'
                  : isCustom
                    ? whiteLabel.subtitle
                    : `100% Local · Offline listo (${countryCfg.currency})`}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onPrintPdf}
            aria-label="Descargar Informe PDF"
            title="Descargar Informe Mensual PDF"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-400" />
            <span>Informe PDF</span>
          </button>

          <button
            type="button"
            onClick={onTogglePrivacy}
            aria-label={privacyMode ? 'Mostrar saldos' : 'Ocultar saldos'}
            title={privacyMode ? 'Mostrar saldos' : 'Ocultar saldos en público'}
            className={`p-2.5 rounded-xl transition-colors cursor-pointer ${
              privacyMode ? 'bg-amber-500/20 text-amber-300' : 'bg-white/10 hover:bg-white/15 text-slate-200'
            }`}
          >
            {privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Abrir Ajustes y Marca Blanca"
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}

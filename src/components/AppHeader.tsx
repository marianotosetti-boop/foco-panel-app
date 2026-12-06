import { Settings, ShieldCheck } from 'lucide-react';
import { COUNTRIES } from '../config/countries';
import type { CountryCode, WhiteLabelConfig } from '../types/finance';
import { getInitials } from '../utils/formatters';

interface AppHeaderProps {
  country: CountryCode;
  whiteLabel: WhiteLabelConfig;
  onOpenSettings: () => void;
}

export default function AppHeader({ country, whiteLabel, onOpenSettings }: AppHeaderProps) {
  const countryCfg = COUNTRIES[country];
  const isCustom = whiteLabel.enabled && whiteLabel.brandName.trim().length > 0;

  return (
    <header className="sticky top-0 z-30 bg-[#0B1528] text-white border-b border-white/10 shadow-sm">
      <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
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
              <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">
                {isCustom ? whiteLabel.subtitle : `Privado · Solo en tu dispositivo (${countryCfg.currency})`}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Abrir Ajustes y Marca Blanca"
          className="p-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 transition-colors cursor-pointer shrink-0"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}

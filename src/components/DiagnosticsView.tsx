import { AlertTriangle, ArrowUpRight, MessageCircle, Sparkles, TrendingUp } from 'lucide-react';
import { COUNTRIES } from '../config/countries';
import type { UserFinancialState } from '../types/finance';
import { generateDiagnostics } from '../utils/diagnostics';

interface DiagnosticsViewProps {
  state: UserFinancialState;
  privacyMode: boolean;
}

export default function DiagnosticsView({ state, privacyMode }: DiagnosticsViewProps) {
  const cards = generateDiagnostics(state);
  const country = COUNTRIES[state.country];
  const wl = state.whiteLabel;
  const isCustomB2B = wl.enabled && wl.brandName.trim().length > 0;
  const blurCls = privacyMode ? 'blur-sm select-none' : '';

  return (
    <div className="space-y-5">
      <section className="bg-[#0B1528] text-white rounded-3xl p-6 border border-slate-800 shadow-lg">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
          <Sparkles className="w-4 h-4" />
          Diagnóstico Inteligente · {country.name} ({country.currency})
        </div>
        <h2 className="text-xl font-extrabold">
          {isCustomB2B
            ? `Análisis financiero personalizado por ${wl.brandName}`
            : 'Oportunidades detectadas en tus números'}
        </h2>
        <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
          {isCustomB2B
            ? 'Este diagnóstico analiza tu liquidez, deudas y capacidad de ahorro en tiempo real para revisarlo con tu profesional asignado.'
            : `Motor conectado a las calculadoras oficiales de ${country.portalName} con tus montos pre-rellenados.`}
        </p>
      </section>

      {isCustomB2B && (
        <section
          className="bg-white dark:bg-[#0F172A] rounded-3xl p-6 border-2 shadow-sm space-y-4"
          style={{ borderColor: wl.accentColor }}
        >
          <div>
            <span
              className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white mb-2"
              style={{ backgroundColor: wl.accentColor }}
            >
              Atención Directa B2B
            </span>
            <h3 className="text-lg font-extrabold text-[#0B1528] dark:text-white">
              ¿Quieres revisar tu plan con {wl.brandName}?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              {wl.subtitle}. Agenda una sesión o envía tus resultados para recibir una estrategia a medida.
            </p>
          </div>
          <a
            href={wl.contactUrl || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3.5 px-5 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-opacity hover:opacity-95"
            style={{ backgroundColor: wl.accentColor }}
          >
            <MessageCircle className="w-4 h-4" />
            Consultar con {wl.brandName}
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {cards.map((card) => {
          const isWarn = card.severity === 'warning';
          return (
            <article
              key={card.id}
              className="bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3.5 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      isWarn
                        ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {isWarn ? <AlertTriangle className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
                    {card.badge}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">{card.metricLabel}</span>
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-[#0B1528] dark:text-white">{card.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{card.description}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <strong className={`text-base font-extrabold text-[#0B1528] dark:text-white tabular-nums ${blurCls}`}>
                  {card.metricValue}
                </strong>

                {!isCustomB2B ? (
                  <a
                    href={card.actionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B1528] dark:bg-white text-white dark:text-[#0B1528] text-xs font-bold transition-opacity hover:opacity-90"
                  >
                    {card.actionLabel}
                    <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
                  </a>
                ) : (
                  <a
                    href={wl.contactUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-xs font-bold"
                    style={{ backgroundColor: wl.accentColor }}
                  >
                    Consultar con {wl.brandName}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

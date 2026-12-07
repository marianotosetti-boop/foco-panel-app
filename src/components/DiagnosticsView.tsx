import { useState } from 'react';
import { AlertTriangle, ArrowUpRight, Award, CheckCircle2, Flame, MessageCircle, Sparkles, TrendingUp } from 'lucide-react';
import { COUNTRIES } from '../config/countries';
import type { UserFinancialState } from '../types/finance';
import { computeMilestonesAndFire, generateDiagnostics } from '../utils/diagnostics';
import { formatMoney } from '../utils/formatters';

interface DiagnosticsViewProps {
  state: UserFinancialState;
  privacyMode: boolean;
}

export default function DiagnosticsView({ state, privacyMode }: DiagnosticsViewProps) {
  const [fireReturnPct, setFireReturnPct] = useState(7);
  const cards = generateDiagnostics(state);
  const { milestones, fire } = computeMilestonesAndFire(state, undefined, fireReturnPct);
  const country = COUNTRIES[state.country];
  const wl = state.whiteLabel;
  const isCustomB2B = wl.enabled && wl.brandName.trim().length > 0;
  const blurCls = privacyMode ? 'blur-sm select-none' : '';
  const achievedCount = milestones.filter((m) => m.achieved).length;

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

      {/* Financial Milestones + FIRE Independence Projector */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white dark:bg-[#0F172A] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-extrabold text-[#0B1528] dark:text-white">
                Hitos Financieros Desbloqueables
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
              {achievedCount}/{milestones.length} logrados
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {milestones.map((ms) => (
              <div
                key={ms.id}
                className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                  ms.achieved
                    ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
                    : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 opacity-80'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      ms.achieved ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="text-xs font-bold text-[#0B1528] dark:text-white truncate">{ms.label}</span>
                </div>
                <span className="text-[10px] font-extrabold tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                  {ms.progressLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#0B1528] text-white rounded-3xl p-5 border border-slate-800 shadow-lg space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-extrabold">Independencia Financiera (FIRE · Regla 4%)</h3>
            </div>
            <div className="inline-flex rounded-xl bg-white/10 p-0.5 text-[10px] font-bold">
              {[5, 7, 9].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setFireReturnPct(r)}
                  className={`px-2 py-1 rounded-lg cursor-pointer ${
                    fireReturnPct === r ? 'bg-emerald-500 text-[#0B1528]' : 'text-slate-300'
                  }`}
                >
                  {r}% real
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-3">
            <div>
              <span className="text-[11px] text-slate-400 block">Tiempo estimado a tu meta 25× gastos</span>
              <strong className="text-2xl font-extrabold text-emerald-400 tabular-nums">
                {fire.yearsToFire === 0
                  ? '¡Meta FIRE alcanzada!'
                  : fire.yearsToFire !== null
                    ? `${fire.yearsToFire} años`
                    : 'Ajusta tu ahorro mensual > 0'}
              </strong>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-slate-400 block">Objetivo FIRE (25×)</span>
              <strong className={`text-sm font-bold text-white tabular-nums ${blurCls}`}>
                {formatMoney(fire.fireTarget, state.country)}
              </strong>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-slate-300 tabular-nums">
              <span>Progreso actual: {fire.progressPct.toFixed(1)}%</span>
              <span className={blurCls}>Ahorro actual: {formatMoney(fire.monthlySavings, state.country)}/mes</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(3, fire.progressPct))}%` }}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

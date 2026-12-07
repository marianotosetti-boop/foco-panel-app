import { useState } from 'react';
import { ArrowRight, Check, Globe2, Shield, Sparkles } from 'lucide-react';
import { COUNTRIES, COUNTRY_LIST } from '../config/countries';
import type { CountryCode, WhiteLabelConfig } from '../types/finance';
import { createSampleState } from '../utils/storage';
import { formatMoney } from '../utils/formatters';

interface OnboardingWizardProps {
  initialCountry: CountryCode;
  whiteLabel: WhiteLabelConfig;
  onComplete: (data: {
    country: CountryCode;
    liquidBalance: number;
    monthlyIncome: number;
    emergencyTargetMonths: number;
  }) => void;
  onExploreDemo: (country: CountryCode) => void;
}

export default function OnboardingWizard({
  initialCountry,
  whiteLabel,
  onComplete,
  onExploreDemo,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [country, setCountry] = useState<CountryCode>(initialCountry);
  const [liquidBalance, setLiquidBalance] = useState<number>(COUNTRIES[initialCountry].defaultLiquid);
  const [monthlyIncome, setMonthlyIncome] = useState<number>(COUNTRIES[initialCountry].defaultIncome);
  const [emergencyTargetMonths, setEmergencyTargetMonths] = useState<number>(4);

  const selectCountry = (code: CountryCode) => {
    setCountry(code);
    const sample = createSampleState(code, true);
    setLiquidBalance(sample.liquidBalance);
    setMonthlyIncome(sample.monthlyIncome);
  };

  const accent = whiteLabel.enabled ? whiteLabel.accentColor : '#10B981';

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="bg-[#0B1528] text-white p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              {whiteLabel.enabled ? whiteLabel.brandName : 'Mi Panel FocoFinanciero'}
            </span>
            <span className="text-xs text-slate-400 font-semibold">Paso {step} de 2</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {step === 1 ? 'Elige tu país y moneda' : 'Tu punto de partida'}
          </h1>
          <p className="text-xs text-slate-300 mt-1.5 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            {whiteLabel.enabled && whiteLabel.welcomeMessage
              ? whiteLabel.welcomeMessage
              : '100% privado: tus datos se guardan solo en este dispositivo, sin servidores.'}
          </p>
        </div>

        <div className="p-6 space-y-5">
          {step === 1 ? (
            <>
              <div className="grid grid-cols-1 gap-2.5">
                {COUNTRY_LIST.map((c) => {
                  const selected = country === c.code;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => selectCountry(c.code)}
                      className={`p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                        selected
                          ? 'border-emerald-500 bg-emerald-50/60 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-xl bg-[#0B1528] text-white text-xs font-extrabold flex items-center justify-center">
                          {c.code}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-[#0B1528]">{c.name}</p>
                          <p className="text-xs text-slate-500">
                            Moneda {c.currency} · Conectado a {c.portalName}
                          </p>
                        </div>
                      </div>
                      {selected && <Check className="w-5 h-5 text-emerald-600" />}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full py-3.5 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 transition-opacity hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: accent }}
              >
                <Globe2 className="w-4 h-4" />
                Continuar con {COUNTRIES[country].name} ({COUNTRIES[country].currency})
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onExploreDemo(country)}
                className="w-full py-2.5 px-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#0B1528] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-emerald-600" />
                Explorar con datos de ejemplo (6 meses)
              </button>
            </>
          ) : (
            <>
              <div className="space-y-4">
                <div>
                  <label htmlFor="onb-liquid" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Saldo líquido disponible hoy ({COUNTRIES[country].currency})
                  </label>
                  <input
                    id="onb-liquid"
                    type="number"
                    min={0}
                    value={liquidBalance}
                    onChange={(e) => setLiquidBalance(Number(e.target.value) || 0)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base font-bold tabular-nums text-[#0B1528] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    Vista previa: {formatMoney(liquidBalance, country)}
                  </span>
                </div>

                <div>
                  <label htmlFor="onb-income" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Ingreso neto mensual estimado ({COUNTRIES[country].currency})
                  </label>
                  <input
                    id="onb-income"
                    type="number"
                    min={0}
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(Number(e.target.value) || 0)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base font-bold tabular-nums text-[#0B1528] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                    <label htmlFor="onb-emg">Objetivo de Fondo de Emergencia</label>
                    <span className="text-emerald-600">{emergencyTargetMonths} meses de gastos</span>
                  </div>
                  <input
                    id="onb-emg"
                    type="range"
                    min={3}
                    max={6}
                    step={1}
                    value={emergencyTargetMonths}
                    onChange={(e) => setEmergencyTargetMonths(Number(e.target.value))}
                    className="w-full accent-emerald-600"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-3.5 rounded-2xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  ← País
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onComplete({
                      country,
                      liquidBalance,
                      monthlyIncome,
                      emergencyTargetMonths,
                    })
                  }
                  className="flex-1 py-3.5 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  Entrar a mi Panel
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

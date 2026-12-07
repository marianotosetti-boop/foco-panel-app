import { useState } from 'react';
import { Delete, Lock, ShieldCheck } from 'lucide-react';
import { hashPinSha256 } from '../utils/security';

interface PinLockScreenProps {
  expectedHash: string;
  brandName: string;
  accentColor: string;
  onUnlock: () => void;
  onResetApp: () => void;
}

export default function PinLockScreen({
  expectedHash,
  brandName,
  accentColor,
  onUnlock,
  onResetApp,
}: PinLockScreenProps) {
  const [digits, setDigits] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleDigit = async (d: string) => {
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    setErrorMsg('');

    if (next.length === 4) {
      const h = await hashPinSha256(next);
      if (h === expectedHash) {
        onUnlock();
      } else {
        setErrorMsg('PIN incorrecto. Intenta nuevamente.');
        setTimeout(() => setDigits(''), 250);
      }
    }
  };

  const handleBackspace = () => {
    setDigits((prev) => prev.slice(0, -1));
    setErrorMsg('');
  };

  return (
    <div className="min-h-screen bg-[#0B1528] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-xs bg-[#0F172A] border border-slate-800 rounded-3xl p-6 shadow-2xl text-center space-y-6">
        <div className="space-y-2">
          <div
            className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center"
            style={{ backgroundColor: `${accentColor}22`, color: accentColor }}
          >
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-extrabold tracking-tight">{brandName}</h1>
          <p className="text-xs text-slate-400">Ingresa tu PIN de 4 dígitos para acceder</p>
        </div>

        {/* 4 dots */}
        <div className="flex items-center justify-center gap-4 py-1">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < digits.length;
            return (
              <span
                key={idx}
                className={`w-3.5 h-3.5 rounded-full transition-all ${
                  filled ? 'scale-110' : 'bg-slate-700'
                }`}
                style={filled ? { backgroundColor: accentColor } : undefined}
              />
            );
          })}
        </div>

        {errorMsg && <p className="text-xs font-semibold text-rose-400">{errorMsg}</p>}

        {/* Numeric keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="h-14 rounded-2xl bg-slate-800/80 hover:bg-slate-700 active:scale-95 text-lg font-extrabold tabular-nums transition cursor-pointer"
            >
              {num}
            </button>
          ))}
          <div className="h-14 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-slate-500" />
          </div>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl bg-slate-800/80 hover:bg-slate-700 active:scale-95 text-lg font-extrabold tabular-nums transition cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Borrar dígito"
            className="h-14 rounded-2xl bg-slate-800/50 hover:bg-slate-700 active:scale-95 flex items-center justify-center text-slate-300 transition cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        <div className="pt-2 border-t border-slate-800/80">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-[11px] text-slate-400 hover:text-slate-200 underline cursor-pointer"
            >
              ¿Olvidaste tu PIN?
            </button>
          ) : (
            <div className="space-y-2 text-[11px] text-slate-300">
              <p>Por seguridad offline, restablecer el PIN borra los datos locales del dispositivo.</p>
              <div className="flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={onResetApp}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                >
                  Confirmar reinicio
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

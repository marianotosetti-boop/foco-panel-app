import { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'foco_panel_pwa_banner_dismissed';

export default function PwaInstallBanner({ accentColor }: { accentColor: string }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [showIosModal, setShowIosModal] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;
    if (isStandalone) {
      setDismissed(true);
      return;
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const ios = /iphone|ipad|ipod/.test(ua);
    const safari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
    if (ios && safari) {
      setIsIosSafari(true);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (dismissed || (!deferredPrompt && !isIosSafari)) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {}
  };

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        dismiss();
      }
      setDeferredPrompt(null);
    } else if (isIosSafari) {
      setShowIosModal(true);
    }
  };

  return (
    <>
      <div className="no-print mb-4 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: accentColor }}
          >
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#0B1528] dark:text-white truncate">
              Instalar App en tu teléfono
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Acceso rápido y uso 100% offline sin Play Store ni registro
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleInstall}
            className="px-3 py-1.5 rounded-xl text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            style={{ backgroundColor: accentColor }}
          >
            <Download className="w-3.5 h-3.5" />
            Instalar
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Ocultar aviso de instalación"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showIosModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white dark:bg-[#0F172A] rounded-3xl max-w-sm w-full p-6 border border-slate-200 dark:border-slate-800 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0B1528] dark:text-white">Instalar en iPhone / iPad</h3>
              <button
                type="button"
                onClick={() => setShowIosModal(false)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900">
                <Share className="w-5 h-5 text-sky-500 shrink-0" />
                <span>
                  1. Pulsa el botón <strong>Compartir</strong> en la barra inferior de Safari.
                </span>
              </li>
              <li className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900">
                <PlusSquare className="w-5 h-5 text-emerald-500 shrink-0" />
                <span>
                  2. Elige <strong>Agregar a pantalla de inicio</strong> y confirma.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => {
                setShowIosModal(false);
                dismiss();
              }}
              className="w-full py-2.5 rounded-xl bg-[#0B1528] dark:bg-white text-white dark:text-[#0B1528] text-xs font-bold cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}

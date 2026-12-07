import { ArrowLeftRight, LayoutDashboard, PieChart, Sparkles, WalletCards } from 'lucide-react';

export type AppTab = 'resumen' | 'movimientos' | 'presupuestos' | 'billeteras' | 'diagnostico';

interface BottomNavProps {
  activeTab: AppTab;
  accentColor: string;
  onSelect: (tab: AppTab) => void;
}

export const APP_TABS: { id: AppTab; label: string; shortLabel: string; Icon: typeof LayoutDashboard }[] = [
  { id: 'resumen', label: 'Resumen', shortLabel: 'Resumen', Icon: LayoutDashboard },
  { id: 'movimientos', label: 'Movimientos', shortLabel: 'Movim.', Icon: ArrowLeftRight },
  { id: 'presupuestos', label: 'Topes y Fijos', shortLabel: 'Topes', Icon: PieChart },
  { id: 'billeteras', label: 'Cuentas y Metas', shortLabel: 'Cuentas', Icon: WalletCards },
  { id: 'diagnostico', label: 'Diagnóstico', shortLabel: 'Diagn.', Icon: Sparkles },
];

export default function BottomNav({ activeTab, accentColor, onSelect }: BottomNavProps) {
  return (
    <nav
      aria-label="Navegación principal móvil"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#0B1528]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 safe-bottom-nav no-print"
    >
      <div className="max-w-3xl mx-auto px-1 pt-2 grid grid-cols-5 gap-0.5">
        {APP_TABS.map(({ id, shortLabel, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer"
              style={{ color: active ? accentColor : undefined }}
            >
              <Icon
                className={`w-5 h-5 ${active ? '' : 'text-slate-500 dark:text-slate-400'}`}
                strokeWidth={active ? 2.4 : 2}
              />
              <span
                className={`text-[10px] leading-tight truncate ${
                  active ? 'font-extrabold' : 'font-semibold text-slate-500 dark:text-slate-400'
                }`}
              >
                {shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

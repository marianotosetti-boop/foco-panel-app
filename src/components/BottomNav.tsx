import { ArrowLeftRight, LayoutDashboard, Sparkles, Target } from 'lucide-react';

export type AppTab = 'resumen' | 'movimientos' | 'deudas' | 'diagnostico';

interface BottomNavProps {
  activeTab: AppTab;
  accentColor: string;
  onSelect: (tab: AppTab) => void;
}

const TABS: { id: AppTab; label: string; Icon: typeof LayoutDashboard }[] = [
  { id: 'resumen', label: 'Resumen', Icon: LayoutDashboard },
  { id: 'movimientos', label: 'Movimientos', Icon: ArrowLeftRight },
  { id: 'deudas', label: 'Deudas y Metas', Icon: Target },
  { id: 'diagnostico', label: 'Diagnóstico', Icon: Sparkles },
];

export default function BottomNav({ activeTab, accentColor, onSelect }: BottomNavProps) {
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 safe-bottom-nav"
    >
      <div className="max-w-3xl mx-auto px-2 pt-2 grid grid-cols-4 gap-1">
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer"
              style={{ color: active ? accentColor : '#64748B' }}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 2} />
              <span className={`text-[10px] leading-tight ${active ? 'font-extrabold' : 'font-semibold'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

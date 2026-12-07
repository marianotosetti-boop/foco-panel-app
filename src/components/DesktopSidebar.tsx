import { Plus, Settings } from 'lucide-react';
import { APP_TABS, type AppTab } from './BottomNav';

interface DesktopSidebarProps {
  activeTab: AppTab;
  accentColor: string;
  onSelect: (tab: AppTab) => void;
  onQuickAdd: () => void;
  onOpenSettings: () => void;
}

export default function DesktopSidebar({
  activeTab,
  accentColor,
  onSelect,
  onQuickAdd,
  onOpenSettings,
}: DesktopSidebarProps) {
  return (
    <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 sticky top-20 h-[calc(100vh-6rem)] bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-xs justify-between no-print">
      <div className="space-y-4">
        <button
          type="button"
          onClick={onQuickAdd}
          className="w-full py-3 px-4 rounded-2xl text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
          style={{ backgroundColor: accentColor }}
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          Nuevo movimiento rápido
        </button>

        <nav aria-label="Menú escritorio" className="space-y-1">
          {APP_TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                className={`w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-100 dark:bg-white/10 text-[#0B1528] dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5'
                }`}
              >
                <Icon
                  className="w-4 h-4 shrink-0"
                  style={{ color: active ? accentColor : undefined }}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={onOpenSettings}
        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
      >
        <Settings className="w-4 h-4" />
        Ajustes y Marca Blanca B2B
      </button>
    </aside>
  );
}

import React from 'react';
import { Menu, Plus } from 'lucide-react';
import type { ActiveTab } from '../types/ledger';

interface TopBarProps {
  activeTab: ActiveTab;
  showDatasetSetup: boolean;
  onTabChange: (tab: ActiveTab) => void;
  onAddBilty: () => void;
  onToggleMobileSidebar: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  showDatasetSetup,
  onTabChange,
  onAddBilty,
  onToggleMobileSidebar,
}) => {
  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'ledger', label: 'Party Ledger' },
    { id: 'all-bilties', label: 'All Bilties' },
    { id: 'party-index', label: 'Customers & Index' },
    ...(showDatasetSetup ? [{ id: 'dataset' as const, label: 'Dataset Setup' }] : []),
  ];

  return (
    <header className="no-print sticky top-0 z-30 bg-[#0f172a] border-b border-slate-800 px-4 lg:px-6 h-14 flex items-center justify-between gap-4 lg:gap-8">
      {/* Zone 1: Single-line Brand Wordmark */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          aria-label="Open party index"
          className="lg:hidden p-2 -ml-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => onTabChange('ledger')}
          className="text-sm sm:text-base lg:text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap truncate font-display text-left"
        >
          Deepak Ghelot Plastics Shop
        </button>
      </div>

      {/* Zone 2: Clean single-line text nav links */}
      <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-4 xl:gap-6">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`py-4 text-xs xl:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-amber-400 text-slate-50'
                  : 'border-transparent text-slate-400 hover:text-slate-100 hover:border-slate-700'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary CTA */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onAddBilty}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Bilty</span>
        </button>
      </div>
    </header>
  );
};

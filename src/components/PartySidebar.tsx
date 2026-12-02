import React, { useMemo, useState } from 'react';
import { KeyRound, LogOut, Plus, Search, X } from 'lucide-react';
import { formatCurrencyINR } from '../lib/dataset';
import type { PartySummary } from '../types/ledger';

interface PartySidebarProps {
  summaries: PartySummary[];
  selectedPartyId: string | null;
  onSelectParty: (partyId: string) => void;
  onAddParty: () => void;
  userDisplayName: string;
  userEmail: string;
  onChangePassword: () => void;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const PartySidebar: React.FC<PartySidebarProps> = ({
  summaries,
  selectedPartyId,
  onSelectParty,
  onAddParty,
  userDisplayName,
  userEmail,
  onChangePassword,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}) => {
  const [query, setQuery] = useState('');

  const filteredSummaries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return summaries;
    return summaries.filter(
      (s) =>
        s.party.nameLower.includes(q) ||
        String(s.party.pageNumber) === q ||
        `page ${s.party.pageNumber}`.includes(q) ||
        s.party.phone.toLowerCase().includes(q) ||
        s.party.city.toLowerCase().includes(q),
    );
  }, [summaries, query]);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && filteredSummaries.length > 0) {
      onSelectParty(filteredSummaries[0].party.id);
      onCloseMobile();
    }
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#0f172a] border-r border-slate-800 w-72">
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-100 font-display">Party Index</h2>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {summaries.length} parties
            </span>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close sidebar"
              className="lg:hidden p-1 text-slate-400 hover:text-slate-100 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Name, phone, or page..."
            aria-label="Search party name, phone, or page number"
            className="w-full pl-9 pr-8 py-2 text-xs bg-[#090d16] border border-slate-700/80 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear party search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
        {filteredSummaries.length === 0 ? (
          <div className="p-5 text-center">
            <p className="text-xs text-slate-400 mb-3">
              {summaries.length === 0
                ? 'No customers added yet.'
                : `No customer matching "${query}".`}
            </p>
            <button
              type="button"
              onClick={onAddParty}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-400 border border-amber-500/40 hover:bg-amber-500/10 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New Customer
            </button>
          </div>
        ) : (
          filteredSummaries.map((item) => {
            const isSelected = item.party.id === selectedPartyId;
            const due = item.totalBaqaya;
            return (
              <button
                key={item.party.id}
                type="button"
                onClick={() => {
                  onSelectParty(item.party.id);
                  onCloseMobile();
                }}
                className={`w-full text-left px-4 py-3 transition-colors flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-slate-800/90 text-slate-50'
                    : 'hover:bg-slate-800/40 text-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-mono tabular-nums shrink-0 ${
                        isSelected ? 'text-amber-400 font-semibold' : 'text-slate-500'
                      }`}
                    >
                      P.{item.party.pageNumber}
                    </span>
                    <span
                      className={`text-sm truncate ${
                        isSelected ? 'font-bold text-slate-50' : 'font-medium text-slate-200'
                      }`}
                    >
                      {item.party.name}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5 truncate">
                    {item.party.phone
                      ? `${item.party.phone}${item.party.city ? ` · ${item.party.city}` : ''}`
                      : `${item.biltyCount} ${item.biltyCount === 1 ? 'bilty' : 'bilties'}${
                          item.party.city ? ` · ${item.party.city}` : ''
                        }`}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`text-xs font-mono font-semibold tabular-nums ${
                      due > 0
                        ? 'text-rose-400'
                        : due < 0
                        ? 'text-sky-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {due === 0 ? 'Settled' : formatCurrencyINR(Math.abs(due))}
                  </div>
                  {due !== 0 && (
                    <div className="text-[11px] text-slate-500">
                      {due > 0 ? 'Baqaya' : 'Advance'}
                    </div>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      <div className="p-3 border-t border-slate-800 space-y-3 bg-[#0b1120]">
        <button
          type="button"
          onClick={onAddParty}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-100 bg-[#111827] border border-slate-700 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5 text-amber-400" />
          Add New Customer
        </button>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-200 truncate">{userDisplayName}</p>
            <p className="text-[11px] text-slate-500 truncate">{userEmail}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onChangePassword}
              title="Change password"
              aria-label="Change password"
              className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-md transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onSignOut}
              title="Sign out"
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-950/50 rounded-md transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden lg:block shrink-0">{sidebarContent}</aside>
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};

import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { formatCurrencyINR, formatDisplayDate } from '../lib/dataset';
import type { BiltyEntryRecord, PartyRecord } from '../types/ledger';

interface AllBiltiesViewProps {
  bilties: BiltyEntryRecord[];
  parties: PartyRecord[];
  onOpenPartyLedger: (partyId: string) => void;
  onAddBilty: () => void;
  onEditEntry: (entry: BiltyEntryRecord) => void;
  onDeleteEntry: (entry: BiltyEntryRecord) => void;
}

export const AllBiltiesView: React.FC<AllBiltiesViewProps> = ({
  bilties,
  parties,
  onOpenPartyLedger,
  onAddBilty,
  onEditEntry,
  onDeleteEntry,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'due' | 'settled'>('all');

  const pageMap = useMemo(
    () => new Map(parties.map((p) => [p.id, p.pageNumber])),
    [parties],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...bilties]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((item) => {
        const diff = item.billAmount - item.paidAmount;
        if (statusFilter === 'due' && diff <= 0) return false;
        if (statusFilter === 'settled' && diff > 0) return false;
        if (!q) return true;
        return (
          item.partyName.toLowerCase().includes(q) ||
          item.biltyNo.toLowerCase().includes(q) ||
          item.itemQty.toLowerCase().includes(q) ||
          item.notes.toLowerCase().includes(q) ||
          item.date.includes(q)
        );
      });
  }, [bilties, search, statusFilter]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50 font-display">All Bilties &amp; Entries</h1>
          <p className="text-xs text-slate-400 mt-1">
            Search across every customer, bilty number, item, or date in real time.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddBilty}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap self-start"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Bilty</span>
        </button>
      </div>

      <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#090d16] border border-slate-800 rounded-lg self-start">
            {(
              [
                { id: 'all', label: 'All Rows' },
                { id: 'due', label: 'Pending Baqaya' },
                { id: 'settled', label: 'Settled / Jama' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === f.id
                    ? 'bg-slate-800 text-amber-400'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, bilty no, item..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#090d16] border border-slate-700/80 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No matching bilty or payment records found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0b1120] text-xs font-semibold text-slate-400">
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4">Party (Page)</th>
                  <th className="py-3 px-4">Item / Qty</th>
                  <th className="py-3 px-4 whitespace-nowrap">Bilti No.</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Bill (₹)</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Paid (₹)</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Row Net</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filtered.map((item) => {
                  const rowNet = item.billAmount - item.paidAmount;
                  const pageNo = pageMap.get(item.partyId);
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/35 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                        {formatDisplayDate(item.date)}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onOpenPartyLedger(item.partyId)}
                          className="text-left font-semibold text-amber-400 hover:underline text-xs sm:text-sm"
                        >
                          {item.partyName}
                          {pageNo ? (
                            <span className="ml-1.5 font-mono text-xs text-slate-400">
                              (P.{pageNo})
                            </span>
                          ) : null}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-xs sm:text-sm text-slate-100">
                        <div>{item.itemQty}</div>
                        {item.notes && (
                          <div className="text-xs text-slate-400">{item.notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                        {item.entryType === 'payment' ? '—' : item.biltyNo || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm tabular-nums text-slate-100 whitespace-nowrap">
                        {item.billAmount > 0 ? formatCurrencyINR(item.billAmount) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm tabular-nums text-emerald-400 whitespace-nowrap">
                        {item.paidAmount > 0 ? formatCurrencyINR(item.paidAmount) : '0'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm font-semibold tabular-nums whitespace-nowrap">
                        <span
                          className={
                            rowNet > 0
                              ? 'text-rose-400'
                              : rowNet < 0
                              ? 'text-sky-400'
                              : 'text-emerald-400'
                          }
                        >
                          {rowNet > 0
                            ? `${formatCurrencyINR(rowNet)} Due`
                            : rowNet < 0
                            ? `${formatCurrencyINR(Math.abs(rowNet))} Jama`
                            : 'Settled'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditEntry(item)}
                            title="Edit entry"
                            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(item)}
                            title="Delete entry"
                            className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-950/60 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

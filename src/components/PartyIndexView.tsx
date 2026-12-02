import React, { useMemo, useState } from 'react';
import { ArrowRight, Download, Plus, Search } from 'lucide-react';
import {
  exportLedgerToCSV,
  formatCurrencyINR,
  formatDisplayDate,
} from '../lib/dataset';
import type { BiltyEntryRecord, PartyRecord, PartySummary } from '../types/ledger';

interface PartyIndexViewProps {
  summaries: PartySummary[];
  parties: PartyRecord[];
  bilties: BiltyEntryRecord[];
  onOpenParty: (partyId: string) => void;
  onAddParty: () => void;
}

export const PartyIndexView: React.FC<PartyIndexViewProps> = ({
  summaries,
  parties,
  bilties,
  onOpenParty,
  onAddParty,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return summaries;
    return summaries.filter(
      (s) =>
        s.party.nameLower.includes(q) ||
        String(s.party.pageNumber) === q ||
        s.party.city.toLowerCase().includes(q) ||
        s.party.phone.toLowerCase().includes(q) ||
        (s.party.gstNo ?? '').toLowerCase().includes(q),
    );
  }, [summaries, query]);

  const shopTotals = useMemo(() => {
    let totalBill = 0;
    let totalPaid = 0;
    let totalBilties = 0;
    for (const s of summaries) {
      totalBill += s.totalBill;
      totalPaid += s.totalPaid;
      totalBilties += s.biltyCount;
    }
    return {
      totalParties: summaries.length,
      totalBilties,
      totalBill,
      totalPaid,
      totalBaqaya: totalBill - totalPaid,
    };
  }, [summaries]);

  const handleDownloadBackup = () => {
    const csv = exportLedgerToCSV(parties, bilties);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'deepak-ghelot-plastics-shop-ledger.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50 font-display">
            Customers, Directory &amp; Shop Summary
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Customer numbers, register pages, transport preferences, and live baqaya balances.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          {bilties.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-[#111827] border border-slate-800 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAddParty}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* Shop Totals Row */}
      <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div>
          <p className="text-xs text-slate-400">Total Customers</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-50 mt-1">
            {shopTotals.totalParties}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Shop Total Bill</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-50 mt-1">
            {formatCurrencyINR(shopTotals.totalBill)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Shop Total Collected</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-400 mt-1">
            {formatCurrencyINR(shopTotals.totalPaid)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Total Outstanding Baqaya</p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
              shopTotals.totalBaqaya > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {formatCurrencyINR(Math.abs(shopTotals.totalBaqaya))}
          </p>
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-100 font-display">
            Customer &amp; Page Register
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, phone, city, page..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#090d16] border border-slate-700/80 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No customers found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0b1120] text-xs font-semibold text-slate-400">
                  <th className="py-3 px-4 whitespace-nowrap">Page</th>
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">Mobile &amp; City</th>
                  <th className="py-3 px-4">Transport</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Bilties</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Total Bill</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Total Paid</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Net Baqaya</th>
                  <th className="py-3 px-4 whitespace-nowrap">Last Entry</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Khata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filtered.map((s) => (
                  <tr
                    key={s.party.id}
                    onClick={() => onOpenParty(s.party.id)}
                    className="hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-amber-400 tabular-nums">
                      Page {s.party.pageNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-100">{s.party.name}</div>
                      {s.party.address && (
                        <div className="text-xs text-slate-500 truncate max-w-[200px]">
                          {s.party.address}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-mono text-slate-300">{s.party.phone || '—'}</div>
                      <div className="text-slate-500">{s.party.city || ''}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-400">
                      {s.party.transport || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-300">
                      {s.biltyCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm tabular-nums text-slate-100">
                      {formatCurrencyINR(s.totalBill)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm tabular-nums text-emerald-400">
                      {formatCurrencyINR(s.totalPaid)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm font-semibold tabular-nums">
                      <span
                        className={
                          s.totalBaqaya > 0
                            ? 'text-rose-400'
                            : s.totalBaqaya < 0
                            ? 'text-sky-400'
                            : 'text-emerald-400'
                        }
                      >
                        {s.totalBaqaya === 0
                          ? 'Settled'
                          : `${formatCurrencyINR(Math.abs(s.totalBaqaya))} ${
                              s.totalBaqaya > 0 ? 'Due' : 'Adv'
                            }`}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-400 tabular-nums">
                      {s.lastDate ? formatDisplayDate(s.lastDate) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400">
                        Open
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

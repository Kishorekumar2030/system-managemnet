import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Edit3,
  IndianRupee,
  MapPin,
  Phone,
  Plus,
  Printer,
  Search,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  computePartyLedgerRows,
  formatCurrencyINR,
  formatDisplayDate,
} from '../lib/dataset';
import type { BiltyEntryRecord, PartyRecord, PartySummary } from '../types/ledger';

interface PartyLedgerViewProps {
  party: PartyRecord | null;
  allParties: PartyRecord[];
  summaries: PartySummary[];
  entries: BiltyEntryRecord[];
  loading: boolean;
  datasetInitialized: boolean;
  onSelectParty: (partyId: string) => void;
  onAddBilty: (partyId: string) => void;
  onAddPayment: (partyId: string) => void;
  onEditParty: (party: PartyRecord) => void;
  onDeleteParty: (party: PartyRecord) => void;
  onEditEntry: (entry: BiltyEntryRecord) => void;
  onQuickPay: (entry: BiltyEntryRecord) => void;
  onDeleteEntry: (entry: BiltyEntryRecord) => void;
  onAddParty: () => void;
  onOpenDatasetSetup: () => void;
}

type RowFilter = 'all' | 'bilty' | 'payment' | 'due';

export const PartyLedgerView: React.FC<PartyLedgerViewProps> = ({
  party,
  allParties,
  summaries,
  entries,
  loading,
  datasetInitialized,
  onSelectParty,
  onAddBilty,
  onAddPayment,
  onEditParty,
  onDeleteParty,
  onEditEntry,
  onQuickPay,
  onDeleteEntry,
  onAddParty,
  onOpenDatasetSetup,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [rowFilter, setRowFilter] = useState<RowFilter>('all');
  const [partyFinder, setPartyFinder] = useState('');
  const [finderFocused, setFinderFocused] = useState(false);

  const partyEntries = useMemo(() => {
    if (!party) return [];
    return entries.filter((e) => e.partyId === party.id);
  }, [entries, party]);

  const computedRows = useMemo(
    () => computePartyLedgerRows(partyEntries),
    [partyEntries],
  );

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return computedRows.filter((row) => {
      if (rowFilter === 'bilty' && row.entryType !== 'bilty') return false;
      if (rowFilter === 'payment' && row.entryType !== 'payment') return false;
      if (rowFilter === 'due' && row.rowBaqaya <= 0) return false;
      if (!q) return true;
      return (
        row.biltyNo.toLowerCase().includes(q) ||
        row.itemQty.toLowerCase().includes(q) ||
        row.date.includes(q) ||
        formatDisplayDate(row.date).includes(q) ||
        row.notes.toLowerCase().includes(q)
      );
    });
  }, [computedRows, rowFilter, searchTerm]);

  const matchingParties = useMemo(() => {
    const q = partyFinder.trim().toLowerCase();
    if (!q) return summaries.slice(0, 8);
    return summaries.filter(
      (s) =>
        s.party.nameLower.includes(q) ||
        String(s.party.pageNumber) === q ||
        `page ${s.party.pageNumber}`.includes(q) ||
        s.party.phone.toLowerCase().includes(q),
    );
  }, [summaries, partyFinder]);

  const totals = useMemo(() => {
    let totalBill = 0;
    let totalPaid = 0;
    let biltyCount = 0;
    for (const row of computedRows) {
      totalBill += row.billAmount;
      totalPaid += row.paidAmount;
      if (row.entryType === 'bilty') biltyCount += 1;
    }
    return {
      biltyCount,
      totalBill,
      totalPaid,
      netBaqaya: totalBill - totalPaid,
    };
  }, [computedRows]);

  if (loading) {
    return (
      <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
        <div className="h-8 w-64 bg-slate-800 rounded animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-[#111827] border border-slate-800 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 bg-slate-800/60 rounded animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (allParties.length === 0) {
    return (
      <div className="p-6 lg:p-12 max-w-3xl mx-auto">
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-8 lg:p-10 text-center">
          <h1 className="text-2xl font-bold text-slate-50 font-display mb-3">
            Deepak Ghelot Plastics Shop
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed max-w-xl mx-auto mb-7">
            {datasetInitialized
              ? 'No customers in your ledger yet. Add your first customer with their mobile number and page number to start recording bilties.'
              : 'Your real-time database is connected. Complete the one-time dataset setup or add your first customer directly.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!datasetInitialized && (
              <button
                type="button"
                onClick={onOpenDatasetSetup}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap"
              >
                <Database className="w-4 h-4" />
                <span>Import Initial Dataset (One-Time)</span>
              </button>
            )}
            <button
              type="button"
              onClick={onAddParty}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                datasetInitialized
                  ? 'text-slate-950 bg-amber-500 hover:bg-amber-400'
                  : 'text-slate-200 bg-[#090d16] border border-slate-700 hover:bg-slate-800'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>Add First Customer</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!party) {
    return (
      <div className="p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-8 text-center">
          <p className="text-sm text-slate-400">
            Select a customer from the Party Index or search by name to open their Khata ledger.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Quick Find Party by Name Bar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={partyFinder}
            onFocus={() => setFinderFocused(true)}
            onBlur={() => setTimeout(() => setFinderFocused(false), 160)}
            onChange={(e) => {
              setPartyFinder(e.target.value);
              setFinderFocused(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matchingParties.length > 0) {
                onSelectParty(matchingParties[0].party.id);
                setPartyFinder('');
                setFinderFocused(false);
              }
            }}
            placeholder="Open customer by name, phone, or page..."
            aria-label="Open customer by name, phone, or page number"
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#111827] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          />
          {finderFocused && matchingParties.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 bg-[#111827] border border-slate-700 rounded-lg shadow-xl z-20 max-h-64 overflow-y-auto divide-y divide-slate-800">
              {matchingParties.map((s) => (
                <button
                  key={s.party.id}
                  type="button"
                  onMouseDown={() => {
                    onSelectParty(s.party.id);
                    setPartyFinder('');
                    setFinderFocused(false);
                  }}
                  className="w-full px-3 py-2.5 text-left flex items-center justify-between hover:bg-slate-800 text-xs"
                >
                  <span className="font-medium text-slate-100">
                    <span className="font-mono text-amber-400 mr-2">P.{s.party.pageNumber}</span>
                    {s.party.name}
                    {s.party.phone ? (
                      <span className="text-slate-400 ml-2 font-mono">{s.party.phone}</span>
                    ) : null}
                  </span>
                  <span
                    className={`font-mono tabular-nums font-semibold ${
                      s.totalBaqaya > 0 ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {s.totalBaqaya === 0 ? 'Settled' : formatCurrencyINR(s.totalBaqaya)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-[#111827] border border-slate-800 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Khata</span>
          </button>
          <button
            type="button"
            onClick={() => onAddPayment(party.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-800/80 hover:bg-emerald-900/60 rounded-lg transition-colors whitespace-nowrap"
          >
            <IndianRupee className="w-3.5 h-3.5" />
            <span>Add Payment (Jama)</span>
          </button>
          <button
            type="button"
            onClick={() => onAddBilty(party.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Bilty</span>
          </button>
        </div>
      </div>

      {/* Party & Customer Details Header */}
      <div className="bg-[#111827] border border-slate-800 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-800">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-mono font-semibold text-amber-400">
                Page {party.pageNumber}
              </span>
              {party.gstNo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-300">GST: {party.gstNo}</span>
                </>
              )}
              {party.notes && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{party.notes}</span>
                </>
              )}
            </div>
            <h1 className="text-2xl font-bold text-slate-50 font-display">
              Party Name: {party.name}
            </h1>

            {/* Saved Customer Details Strip */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-slate-300">
              {party.phone ? (
                <a
                  href={`tel:${party.phone}`}
                  className="inline-flex items-center gap-1.5 font-mono text-amber-300 hover:text-amber-200"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{party.phone}</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onEditParty(party)}
                  className="no-print inline-flex items-center gap-1.5 text-slate-500 hover:text-amber-400"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>Add mobile number</span>
                </button>
              )}

              {(party.city || party.address) && (
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>
                    {[party.address, party.city].filter(Boolean).join(', ')}
                  </span>
                </span>
              )}

              {party.transport && (
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <Truck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>{party.transport}</span>
                </span>
              )}
            </div>
          </div>

          <div className="no-print flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onEditParty(party)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 border border-slate-700 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Customer</span>
            </button>
            <button
              type="button"
              onClick={() => onDeleteParty(party)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-400 border border-rose-900/80 hover:bg-rose-950/60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {/* 4-Column Flat Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-5">
          <div>
            <p className="text-xs text-slate-400">Total Bilties</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-50 mt-1">
              {totals.biltyCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Total Bill (Naam)</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-50 mt-1">
              {formatCurrencyINR(totals.totalBill)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Total Paid (Jama)</p>
            <p className="text-xl font-bold font-mono tabular-nums text-emerald-400 mt-1">
              {formatCurrencyINR(totals.totalPaid)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Net Baqaya (Remaining)</p>
            <div className="flex items-baseline gap-2 mt-1">
              <p
                className={`text-xl font-bold font-mono tabular-nums ${
                  totals.netBaqaya > 0
                    ? 'text-rose-400'
                    : totals.netBaqaya < 0
                    ? 'text-sky-400'
                    : 'text-emerald-400'
                }`}
              >
                {formatCurrencyINR(Math.abs(totals.netBaqaya))}
              </p>
              <span
                className={`text-xs font-semibold ${
                  totals.netBaqaya > 0
                    ? 'text-rose-400'
                    : totals.netBaqaya < 0
                    ? 'text-sky-400'
                    : 'text-emerald-400'
                }`}
              >
                {totals.netBaqaya > 0 ? 'Due' : totals.netBaqaya < 0 ? 'Advance' : 'Settled'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
        <div className="no-print px-6 py-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#090d16] border border-slate-800 rounded-lg self-start">
            {(
              [
                { id: 'all', label: 'All Entries' },
                { id: 'bilty', label: 'Bilties' },
                { id: 'payment', label: 'Payments' },
                { id: 'due', label: 'Unpaid Rows' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRowFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  rowFilter === tab.id
                    ? 'bg-slate-800 text-amber-400'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter bilty no, item, date..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#090d16] border border-slate-700/80 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />
          </div>
        </div>

        {filteredRows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-100 mb-1">
              {computedRows.length === 0
                ? `No bilty entries recorded for ${party.name} yet.`
                : 'No entries match your current filter.'}
            </p>
            <p className="text-xs text-slate-400 mb-4">
              {computedRows.length === 0
                ? 'Add a bilty dispatch or jama payment to start tracking running totals and baqaya.'
                : 'Clear the search box or switch the filter tab to see all rows.'}
            </p>
            {computedRows.length === 0 && (
              <button
                type="button"
                onClick={() => onAddBilty(party.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log First Bilty</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0b1120] text-xs font-semibold text-slate-400">
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4">Item / Qty</th>
                  <th className="py-3 px-4 whitespace-nowrap">Bilti No.</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Bill (₹)</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Total Bill (₹)</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Paid / Jama (₹)</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Baqaya (₹)</th>
                  <th className="no-print py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filteredRows.map((row) => {
                  const isPaymentOnly = row.entryType === 'payment';
                  return (
                    <tr key={row.id} className="hover:bg-slate-800/35 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                        {formatDisplayDate(row.date)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-100 text-xs sm:text-sm">
                          {row.itemQty}
                        </div>
                        {row.notes && (
                          <div className="text-xs text-slate-400 mt-0.5">{row.notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                        {isPaymentOnly ? '—' : row.biltyNo || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm tabular-nums text-slate-100 whitespace-nowrap">
                        {row.billAmount > 0 ? formatCurrencyINR(row.billAmount) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm font-semibold tabular-nums text-slate-50 whitespace-nowrap">
                        {formatCurrencyINR(row.runningTotalBill)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap">
                        <div className={row.paidAmount > 0 ? 'text-emerald-400 font-medium' : 'text-slate-500'}>
                          {row.paidAmount > 0 ? formatCurrencyINR(row.paidAmount) : '0'}
                        </div>
                        {row.paidAmount > 0 && row.paidDate && row.paidDate !== row.date && (
                          <div className="text-[11px] text-slate-500">
                            {formatDisplayDate(row.paidDate)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap">
                        <div
                          className={`font-semibold ${
                            row.runningBaqaya > 0
                              ? 'text-rose-400'
                              : row.runningBaqaya < 0
                              ? 'text-sky-400'
                              : 'text-emerald-400'
                          }`}
                        >
                          {row.runningBaqaya === 0
                            ? '₹0 Settled'
                            : `${formatCurrencyINR(Math.abs(row.runningBaqaya))} ${
                                row.runningBaqaya > 0 ? 'Due' : 'Adv'
                              }`}
                        </div>
                      </td>
                      <td className="no-print py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          {row.entryType === 'bilty' && row.rowBaqaya > 0 && (
                            <button
                              type="button"
                              onClick={() => onQuickPay(row)}
                              title="Record payment for this bilty"
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-emerald-400 hover:bg-emerald-950/60 rounded transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Pay</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditEntry(row)}
                            title="Edit entry"
                            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(row)}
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
              <tfoot>
                <tr className="border-t-2 border-slate-700 bg-[#0b1120] font-semibold text-xs sm:text-sm">
                  <td colSpan={3} className="py-3.5 px-4 text-slate-300">
                    Closing Khata Balance ({party.name})
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-100">
                    {formatCurrencyINR(totals.totalBill)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-50">
                    {formatCurrencyINR(totals.totalBill)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-400">
                    {formatCurrencyINR(totals.totalPaid)}
                  </td>
                  <td
                    className={`py-3.5 px-4 text-right font-mono tabular-nums ${
                      totals.netBaqaya > 0
                        ? 'text-rose-400'
                        : totals.netBaqaya < 0
                        ? 'text-sky-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {totals.netBaqaya === 0
                      ? '₹0 Settled'
                      : `${formatCurrencyINR(Math.abs(totals.netBaqaya))} ${
                          totals.netBaqaya > 0 ? 'Due' : 'Adv'
                        }`}
                  </td>
                  <td className="no-print py-3.5 px-4" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

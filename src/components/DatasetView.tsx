import React, { useState } from 'react';
import { Check, Upload } from 'lucide-react';
import {
  formatCurrencyINR,
  parseCsvOrJsonDataset,
  type ImportedDatasetRow,
} from '../lib/dataset';

interface DatasetViewProps {
  onImportRows: (
    rows: ImportedDatasetRow[],
  ) => Promise<{ partiesAdded: number; biltiesAdded: number }>;
  onSkipSetup: () => Promise<void>;
}

export const DatasetView: React.FC<DatasetViewProps> = ({
  onImportRows,
  onSkipSetup,
}) => {
  const [rawText, setRawText] = useState('');
  const [previewRows, setPreviewRows] = useState<ImportedDatasetRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTextChange = (nextText: string) => {
    setRawText(nextText);
    setError(null);
    if (!nextText.trim()) {
      setPreviewRows([]);
      return;
    }
    try {
      setPreviewRows(parseCsvOrJsonDataset(nextText));
    } catch {
      setPreviewRows([]);
      setError('Could not parse CSV or JSON format. Check commas, quotes, or JSON brackets.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      handleTextChange(content);
    };
    reader.readAsText(file);
  };

  const handleCommitImport = async () => {
    if (previewRows.length === 0) {
      setError('Please upload a CSV/JSON file or paste your dataset rows first.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onImportRows(previewRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
      setBusy(false);
    }
  };

  const handleSkipClick = async () => {
    setBusy(true);
    setError(null);
    try {
      await onSkipSetup();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete setup.');
      setBusy(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50 font-display">
            One-Time Initial Dataset Setup
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Upload or paste your real customer &amp; bilty dataset once below. Once saved, this setup screen hides permanently for your client.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSkipClick}
          disabled={busy}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-300 bg-[#111827] border border-slate-700 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap self-start"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Start Fresh &amp; Hide Setup</span>
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 bg-rose-950/60 border border-rose-800 rounded-xl text-xs font-medium text-rose-300">
          {error}
        </div>
      )}

      {/* Custom CSV / JSON Importer */}
      <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-100 font-display">
              Import Dataset (CSV or JSON)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Columns: date, partyName, pageNumber, phone, city, address, gstNo, transport, itemQty, biltyNo, billAmount, paidAmount, notes
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-100 bg-[#090d16] border border-slate-700 hover:bg-slate-800 rounded-lg cursor-pointer transition-colors whitespace-nowrap self-start">
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span>Upload .csv / .json File</span>
            <input
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
        </div>

        <textarea
          rows={6}
          value={rawText}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="Paste your CSV or JSON rows here, or upload a file above..."
          className="w-full p-3 text-xs font-mono bg-[#090d16] border border-slate-700/80 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
        />

        {previewRows.length > 0 && (
          <div className="border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-[#0b1120] border-b border-slate-800 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-300">
                Preview ({previewRows.length} rows ready)
              </span>
              <button
                type="button"
                onClick={handleCommitImport}
                disabled={busy}
                className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                {busy ? 'Importing...' : `Save ${previewRows.length} Rows & Finish Setup`}
              </button>
            </div>
            <div className="overflow-x-auto max-h-60">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3">Party</th>
                    <th className="py-2 px-3">Phone</th>
                    <th className="py-2 px-3">Item / Qty</th>
                    <th className="py-2 px-3">Bilti No.</th>
                    <th className="py-2 px-3 text-right">Bill</th>
                    <th className="py-2 px-3 text-right">Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums text-slate-200">
                  {previewRows.slice(0, 25).map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-3">{row.date}</td>
                      <td className="py-2 px-3 font-sans font-medium text-slate-100">
                        {row.partyName}
                      </td>
                      <td className="py-2 px-3 text-slate-400">{row.phone || '—'}</td>
                      <td className="py-2 px-3 font-sans">{row.itemQty}</td>
                      <td className="py-2 px-3">{row.biltyNo || '—'}</td>
                      <td className="py-2 px-3 text-right">{formatCurrencyINR(row.billAmount)}</td>
                      <td className="py-2 px-3 text-right text-emerald-400">
                        {formatCurrencyINR(row.paidAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { formatCurrencyINR, getTodayISO } from '../lib/dataset';
import {
  BLUEPRINT_LIMITS,
  type BiltyEntryRecord,
  type EntryType,
  type PartyRecord,
} from '../types/ledger';
import type { BiltyEntryInput, PartyInput } from '../services/ledgerService';

interface PartyModalProps {
  open: boolean;
  editingParty: PartyRecord | null;
  suggestedPageNumber: number;
  onClose: () => void;
  onSave: (input: PartyInput) => Promise<void>;
}

const inputDarkClass =
  'w-full px-3 py-2 text-sm bg-[#090d16] border border-slate-700/80 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500';

export const PartyModal: React.FC<PartyModalProps> = ({
  open,
  editingParty,
  suggestedPageNumber,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [pageNumber, setPageNumber] = useState('1');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [gstNo, setGstNo] = useState('');
  const [transport, setTransport] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingParty) {
      setName(editingParty.name);
      setPageNumber(String(editingParty.pageNumber));
      setPhone(editingParty.phone ?? '');
      setCity(editingParty.city ?? '');
      setAddress(editingParty.address ?? '');
      setGstNo(editingParty.gstNo ?? '');
      setTransport(editingParty.transport ?? '');
      setNotes(editingParty.notes ?? '');
    } else {
      setName('');
      setPageNumber(String(suggestedPageNumber));
      setPhone('');
      setCity('');
      setAddress('');
      setGstNo('');
      setTransport('');
      setNotes('');
    }
  }, [open, editingParty, suggestedPageNumber]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const pageInt = Number(pageNumber);
    if (!cleanName) {
      setError('Please enter the customer / party name.');
      return;
    }
    if (cleanName.length > BLUEPRINT_LIMITS.PARTY_NAME_MAX) {
      setError(`Party name must be ${BLUEPRINT_LIMITS.PARTY_NAME_MAX} characters or fewer.`);
      return;
    }
    if (
      !Number.isInteger(pageInt) ||
      pageInt < BLUEPRINT_LIMITS.PAGE_NUMBER_MIN ||
      pageInt > BLUEPRINT_LIMITS.PAGE_NUMBER_MAX
    ) {
      setError('Page number must be a whole number starting from 1.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: cleanName,
        pageNumber: pageInt,
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
        gstNo: gstNo.trim(),
        transport: transport.trim(),
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save customer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#111827] border border-slate-800 rounded-xl w-full max-w-lg p-6 my-8">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <h3 className="text-base font-bold text-slate-50 font-display">
            {editingParty ? 'Edit Customer Details' : 'Add New Customer / Party'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 text-slate-400 hover:text-slate-100 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="px-3 py-2 text-xs text-rose-300 bg-rose-950/60 border border-rose-800 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Customer / Party Name
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.PARTY_NAME_MAX}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter customer or party name"
                className={inputDarkClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Page No.
              </label>
              <input
                type="number"
                required
                min={1}
                max={BLUEPRINT_LIMITS.PAGE_NUMBER_MAX}
                value={pageNumber}
                onChange={(e) => setPageNumber(e.target.value)}
                className={`${inputDarkClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Mobile / Phone Number
              </label>
              <input
                type="tel"
                maxLength={BLUEPRINT_LIMITS.PHONE_MAX}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 98290-11204"
                className={`${inputDarkClass} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                City / Station
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.CITY_MAX}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Jaipur"
                className={inputDarkClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Preferred Transport
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.TRANSPORT_MAX}
                value={transport}
                onChange={(e) => setTransport(e.target.value)}
                placeholder="e.g. Marwar Roadlines"
                className={inputDarkClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                GSTIN (Optional)
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.GST_MAX}
                value={gstNo}
                onChange={(e) => setGstNo(e.target.value.toUpperCase())}
                placeholder="e.g. 08AABCD1234E1Z5"
                className={`${inputDarkClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Shop / Billing Address
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.ADDRESS_MAX}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Shop 14, Industrial Area, Jaipur"
              className={inputDarkClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.PARTY_NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Credit terms or delivery instructions"
              className={inputDarkClass}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {saving ? 'Saving...' : editingParty ? 'Update Customer' : 'Save Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface BiltyModalProps {
  open: boolean;
  parties: PartyRecord[];
  defaultPartyId: string | null;
  defaultEntryType: EntryType;
  editingEntry: BiltyEntryRecord | null;
  onClose: () => void;
  onSave: (input: BiltyEntryInput) => Promise<void>;
}

export const BiltyModal: React.FC<BiltyModalProps> = ({
  open,
  parties,
  defaultPartyId,
  defaultEntryType,
  editingEntry,
  onClose,
  onSave,
}) => {
  const [partyId, setPartyId] = useState('');
  const [entryType, setEntryType] = useState<EntryType>('bilty');
  const [date, setDate] = useState(getTodayISO());
  const [itemQty, setItemQty] = useState('');
  const [biltyNo, setBiltyNo] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('0');
  const [paidDate, setPaidDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingEntry) {
      setPartyId(editingEntry.partyId);
      setEntryType(editingEntry.entryType);
      setDate(editingEntry.date);
      setItemQty(editingEntry.itemQty);
      setBiltyNo(editingEntry.biltyNo);
      setBillAmount(String(editingEntry.billAmount));
      setPaidAmount(String(editingEntry.paidAmount));
      setPaidDate(editingEntry.paidDate);
      setNotes(editingEntry.notes);
    } else {
      const targetId = defaultPartyId || parties[0]?.id || '';
      const targetParty = parties.find((p) => p.id === targetId);
      setPartyId(targetId);
      setEntryType(defaultEntryType);
      setDate(getTodayISO());
      setItemQty(defaultEntryType === 'payment' ? 'Jama Payment' : '');
      setBiltyNo('');
      setBillAmount(defaultEntryType === 'payment' ? '0' : '');
      setPaidAmount(defaultEntryType === 'payment' ? '' : '0');
      setPaidDate(defaultEntryType === 'payment' ? getTodayISO() : '');
      setNotes(defaultEntryType === 'bilty' ? targetParty?.transport ?? '' : '');
    }
  }, [open, editingEntry, defaultPartyId, defaultEntryType, parties]);

  if (!open) return null;

  const handleEntryTypeSwitch = (nextType: EntryType) => {
    setEntryType(nextType);
    if (nextType === 'payment') {
      setBillAmount('0');
      if (!itemQty || itemQty === '06-BOX') setItemQty('Jama Cash / UPI');
      if (!paidDate) setPaidDate(date || getTodayISO());
    } else if (itemQty === 'Jama Cash / UPI' || itemQty === 'Jama Payment') {
      setItemQty('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const party = parties.find((p) => p.id === partyId);
    if (!party) {
      setError('Please select a valid customer.');
      return;
    }

    const billNum = entryType === 'payment' ? 0 : Number(billAmount || 0);
    const paidNum = Number(paidAmount || 0);

    if (!Number.isFinite(billNum) || billNum < 0 || billNum > BLUEPRINT_LIMITS.AMOUNT_MAX) {
      setError('Bill amount must be between 0 and 10,00,00,000.');
      return;
    }
    if (!Number.isFinite(paidNum) || paidNum < 0 || paidNum > BLUEPRINT_LIMITS.AMOUNT_MAX) {
      setError('Paid amount must be between 0 and 10,00,00,000.');
      return;
    }
    if (entryType === 'bilty' && !itemQty.trim()) {
      setError('Please enter item & quantity (e.g. 06-BOX).');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        partyId: party.id,
        partyName: party.name,
        entryType,
        date,
        itemQty: itemQty.trim() || 'Jama Payment',
        biltyNo: entryType === 'payment' ? '' : biltyNo.trim(),
        billAmount: billNum,
        paidAmount: paidNum,
        paidDate: paidNum > 0 ? paidDate || date : '',
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save ledger entry.');
    } finally {
      setSaving(false);
    }
  };

  const computedRowBaqaya =
    (entryType === 'payment' ? 0 : Number(billAmount || 0)) - Number(paidAmount || 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#111827] border border-slate-800 rounded-xl w-full max-w-lg p-6 my-8">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <h3 className="text-base font-bold text-slate-50 font-display">
            {editingEntry
              ? 'Edit Ledger Entry'
              : entryType === 'payment'
              ? 'Record Payment (Jama)'
              : 'New Bilty Entry'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 text-slate-400 hover:text-slate-100 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="px-3 py-2 text-xs text-rose-300 bg-rose-950/60 border border-rose-800 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#090d16] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => handleEntryTypeSwitch('bilty')}
              className={`py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                entryType === 'bilty'
                  ? 'bg-slate-800 text-amber-400'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Bilty Dispatch (Bill)
            </button>
            <button
              type="button"
              onClick={() => handleEntryTypeSwitch('payment')}
              className={`py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                entryType === 'payment'
                  ? 'bg-slate-800 text-emerald-400'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Payment Only (Jama)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Party / Customer
              </label>
              <select
                value={partyId}
                onChange={(e) => setPartyId(e.target.value)}
                required
                className={inputDarkClass}
              >
                {parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    P.{p.pageNumber} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`${inputDarkClass} font-mono`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {entryType === 'bilty' ? 'Item / Qty (ATTM)' : 'Payment Mode / Detail'}
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.ITEM_QTY_MAX}
                value={itemQty}
                onChange={(e) => setItemQty(e.target.value)}
                placeholder={entryType === 'bilty' ? 'Item & quantity' : 'Payment mode'}
                className={inputDarkClass}
              />
            </div>

            {entryType === 'bilty' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Bilti No.
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.BILTY_NO_MAX}
                  value={biltyNo}
                  onChange={(e) => setBiltyNo(e.target.value)}
                  placeholder="Bilty / LR number"
                  className={`${inputDarkClass} font-mono`}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {entryType === 'bilty' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Bill Amount (₹)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step="any"
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  placeholder="0"
                  className={`${inputDarkClass} font-mono tabular-nums`}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Paid / Jama (₹)
              </label>
              <input
                type="number"
                min={0}
                step="any"
                required={entryType === 'payment'}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder="0"
                className={`${inputDarkClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Paid Date
              </label>
              <input
                type="date"
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                className={`${inputDarkClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Transport / Remarks (Optional)
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.ENTRY_NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Marwar Roadlines"
              className={inputDarkClass}
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-800">
            <div className="text-xs text-slate-400">
              Row Net:{' '}
              <span
                className={`font-mono font-semibold tabular-nums ${
                  computedRowBaqaya > 0
                    ? 'text-rose-400'
                    : computedRowBaqaya < 0
                    ? 'text-emerald-400'
                    : 'text-slate-100'
                }`}
              >
                {computedRowBaqaya > 0
                  ? `${formatCurrencyINR(computedRowBaqaya)} Baqaya`
                  : computedRowBaqaya < 0
                  ? `${formatCurrencyINR(Math.abs(computedRowBaqaya))} Jama`
                  : 'Settled'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                {saving ? 'Saving...' : editingEntry ? 'Save Changes' : 'Save Entry'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface QuickPayModalProps {
  entry: BiltyEntryRecord | null;
  onClose: () => void;
  onConfirm: (biltyId: string, totalPaidAmount: number, paidDate: string, notes: string) => Promise<void>;
}

export const QuickPayModal: React.FC<QuickPayModalProps> = ({
  entry,
  onClose,
  onConfirm,
}) => {
  const [addAmount, setAddAmount] = useState('');
  const [paidDate, setPaidDate] = useState(getTodayISO());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!entry) return;
    const remaining = Math.max(0, entry.billAmount - entry.paidAmount);
    setAddAmount(remaining > 0 ? String(remaining) : '0');
    setPaidDate(getTodayISO());
    setNotes(entry.notes);
    setError(null);
  }, [entry]);

  if (!entry) return null;

  const remainingBefore = Math.max(0, entry.billAmount - entry.paidAmount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const added = Number(addAmount || 0);
    if (!Number.isFinite(added) || added < 0) {
      setError('Payment amount must be 0 or greater.');
      return;
    }
    const newTotalPaid = entry.paidAmount + added;
    if (newTotalPaid > BLUEPRINT_LIMITS.AMOUNT_MAX) {
      setError('Payment exceeds maximum allowed ledger value.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onConfirm(entry.id, newTotalPaid, paidDate, notes);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-slate-800 rounded-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-50 font-display">
              Update Payment (Jama)
            </h3>
            <p className="text-xs text-slate-400">
              {entry.partyName} · Bilti {entry.biltyNo || '—'} · {entry.itemQty}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 text-slate-400 hover:text-slate-100 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 bg-[#090d16] border border-slate-800 rounded-lg p-3 mb-4 text-xs">
          <div>
            <div className="text-slate-400">Bill</div>
            <div className="font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
              {formatCurrencyINR(entry.billAmount)}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Already Paid</div>
            <div className="font-mono font-semibold text-emerald-400 tabular-nums mt-0.5">
              {formatCurrencyINR(entry.paidAmount)}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Row Baqaya</div>
            <div className="font-mono font-semibold text-rose-400 tabular-nums mt-0.5">
              {formatCurrencyINR(remainingBefore)}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="px-3 py-2 text-xs text-rose-300 bg-rose-950/60 border border-rose-800 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Received Now (₹)
              </label>
              <input
                type="number"
                required
                min={0}
                step="any"
                value={addAmount}
                onChange={(e) => setAddAmount(e.target.value)}
                className={`${inputDarkClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Payment Date
              </label>
              <input
                type="date"
                required
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                className={`${inputDarkClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Payment Note
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.ENTRY_NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Cash / UPI / Cheque"
              className={inputDarkClass}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {saving ? 'Updating...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  open,
  title,
  description,
  onCancel,
  onConfirm,
}) => {
  const [deleting, setDeleting] = useState(false);

  if (!open) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm();
      onCancel();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-slate-800 rounded-xl w-full max-w-sm p-6">
        <h3 className="text-base font-bold text-slate-50 font-display mb-2">{title}</h3>
        <p className="text-xs text-slate-400 leading-relaxed mb-5">{description}</p>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
  onSavePassword: (newPassword: string) => Promise<void>;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  open,
  onClose,
  onSavePassword,
}) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNewPassword('');
    setConfirmPassword('');
    setError(null);
    setDone(false);
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await onSavePassword(newPassword);
      setDone(true);
      setTimeout(() => onClose(), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-slate-800 rounded-xl w-full max-w-sm p-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <h3 className="text-base font-bold text-slate-50 font-display">
            Change Password
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 text-slate-400 hover:text-slate-100 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="px-3 py-2 text-xs text-rose-300 bg-rose-950/60 border border-rose-800 rounded-lg">
              {error}
            </div>
          )}
          {done && (
            <div className="px-3 py-2 text-xs text-emerald-300 bg-emerald-950/60 border border-emerald-800 rounded-lg">
              Password updated successfully.
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className={inputDarkClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className={inputDarkClass}
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


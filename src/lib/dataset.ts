import type {
  BiltyEntryRecord,
  ComputedLedgerRow,
  EntryType,
  PartyRecord,
  PartySummary,
} from '../types/ledger';

export interface ImportedDatasetRow {
  partyName: string;
  pageNumber?: number;
  phone: string;
  city: string;
  address: string;
  gstNo: string;
  transport: string;
  entryType: EntryType;
  date: string;
  itemQty: string;
  biltyNo: string;
  billAmount: number;
  paidAmount: number;
  paidDate: string;
  notes: string;
}

export function formatCurrencyINR(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '—';
  const [y, m, d] = isoDate.split('-');
  return `${d}-${m}-${y.slice(2)}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computePartyLedgerRows(entries: BiltyEntryRecord[]): ComputedLedgerRow[] {
  const sorted = [...entries].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.createdAt !== b.createdAt) return a.createdAt.localeCompare(b.createdAt);
    return a.id.localeCompare(b.id);
  });

  let runningTotalBill = 0;
  let runningTotalPaid = 0;

  return sorted.map((entry) => {
    runningTotalBill += Number(entry.billAmount) || 0;
    runningTotalPaid += Number(entry.paidAmount) || 0;
    const runningBaqaya = runningTotalBill - runningTotalPaid;
    const rowBaqaya = (Number(entry.billAmount) || 0) - (Number(entry.paidAmount) || 0);
    return {
      ...entry,
      runningTotalBill,
      runningTotalPaid,
      runningBaqaya,
      rowBaqaya,
    };
  });
}

export function computePartySummaries(
  parties: PartyRecord[],
  bilties: BiltyEntryRecord[],
): PartySummary[] {
  const byParty = new Map<string, BiltyEntryRecord[]>();
  for (const entry of bilties) {
    const list = byParty.get(entry.partyId);
    if (list) list.push(entry);
    else byParty.set(entry.partyId, [entry]);
  }

  return [...parties]
    .sort((a, b) => a.pageNumber - b.pageNumber || a.name.localeCompare(b.name))
    .map((party) => {
      const list = byParty.get(party.id) ?? [];
      let totalBill = 0;
      let totalPaid = 0;
      let biltyCount = 0;
      let lastDate: string | null = null;
      for (const item of list) {
        totalBill += Number(item.billAmount) || 0;
        totalPaid += Number(item.paidAmount) || 0;
        if (item.entryType === 'bilty') biltyCount += 1;
        if (!lastDate || item.date > lastDate) lastDate = item.date;
      }
      return {
        party,
        biltyCount,
        totalBill,
        totalPaid,
        totalBaqaya: totalBill - totalPaid,
        lastDate,
      };
    });
}

export function normalizeDateToISO(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dmy = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (dmy) {
    const dd = dmy[1].padStart(2, '0');
    const mm = dmy[2].padStart(2, '0');
    const yyyy = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    const candidate = `${yyyy}-${mm}-${dd}`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(candidate)) return candidate;
  }
  return getTodayISO();
}

export function parseCsvOrJsonDataset(text: string): ImportedDatasetRow[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as unknown;
    const arr: Array<Record<string, unknown>> = Array.isArray(parsed)
      ? (parsed as Array<Record<string, unknown>>)
      : typeof parsed === 'object' &&
        parsed !== null &&
        Array.isArray((parsed as { entries?: unknown }).entries)
      ? (parsed as { entries: Array<Record<string, unknown>> }).entries
      : [];
    return arr
      .map((row: Record<string, unknown>): ImportedDatasetRow | null => {
        const partyName = String(row.partyName ?? row.party ?? row.name ?? '').trim();
        if (!partyName) return null;
        const billAmount = Math.max(0, Number(row.billAmount ?? row.bill ?? 0) || 0);
        const paidAmount = Math.max(0, Number(row.paidAmount ?? row.paid ?? 0) || 0);
        const biltyNo = String(row.biltyNo ?? row.bilty ?? '').trim();
        const entryType: EntryType =
          row.entryType === 'payment' || (billAmount === 0 && paidAmount > 0 && !biltyNo)
            ? 'payment'
            : 'bilty';
        return {
          partyName,
          pageNumber: row.pageNumber ? Number(row.pageNumber) : undefined,
          phone: String(row.phone ?? row.mobile ?? '').trim(),
          city: String(row.city ?? '').trim(),
          address: String(row.address ?? '').trim(),
          gstNo: String(row.gstNo ?? row.gst ?? '').trim(),
          transport: String(row.transport ?? '').trim(),
          entryType,
          date: normalizeDateToISO(String(row.date ?? '')),
          itemQty: String(
            row.itemQty ?? row.item ?? (entryType === 'payment' ? 'Jama Payment' : '01-BOX'),
          ).trim(),
          biltyNo,
          billAmount,
          paidAmount,
          paidDate: row.paidDate
            ? normalizeDateToISO(String(row.paidDate))
            : paidAmount > 0
            ? normalizeDateToISO(String(row.date ?? ''))
            : '',
          notes: String(row.notes ?? '').trim(),
        };
      })
      .filter((r: ImportedDatasetRow | null): r is ImportedDatasetRow => r !== null);
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  const splitCsvLine = (line: string): string[] => {
    const cols: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cols.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cols.push(current.trim());
    return cols;
  };

  const firstCols = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = firstCols.some(
    (c) => c.includes('party') || c.includes('bilty') || c.includes('bill') || c.includes('date'),
  );

  const headerMap = hasHeader
    ? firstCols
    : ['date', 'party', 'item', 'bilty', 'bill', 'paid', 'notes'];
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const findIndex = (keywords: string[], fallback: number): number => {
    const idx = headerMap.findIndex((h) => keywords.some((k) => h.includes(k)));
    return idx >= 0 ? idx : fallback;
  };

  const dateIdx = findIndex(['date'], 0);
  const partyIdx = findIndex(['party', 'name'], 1);
  const pageIdx = headerMap.findIndex((h) => h.includes('page'));
  const phoneIdx = headerMap.findIndex((h) => h.includes('phone') || h.includes('mobile'));
  const cityIdx = headerMap.findIndex((h) => h.includes('city') || h.includes('station'));
  const addressIdx = headerMap.findIndex((h) => h.includes('address'));
  const gstIdx = headerMap.findIndex((h) => h.includes('gst'));
  const transportIdx = headerMap.findIndex((h) => h.includes('transport'));
  const itemIdx = findIndex(['item', 'attm', 'qty', 'desc'], 2);
  const biltyIdx = findIndex(['bilty', 'bilti', 'lr'], 3);
  const billIdx = findIndex(['bill'], 4);
  const paidIdx = findIndex(['paid', 'jama'], 5);
  const notesIdx = findIndex(['note', 'remark'], 6);

  return dataLines
    .map((line): ImportedDatasetRow | null => {
      const cols = splitCsvLine(line);
      const partyName = (cols[partyIdx] ?? '').trim();
      if (!partyName) return null;
      const billAmount = Math.max(0, Number((cols[billIdx] ?? '0').replace(/[^0-9.-]/g, '')) || 0);
      const paidAmount = Math.max(0, Number((cols[paidIdx] ?? '0').replace(/[^0-9.-]/g, '')) || 0);
      const biltyNo = (cols[biltyIdx] ?? '').trim();
      const date = normalizeDateToISO(cols[dateIdx] ?? '');
      const entryType: EntryType =
        billAmount === 0 && paidAmount > 0 && !biltyNo ? 'payment' : 'bilty';
      const itemQty =
        (cols[itemIdx] ?? '').trim() || (entryType === 'payment' ? 'Jama Payment' : '01-BOX');
      const pageRaw = pageIdx >= 0 ? Number(cols[pageIdx]) : NaN;
      return {
        partyName,
        pageNumber: Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : undefined,
        phone: phoneIdx >= 0 ? (cols[phoneIdx] ?? '').trim() : '',
        city: cityIdx >= 0 ? (cols[cityIdx] ?? '').trim() : '',
        address: addressIdx >= 0 ? (cols[addressIdx] ?? '').trim() : '',
        gstNo: gstIdx >= 0 ? (cols[gstIdx] ?? '').trim() : '',
        transport: transportIdx >= 0 ? (cols[transportIdx] ?? '').trim() : '',
        entryType,
        date,
        itemQty,
        biltyNo,
        billAmount,
        paidAmount,
        paidDate: paidAmount > 0 ? date : '',
        notes: (cols[notesIdx] ?? '').trim(),
      };
    })
    .filter((r: ImportedDatasetRow | null): r is ImportedDatasetRow => r !== null);
}

export function exportLedgerToCSV(parties: PartyRecord[], bilties: BiltyEntryRecord[]): string {
  const partyMap = new Map(parties.map((p) => [p.id, p]));
  const headers = [
    'Page',
    'Party Name',
    'Phone',
    'City',
    'Address',
    'GST No',
    'Transport',
    'Date',
    'Type',
    'Item / Qty',
    'Bilti No',
    'Bill Amount',
    'Paid Amount',
    'Paid Date',
    'Notes',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = [...bilties]
    .sort((a, b) => a.partyName.localeCompare(b.partyName) || a.date.localeCompare(b.date))
    .map((b) => {
      const p = partyMap.get(b.partyId);
      return [
        p?.pageNumber ?? '',
        b.partyName,
        p?.phone ?? '',
        p?.city ?? '',
        p?.address ?? '',
        p?.gstNo ?? '',
        p?.transport ?? '',
        b.date,
        b.entryType,
        b.itemQty,
        b.biltyNo,
        b.billAmount,
        b.paidAmount,
        b.paidDate,
        b.notes,
      ];
    });

  return [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join(
    '\n',
  );
}

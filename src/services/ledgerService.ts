import { supabase } from '../supabase';
import { getTodayISO, type ImportedDatasetRow } from '../lib/dataset';
import {
  BLUEPRINT_LIMITS,
  type BiltyEntryRecord,
  type EntryType,
  type PartyRecord,
} from '../types/ledger';

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val * 100) / 100));
}

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.floor(val)));
}

function sanitizeDate(val: string, allowEmpty = false): string {
  const trimmed = val.trim();
  if (allowEmpty && trimmed === '') return '';
  if (BLUEPRINT_LIMITS.DATE_REGEX.test(trimmed)) return trimmed;
  return allowEmpty ? '' : getTodayISO();
}

interface SupabasePartyRow {
  id: string;
  owner_id: string;
  name: string;
  page_number: number;
  phone: string;
  city: string;
  address: string;
  gst_no: string;
  transport: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

interface SupabaseBiltyRow {
  id: string;
  owner_id: string;
  party_id: string;
  party_name: string;
  entry_type: EntryType;
  date: string;
  item_qty: string;
  bilty_no: string;
  bill_amount: number | string;
  paid_amount: number | string;
  paid_date: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

function mapPartyRow(row: SupabasePartyRow): PartyRecord {
  const name = row.name ?? '';
  return {
    id: row.id,
    ownerId: row.owner_id,
    name,
    nameLower: name.toLowerCase(),
    pageNumber: Number(row.page_number) || 1,
    phone: row.phone ?? '',
    city: row.city ?? '',
    address: row.address ?? '',
    gstNo: row.gst_no ?? '',
    transport: row.transport ?? '',
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBiltyRow(row: SupabaseBiltyRow): BiltyEntryRecord {
  return {
    id: row.id,
    ownerId: row.owner_id,
    partyId: row.party_id,
    partyName: row.party_name ?? '',
    entryType: row.entry_type === 'payment' ? 'payment' : 'bilty',
    date: String(row.date).slice(0, 10),
    itemQty: row.item_qty ?? '',
    biltyNo: row.bilty_no ?? '',
    billAmount: Number(row.bill_amount) || 0,
    paidAmount: Number(row.paid_amount) || 0,
    paidDate: row.paid_date ?? '',
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchPartiesAndBilties(ownerId: string): Promise<{
  parties: PartyRecord[];
  bilties: BiltyEntryRecord[];
}> {
  const [partiesRes, biltiesRes] = await Promise.all([
    supabase
      .from('parties')
      .select('*')
      .eq('owner_id', ownerId)
      .order('page_number', { ascending: true })
      .order('name', { ascending: true }),
    supabase
      .from('bilties')
      .select('*')
      .eq('owner_id', ownerId)
      .order('date', { ascending: true })
      .order('created_at', { ascending: true }),
  ]);

  if (partiesRes.error) throw new Error(partiesRes.error.message);
  if (biltiesRes.error) throw new Error(biltiesRes.error.message);

  return {
    parties: ((partiesRes.data ?? []) as SupabasePartyRow[]).map(mapPartyRow),
    bilties: ((biltiesRes.data ?? []) as SupabaseBiltyRow[]).map(mapBiltyRow),
  };
}

export async function markDatasetInitialized(): Promise<void> {
  const { error } = await supabase.auth.updateUser({
    data: { dataset_initialized: true },
  });
  if (error) throw new Error(error.message);
}

export interface PartyInput {
  name: string;
  pageNumber: number;
  phone: string;
  city: string;
  address: string;
  gstNo: string;
  transport: string;
  notes: string;
}

export async function createParty(ownerId: string, input: PartyInput): Promise<string> {
  const name = clampString(input.name, BLUEPRINT_LIMITS.PARTY_NAME_MAX);
  if (!name) throw new Error('Party name is required.');

  const { data, error } = await supabase
    .from('parties')
    .insert({
      owner_id: ownerId,
      name,
      page_number: clampInt(
        input.pageNumber,
        BLUEPRINT_LIMITS.PAGE_NUMBER_MIN,
        BLUEPRINT_LIMITS.PAGE_NUMBER_MAX,
      ),
      phone: clampString(input.phone, BLUEPRINT_LIMITS.PHONE_MAX),
      city: clampString(input.city, BLUEPRINT_LIMITS.CITY_MAX),
      address: clampString(input.address, BLUEPRINT_LIMITS.ADDRESS_MAX),
      gst_no: clampString(input.gstNo, BLUEPRINT_LIMITS.GST_MAX),
      transport: clampString(input.transport, BLUEPRINT_LIMITS.TRANSPORT_MAX),
      notes: clampString(input.notes, BLUEPRINT_LIMITS.PARTY_NOTES_MAX),
    })
    .select('id')
    .single();

  if (error) throw new Error(error.message);
  return data.id as string;
}

export async function updateParty(partyId: string, input: PartyInput): Promise<void> {
  const name = clampString(input.name, BLUEPRINT_LIMITS.PARTY_NAME_MAX);
  if (!name) throw new Error('Party name is required.');

  const { error } = await supabase
    .from('parties')
    .update({
      name,
      page_number: clampInt(
        input.pageNumber,
        BLUEPRINT_LIMITS.PAGE_NUMBER_MIN,
        BLUEPRINT_LIMITS.PAGE_NUMBER_MAX,
      ),
      phone: clampString(input.phone, BLUEPRINT_LIMITS.PHONE_MAX),
      city: clampString(input.city, BLUEPRINT_LIMITS.CITY_MAX),
      address: clampString(input.address, BLUEPRINT_LIMITS.ADDRESS_MAX),
      gst_no: clampString(input.gstNo, BLUEPRINT_LIMITS.GST_MAX),
      transport: clampString(input.transport, BLUEPRINT_LIMITS.TRANSPORT_MAX),
      notes: clampString(input.notes, BLUEPRINT_LIMITS.PARTY_NOTES_MAX),
      updated_at: new Date().toISOString(),
    })
    .eq('id', partyId);

  if (error) throw new Error(error.message);
}

export async function deletePartyWithEntries(
  partyId: string,
  _partyBiltyIds?: string[],
): Promise<void> {
  const { error } = await supabase.from('parties').delete().eq('id', partyId);
  if (error) throw new Error(error.message);
}

export interface BiltyEntryInput {
  partyId: string;
  partyName: string;
  entryType: EntryType;
  date: string;
  itemQty: string;
  biltyNo: string;
  billAmount: number;
  paidAmount: number;
  paidDate: string;
  notes: string;
}

export async function createBiltyEntry(ownerId: string, input: BiltyEntryInput): Promise<string> {
  const itemQty = clampString(
    input.itemQty || (input.entryType === 'payment' ? 'Jama Payment' : '01-BOX'),
    BLUEPRINT_LIMITS.ITEM_QTY_MAX,
  );
  const partyName = clampString(input.partyName, BLUEPRINT_LIMITS.PARTY_NAME_MAX);

  const { data, error } = await supabase
    .from('bilties')
    .insert({
      owner_id: ownerId,
      party_id: input.partyId,
      party_name: partyName,
      entry_type: input.entryType,
      date: sanitizeDate(input.date),
      item_qty: itemQty,
      bilty_no: clampString(input.biltyNo, BLUEPRINT_LIMITS.BILTY_NO_MAX),
      bill_amount: clampNumber(
        input.billAmount,
        BLUEPRINT_LIMITS.AMOUNT_MIN,
        BLUEPRINT_LIMITS.AMOUNT_MAX,
      ),
      paid_amount: clampNumber(
        input.paidAmount,
        BLUEPRINT_LIMITS.AMOUNT_MIN,
        BLUEPRINT_LIMITS.AMOUNT_MAX,
      ),
      paid_date: sanitizeDate(input.paidDate, true),
      notes: clampString(input.notes, BLUEPRINT_LIMITS.ENTRY_NOTES_MAX),
    })
    .select('id')
    .single();

  if (error) throw new Error(error.message);
  return data.id as string;
}

export async function updateBiltyEntry(
  biltyId: string,
  input: BiltyEntryInput,
): Promise<void> {
  const itemQty = clampString(
    input.itemQty || (input.entryType === 'payment' ? 'Jama Payment' : '01-BOX'),
    BLUEPRINT_LIMITS.ITEM_QTY_MAX,
  );
  const partyName = clampString(input.partyName, BLUEPRINT_LIMITS.PARTY_NAME_MAX);

  const { error } = await supabase
    .from('bilties')
    .update({
      party_id: input.partyId,
      party_name: partyName,
      entry_type: input.entryType,
      date: sanitizeDate(input.date),
      item_qty: itemQty,
      bilty_no: clampString(input.biltyNo, BLUEPRINT_LIMITS.BILTY_NO_MAX),
      bill_amount: clampNumber(
        input.billAmount,
        BLUEPRINT_LIMITS.AMOUNT_MIN,
        BLUEPRINT_LIMITS.AMOUNT_MAX,
      ),
      paid_amount: clampNumber(
        input.paidAmount,
        BLUEPRINT_LIMITS.AMOUNT_MIN,
        BLUEPRINT_LIMITS.AMOUNT_MAX,
      ),
      paid_date: sanitizeDate(input.paidDate, true),
      notes: clampString(input.notes, BLUEPRINT_LIMITS.ENTRY_NOTES_MAX),
      updated_at: new Date().toISOString(),
    })
    .eq('id', biltyId);

  if (error) throw new Error(error.message);
}

export async function recordBiltyPayment(
  biltyId: string,
  newPaidAmount: number,
  paidDate: string,
  notes: string,
): Promise<void> {
  const { error } = await supabase
    .from('bilties')
    .update({
      paid_amount: clampNumber(
        newPaidAmount,
        BLUEPRINT_LIMITS.AMOUNT_MIN,
        BLUEPRINT_LIMITS.AMOUNT_MAX,
      ),
      paid_date: sanitizeDate(paidDate || getTodayISO(), true),
      notes: clampString(notes, BLUEPRINT_LIMITS.ENTRY_NOTES_MAX),
      updated_at: new Date().toISOString(),
    })
    .eq('id', biltyId);

  if (error) throw new Error(error.message);
}

export async function deleteBiltyEntry(biltyId: string): Promise<void> {
  const { error } = await supabase.from('bilties').delete().eq('id', biltyId);
  if (error) throw new Error(error.message);
}

export async function importDatasetRows(
  ownerId: string,
  rows: ImportedDatasetRow[],
  existingParties: PartyRecord[],
): Promise<{ partiesAdded: number; biltiesAdded: number }> {
  const partyMap = new Map<string, { id: string; name: string }>();
  for (const p of existingParties) {
    partyMap.set(p.nameLower, { id: p.id, name: p.name });
  }

  let nextPage = existingParties.reduce((max, p) => Math.max(max, p.pageNumber), 0) + 1;
  const newPartiesToInsert: Array<Record<string, unknown>> = [];

  for (const row of rows) {
    const cleanName = clampString(row.partyName, BLUEPRINT_LIMITS.PARTY_NAME_MAX);
    const key = cleanName.toLowerCase();
    if (!cleanName || partyMap.has(key)) continue;

    const pageNum = row.pageNumber
      ? clampInt(
          row.pageNumber,
          BLUEPRINT_LIMITS.PAGE_NUMBER_MIN,
          BLUEPRINT_LIMITS.PAGE_NUMBER_MAX,
        )
      : nextPage++;

    // Mark key as pending so duplicates within the same import don't create duplicate parties
    partyMap.set(key, { id: '', name: cleanName });
    newPartiesToInsert.push({
      owner_id: ownerId,
      name: cleanName,
      page_number: pageNum,
      phone: clampString(row.phone, BLUEPRINT_LIMITS.PHONE_MAX),
      city: clampString(row.city, BLUEPRINT_LIMITS.CITY_MAX),
      address: clampString(row.address, BLUEPRINT_LIMITS.ADDRESS_MAX),
      gst_no: clampString(row.gstNo, BLUEPRINT_LIMITS.GST_MAX),
      transport: clampString(row.transport, BLUEPRINT_LIMITS.TRANSPORT_MAX),
      notes: 'Imported from dataset',
    });
  }

  let partiesAdded = 0;
  if (newPartiesToInsert.length > 0) {
    const { data: insertedParties, error: partyInsertError } = await supabase
      .from('parties')
      .insert(newPartiesToInsert)
      .select('id, name');

    if (partyInsertError) throw new Error(partyInsertError.message);

    for (const inserted of insertedParties ?? []) {
      partyMap.set(String(inserted.name).toLowerCase(), {
        id: inserted.id as string,
        name: inserted.name as string,
      });
      partiesAdded += 1;
    }
  }

  const biltyInserts = rows
    .map((row) => {
      const cleanName = clampString(row.partyName, BLUEPRINT_LIMITS.PARTY_NAME_MAX);
      const target = partyMap.get(cleanName.toLowerCase());
      if (!target || !target.id) return null;
      return {
        owner_id: ownerId,
        party_id: target.id,
        party_name: target.name,
        entry_type: row.entryType,
        date: sanitizeDate(row.date),
        item_qty: clampString(row.itemQty || '01-BOX', BLUEPRINT_LIMITS.ITEM_QTY_MAX),
        bilty_no: clampString(row.biltyNo, BLUEPRINT_LIMITS.BILTY_NO_MAX),
        bill_amount: clampNumber(
          row.billAmount,
          BLUEPRINT_LIMITS.AMOUNT_MIN,
          BLUEPRINT_LIMITS.AMOUNT_MAX,
        ),
        paid_amount: clampNumber(
          row.paidAmount,
          BLUEPRINT_LIMITS.AMOUNT_MIN,
          BLUEPRINT_LIMITS.AMOUNT_MAX,
        ),
        paid_date: sanitizeDate(row.paidDate, true),
        notes: clampString(row.notes, BLUEPRINT_LIMITS.ENTRY_NOTES_MAX),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  let biltiesAdded = 0;
  for (let i = 0; i < biltyInserts.length; i += 200) {
    const chunk = biltyInserts.slice(i, i + 200);
    const { error: biltyError } = await supabase.from('bilties').insert(chunk);
    if (biltyError) throw new Error(biltyError.message);
    biltiesAdded += chunk.length;
  }

  await markDatasetInitialized();
  return { partiesAdded, biltiesAdded };
}

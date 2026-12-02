export const BLUEPRINT_LIMITS = {
  DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
  OPTIONAL_DATE_REGEX: /^(|\d{4}-\d{2}-\d{2})$/,
  DISPLAY_NAME_MAX: 100,
  EMAIL_MAX: 160,
  SHOP_NAME_MAX: 120,
  PARTY_NAME_MAX: 100,
  PAGE_NUMBER_MIN: 1,
  PAGE_NUMBER_MAX: 100000,
  PHONE_MAX: 30,
  CITY_MAX: 80,
  ADDRESS_MAX: 200,
  GST_MAX: 30,
  TRANSPORT_MAX: 100,
  PARTY_NOTES_MAX: 300,
  ITEM_QTY_MAX: 120,
  BILTY_NO_MAX: 50,
  ENTRY_NOTES_MAX: 250,
  AMOUNT_MIN: 0,
  AMOUNT_MAX: 100000000,
} as const;

export type EntryType = 'bilty' | 'payment';

export interface PartyRecord {
  id: string;
  ownerId: string;
  name: string;
  nameLower: string;
  pageNumber: number;
  phone: string;
  city: string;
  address: string;
  gstNo: string;
  transport: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface BiltyEntryRecord {
  id: string;
  ownerId: string;
  partyId: string;
  partyName: string;
  entryType: EntryType;
  date: string; // YYYY-MM-DD
  itemQty: string;
  biltyNo: string;
  billAmount: number;
  paidAmount: number;
  paidDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ComputedLedgerRow extends BiltyEntryRecord {
  runningTotalBill: number;
  runningTotalPaid: number;
  runningBaqaya: number;
  rowBaqaya: number;
}

export interface PartySummary {
  party: PartyRecord;
  biltyCount: number;
  totalBill: number;
  totalPaid: number;
  totalBaqaya: number;
  lastDate: string | null;
}

export type ActiveTab = 'ledger' | 'all-bilties' | 'party-index' | 'dataset';

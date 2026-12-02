import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { TopBar } from './components/TopBar';
import { PartySidebar } from './components/PartySidebar';
import { PartyLedgerView } from './components/PartyLedgerView';
import { AllBiltiesView } from './components/AllBiltiesView';
import { PartyIndexView } from './components/PartyIndexView';
import { DatasetView } from './components/DatasetView';
import {
  BiltyModal,
  ChangePasswordModal,
  ConfirmDeleteModal,
  PartyModal,
  QuickPayModal,
} from './components/Modals';
import { computePartySummaries, type ImportedDatasetRow } from './lib/dataset';
import {
  createBiltyEntry,
  createParty,
  deleteBiltyEntry,
  deletePartyWithEntries,
  fetchPartiesAndBilties,
  importDatasetRows,
  markDatasetInitialized,
  recordBiltyPayment,
  updateBiltyEntry,
  updateParty,
  type BiltyEntryInput,
  type PartyInput,
} from './services/ledgerService';
import type {
  ActiveTab,
  BiltyEntryRecord,
  EntryType,
  PartyRecord,
} from './types/ledger';

function LedgerWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);

  const [parties, setParties] = useState<PartyRecord[]>([]);
  const [bilties, setBilties] = useState<BiltyEntryRecord[]>([]);
  const [datasetInitialized, setDatasetInitialized] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('ledger');
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Modal states
  const [partyModalOpen, setPartyModalOpen] = useState(false);
  const [editingParty, setEditingParty] = useState<PartyRecord | null>(null);

  const [biltyModalOpen, setBiltyModalOpen] = useState(false);
  const [biltyDefaultPartyId, setBiltyDefaultPartyId] = useState<string | null>(null);
  const [biltyDefaultType, setBiltyDefaultType] = useState<EntryType>('bilty');
  const [editingEntry, setEditingEntry] = useState<BiltyEntryRecord | null>(null);

  const [quickPayEntry, setQuickPayEntry] = useState<BiltyEntryRecord | null>(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<
    | { type: 'party'; party: PartyRecord }
    | { type: 'bilty'; entry: BiltyEntryRecord }
    | null
  >(null);

  // Auth listener & Password Recovery detection
  useEffect(() => {
    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      setDatasetInitialized(Boolean(sessionUser?.user_metadata?.dataset_initialized));
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      }
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      setAuthReady(true);
      if (sessionUser) {
        const isInit = Boolean(sessionUser.user_metadata?.dataset_initialized);
        setDatasetInitialized(isInit);
      } else {
        setParties([]);
        setBilties([]);
        setSelectedPartyId(null);
        setDatasetInitialized(false);
        setDataLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const refreshData = useCallback(async (uid: string) => {
    setLoadError(null);
    try {
      const result = await fetchPartiesAndBilties(uid);
      setParties(result.parties);
      setBilties(result.bilties);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load ledger data.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  // Initial fetch + Supabase Real-Time subscription
  useEffect(() => {
    if (!authReady || !user || recoveryMode) return;

    setDataLoading(true);
    void refreshData(user.id);

    const channel = supabase
      .channel(`shop-ledger-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'parties',
          filter: `owner_id=eq.${user.id}`,
        },
        () => {
          void refreshData(user.id);
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bilties',
          filter: `owner_id=eq.${user.id}`,
        },
        () => {
          void refreshData(user.id);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [authReady, user, recoveryMode, refreshData]);

  useEffect(() => {
    if (parties.length === 0) {
      setSelectedPartyId(null);
      return;
    }
    if (!selectedPartyId || !parties.some((p) => p.id === selectedPartyId)) {
      setSelectedPartyId(parties[0].id);
    }
  }, [parties, selectedPartyId]);

  const summaries = useMemo(
    () => computePartySummaries(parties, bilties),
    [parties, bilties],
  );

  const selectedParty = useMemo(
    () => parties.find((p) => p.id === selectedPartyId) ?? null,
    [parties, selectedPartyId],
  );

  const suggestedPageNumber = useMemo(
    () => parties.reduce((max, p) => Math.max(max, p.pageNumber), 0) + 1,
    [parties],
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#090d16] flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-400">
          Loading Deepak Ghelot Plastics Shop...
        </div>
      </div>
    );
  }

  if (!user || recoveryMode) {
    return (
      <LoginScreen
        recoveryMode={recoveryMode}
        onRecoveryComplete={() => setRecoveryMode(false)}
      />
    );
  }

  const showDatasetSetup = !datasetInitialized;

  const openAddParty = () => {
    setEditingParty(null);
    setPartyModalOpen(true);
  };

  const openEditParty = (party: PartyRecord) => {
    setEditingParty(party);
    setPartyModalOpen(true);
  };

  const openAddBilty = (
    partyId: string | null = selectedPartyId,
    entryType: EntryType = 'bilty',
  ) => {
    if (parties.length === 0) {
      openAddParty();
      return;
    }
    setEditingEntry(null);
    setBiltyDefaultPartyId(partyId || parties[0].id);
    setBiltyDefaultType(entryType);
    setBiltyModalOpen(true);
  };

  const openEditEntry = (entry: BiltyEntryRecord) => {
    setEditingEntry(entry);
    setBiltyDefaultPartyId(entry.partyId);
    setBiltyDefaultType(entry.entryType);
    setBiltyModalOpen(true);
  };

  const handleSaveParty = async (input: PartyInput) => {
    if (editingParty) {
      await updateParty(editingParty.id, input);
    } else {
      const newId = await createParty(user.id, input);
      setSelectedPartyId(newId);
      setActiveTab('ledger');
    }
    await refreshData(user.id);
  };

  const handleSaveBilty = async (input: BiltyEntryInput) => {
    if (editingEntry) {
      await updateBiltyEntry(editingEntry.id, input);
    } else {
      await createBiltyEntry(user.id, input);
      setSelectedPartyId(input.partyId);
    }
    await refreshData(user.id);
  };

  const handleQuickPayConfirm = async (
    biltyId: string,
    totalPaidAmount: number,
    paidDate: string,
    notes: string,
  ) => {
    await recordBiltyPayment(biltyId, totalPaidAmount, paidDate, notes);
    await refreshData(user.id);
  };

  const handleImportDataset = async (rows: ImportedDatasetRow[]) => {
    const res = await importDatasetRows(user.id, rows, parties);
    setDatasetInitialized(true);
    setActiveTab('ledger');
    await refreshData(user.id);
    return res;
  };

  const handleSkipDatasetSetup = async () => {
    await markDatasetInitialized();
    setDatasetInitialized(true);
    setActiveTab('ledger');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'party') {
      await deletePartyWithEntries(deleteTarget.party.id);
    } else {
      await deleteBiltyEntry(deleteTarget.entry.id);
    }
    await refreshData(user.id);
  };

  const handleChangePassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
  };

  const handleSelectPartyFromAnywhere = (partyId: string) => {
    setSelectedPartyId(partyId);
    setActiveTab('ledger');
  };

  const displayName =
    (user.user_metadata?.display_name as string | undefined) ||
    user.email?.split('@')[0] ||
    'Shopkeeper';

  const mobileNavItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'ledger', label: 'Party Ledger' },
    { id: 'all-bilties', label: 'All Bilties' },
    { id: 'party-index', label: 'Customers' },
    ...(showDatasetSetup ? [{ id: 'dataset' as const, label: 'Dataset Setup' }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col">
      <TopBar
        activeTab={activeTab}
        showDatasetSetup={showDatasetSetup}
        onTabChange={setActiveTab}
        onAddBilty={() => openAddBilty(selectedPartyId, 'bilty')}
        onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
      />

      {/* Compact Mobile & Tablet Navigation Strip */}
      <div className="no-print lg:hidden bg-[#0f172a] border-b border-slate-800 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {mobileNavItems.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors ${
              activeTab === tab.id
                ? 'bg-slate-800 text-amber-400'
                : 'text-slate-400 hover:bg-slate-800/60'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 flex min-h-0">
        <PartySidebar
          summaries={summaries}
          selectedPartyId={selectedPartyId}
          onSelectParty={handleSelectPartyFromAnywhere}
          onAddParty={openAddParty}
          userDisplayName={displayName}
          userEmail={user.email || ''}
          onChangePassword={() => setPasswordModalOpen(true)}
          onSignOut={() => void supabase.auth.signOut()}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto">
          {loadError && (
            <div className="m-4 sm:m-6 px-4 py-3 bg-rose-950/60 border border-rose-800 rounded-xl text-xs text-rose-300">
              Database error: {loadError}
            </div>
          )}

          {activeTab === 'ledger' && (
            <PartyLedgerView
              party={selectedParty}
              allParties={parties}
              summaries={summaries}
              entries={bilties}
              loading={dataLoading}
              datasetInitialized={datasetInitialized}
              onSelectParty={handleSelectPartyFromAnywhere}
              onAddBilty={(partyId) => openAddBilty(partyId, 'bilty')}
              onAddPayment={(partyId) => openAddBilty(partyId, 'payment')}
              onEditParty={openEditParty}
              onDeleteParty={(party) => setDeleteTarget({ type: 'party', party })}
              onEditEntry={openEditEntry}
              onQuickPay={(entry) => setQuickPayEntry(entry)}
              onDeleteEntry={(entry) => setDeleteTarget({ type: 'bilty', entry })}
              onAddParty={openAddParty}
              onOpenDatasetSetup={() => setActiveTab('dataset')}
            />
          )}

          {activeTab === 'all-bilties' && (
            <AllBiltiesView
              bilties={bilties}
              parties={parties}
              onOpenPartyLedger={handleSelectPartyFromAnywhere}
              onAddBilty={() => openAddBilty(selectedPartyId, 'bilty')}
              onEditEntry={openEditEntry}
              onDeleteEntry={(entry) => setDeleteTarget({ type: 'bilty', entry })}
            />
          )}

          {activeTab === 'party-index' && (
            <PartyIndexView
              summaries={summaries}
              parties={parties}
              bilties={bilties}
              onOpenParty={handleSelectPartyFromAnywhere}
              onAddParty={openAddParty}
            />
          )}

          {activeTab === 'dataset' && showDatasetSetup && (
            <DatasetView
              onImportRows={handleImportDataset}
              onSkipSetup={handleSkipDatasetSetup}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <PartyModal
        open={partyModalOpen}
        editingParty={editingParty}
        suggestedPageNumber={suggestedPageNumber}
        onClose={() => setPartyModalOpen(false)}
        onSave={handleSaveParty}
      />

      <BiltyModal
        open={biltyModalOpen}
        parties={parties}
        defaultPartyId={biltyDefaultPartyId}
        defaultEntryType={biltyDefaultType}
        editingEntry={editingEntry}
        onClose={() => setBiltyModalOpen(false)}
        onSave={handleSaveBilty}
      />

      <QuickPayModal
        entry={quickPayEntry}
        onClose={() => setQuickPayEntry(null)}
        onConfirm={handleQuickPayConfirm}
      />

      <ChangePasswordModal
        open={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        onSavePassword={handleChangePassword}
      />

      <ConfirmDeleteModal
        open={deleteTarget !== null}
        title={
          deleteTarget?.type === 'party'
            ? `Delete Customer "${deleteTarget.party.name}"?`
            : 'Delete Ledger Entry?'
        }
        description={
          deleteTarget?.type === 'party'
            ? `This will permanently delete ${deleteTarget.party.name} (Page ${deleteTarget.party.pageNumber}) and all associated bilty and payment entries.`
            : deleteTarget?.type === 'bilty'
            ? `Remove ${deleteTarget.entry.itemQty} (${deleteTarget.entry.biltyNo || 'Payment'}) from ${deleteTarget.entry.partyName}'s khata?`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LedgerWorkspace />
    </ErrorBoundary>
  );
}

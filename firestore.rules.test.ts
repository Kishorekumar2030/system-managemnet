import { assertFails, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import fs from 'fs';
import { serverTimestamp, setDoc, doc, getDoc, getDocs, collection, updateDoc } from 'firebase/firestore';

async function runDirtyDozenTests() {
  const testEnv = await initializeTestEnvironment({
    projectId: 'deepak-ghelot-plastics-shop-test',
    firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') },
  });

  const ownerUid = 'owner_deepak';
  const attackerUid = 'attacker_user';
  const verifiedOwner = testEnv.authenticatedContext(ownerUid, { email_verified: true }).firestore();
  const unverifiedOwner = testEnv.authenticatedContext(ownerUid, { email_verified: false }).firestore();
  const attacker = testEnv.authenticatedContext(attackerUid, { email_verified: true }).firestore();
  const anon = testEnv.unauthenticatedContext().firestore();

  // Seed legitimate parent party via security-rules-bypassed admin context
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const adminDb = ctx.firestore();
    await setDoc(doc(adminDb, 'parties', 'party_1'), {
      ownerId: ownerUid,
      name: 'XYZ',
      nameLower: 'xyz',
      pageNumber: 1,
      phone: '',
      city: '',
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(adminDb, 'bilties', 'bilty_1'), {
      ownerId: ownerUid,
      partyId: 'party_1',
      partyName: 'XYZ',
      entryType: 'bilty',
      date: '2026-02-02',
      itemQty: '06-BOX',
      biltyNo: '6265',
      billAmount: 4000,
      paidAmount: 2000,
      paidDate: '2026-02-02',
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  // 1. Unauthenticated Read/Write
  await assertFails(getDoc(doc(anon, 'parties', 'party_1')));
  // 2. Unverified Email Write
  await assertFails(setDoc(doc(unverifiedOwner, 'parties', 'party_2'), {
    ownerId: ownerUid, name: 'Deepak', nameLower: 'deepak', pageNumber: 2,
    phone: '', city: '', notes: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }));
  // 3. UID Spoofing on Party Create
  await assertFails(setDoc(doc(attacker, 'parties', 'party_spoof'), {
    ownerId: ownerUid, name: 'Spoof', nameLower: 'spoof', pageNumber: 9,
    phone: '', city: '', notes: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }));
  // 4. Shadow / Ghost Field Injection
  await assertFails(setDoc(doc(verifiedOwner, 'parties', 'party_shadow'), {
    ownerId: ownerUid, name: 'Shadow', nameLower: 'shadow', pageNumber: 3,
    phone: '', city: '', notes: '', isAdmin: true,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }));
  // 5. Path ID Poisoning
  await assertFails(setDoc(doc(verifiedOwner, 'parties', 'bad id!@#'), {
    ownerId: ownerUid, name: 'Bad', nameLower: 'bad', pageNumber: 4,
    phone: '', city: '', notes: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }));
  // 6. Orphaned Bilty Creation
  await assertFails(setDoc(doc(verifiedOwner, 'bilties', 'bilty_orphan'), {
    ownerId: ownerUid, partyId: 'missing_party', partyName: 'Missing', entryType: 'bilty',
    date: '2026-02-02', itemQty: '06-BOX', biltyNo: '6265', billAmount: 4000,
    paidAmount: 0, paidDate: '', notes: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }));
  // 7. Cross-Tenant Bilty Attachment
  await assertFails(setDoc(doc(attacker, 'bilties', 'bilty_cross'), {
    ownerId: attackerUid, partyId: 'party_1', partyName: 'XYZ', entryType: 'bilty',
    date: '2026-02-02', itemQty: '06-BOX', biltyNo: '6265', billAmount: 4000,
    paidAmount: 0, paidDate: '', notes: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }));
  // 8. Immutable Field Tampering
  await assertFails(updateDoc(doc(verifiedOwner, 'bilties', 'bilty_1'), {
    ownerId: attackerUid,
    updatedAt: serverTimestamp(),
  }));
  // 9. Client Timestamp Forgery
  await assertFails(setDoc(doc(verifiedOwner, 'parties', 'party_ts'), {
    ownerId: ownerUid, name: 'TS', nameLower: 'ts', pageNumber: 5,
    phone: '', city: '', notes: '', createdAt: new Date('2020-01-01'), updatedAt: serverTimestamp(),
  }));
  // 10. Negative / Overflow Financial Value
  await assertFails(setDoc(doc(verifiedOwner, 'bilties', 'bilty_neg'), {
    ownerId: ownerUid, partyId: 'party_1', partyName: 'XYZ', entryType: 'bilty',
    date: '2026-02-02', itemQty: '06-BOX', biltyNo: '6265', billAmount: -500,
    paidAmount: 0, paidDate: '', notes: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }));
  // 11. Oversized String Exhaustion
  await assertFails(setDoc(doc(verifiedOwner, 'parties', 'party_long'), {
    ownerId: ownerUid, name: 'X'.repeat(500), nameLower: 'x'.repeat(500), pageNumber: 6,
    phone: '', city: '', notes: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }));
  // 12. Cross-User Query / Scrape
  await assertFails(getDocs(collection(attacker, 'parties')));

  await testEnv.cleanup();
}

export { runDirtyDozenTests };

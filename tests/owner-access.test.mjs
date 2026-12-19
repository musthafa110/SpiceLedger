import { before, after, test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';

let env;
const ownerPath = 'businesses/owner-uid/appdata/main';

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-spiceledger',
    firestore: {
      host: '127.0.0.1',
      port: 8080,
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  });
  await env.clearFirestore();
});

after(async () => { await env?.cleanup(); });

test('owner can create, read and update the exact app data document', async () => {
  const db = env.authenticatedContext('owner-uid').firestore();
  await assertSucceeds(setDoc(doc(db, ownerPath), {
    products: [{ id: 'p1', name: 'Cardamom' }],
    sales: [], purchases: [], expenses: [], borrowings: [], repayments: [], contacts: [],
  }));
  await assertSucceeds(getDoc(doc(db, ownerPath)));
  await assertSucceeds(setDoc(doc(db, ownerPath), { products: [], sales: [] }));
});

test('another signed-in account and a guest cannot access owner data', async () => {
  const other = env.authenticatedContext('other-uid').firestore();
  const guest = env.unauthenticatedContext().firestore();
  for (const db of [other, guest]) {
    await assertFails(getDoc(doc(db, ownerPath)));
    await assertFails(setDoc(doc(db, ownerPath), { products: [] }));
  }
});

test('owner cannot delete the app data document and all other paths are denied', async () => {
  const owner = env.authenticatedContext('owner-uid').firestore();
  await assertFails(deleteDoc(doc(owner, ownerPath)));
  await assertFails(getDoc(doc(owner, 'businesses/owner-uid/products/p1')));
});

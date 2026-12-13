import assert from 'node:assert/strict';
import test from 'node:test';
import { createStore, STORAGE_FALLBACK_NOTICE, STORAGE_KEY } from '../docs/js/storage/store.js';

class MockStorage {
  #entries = new Map();
  quotaExceeded = false;

  getItem(key) {
    return this.#entries.get(key) ?? null;
  }

  setItem(key, value) {
    if (this.quotaExceeded) {
      throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
    }
    this.#entries.set(key, String(value));
  }
}

function saleReceipt(sequence) {
  return {
    type: 'sale',
    date: '2026-01-02',
    sequence,
    number: `NV-2026-${String(sequence).padStart(4, '0')}`,
  };
}

test('profile can be created, replaced, and cleared across store instances', () => {
  const adapter = new MockStorage();
  const store = createStore(adapter);
  const profile = { name: 'Sample shop', currency: 'PEN' };
  const updated = { name: 'Updated shop' };

  assert.deepEqual(store.getProfile(), {});
  store.setProfile(profile);
  assert.deepEqual(createStore(adapter).getProfile(), profile);
  store.setProfile(updated);
  assert.deepEqual(createStore(adapter).getProfile(), updated);
  store.setProfile({});
  assert.deepEqual(createStore(adapter).getProfile(), {});
});

test('catalog upserts by product ID and persists targeted deletions', () => {
  const adapter = new MockStorage();
  const store = createStore(adapter);
  const product = { id: 'demo-1', name: 'Sample product', unitPrice: 5 };
  const other = { id: 'demo-2', name: 'Other product', unitPrice: 9 };
  const updated = { ...product, unitPrice: 7 };

  assert.deepEqual(store.getCatalog(), []);
  store.saveProduct(product);
  store.saveProduct(other);
  assert.deepEqual(createStore(adapter).getCatalog(), [other, product]);
  store.saveProduct(updated);
  assert.deepEqual(createStore(adapter).getCatalog(), [updated, other]);
  store.removeProduct(product.id);
  assert.deepEqual(createStore(adapter).getCatalog(), [other]);
});

test('history upserts by document number and persists targeted deletions', () => {
  const adapter = new MockStorage();
  const store = createStore(adapter);
  const first = saleReceipt(1);
  const second = saleReceipt(2);
  const updated = { ...first, notes: 'Updated receipt' };

  assert.deepEqual(store.getHistory(), []);
  store.saveReceipt(first);
  store.saveReceipt(second);
  assert.deepEqual(createStore(adapter).getHistory(), [second, first]);
  store.saveReceipt(updated);
  assert.deepEqual(createStore(adapter).getHistory(), [updated, second]);
  store.removeReceipt(first.number);
  assert.deepEqual(createStore(adapter).getHistory(), [second]);
});

test('history retains the 200 most recently saved receipts', () => {
  const adapter = new MockStorage();
  const store = createStore(adapter);
  const receipts = Array.from({ length: 201 }, (_, index) => saleReceipt(index + 1));

  for (const receipt of receipts) store.saveReceipt(receipt);

  assert.deepEqual(createStore(adapter).getHistory(), receipts.slice(1).reverse());
});

test('counters persist by document type and year and never rewind on receipt edits or deletions', () => {
  const adapter = new MockStorage();
  const store = createStore(adapter);
  const reopened = createStore(adapter);

  assert.equal(store.getSequence('sale', 2026), 0);
  assert.equal(store.incrementSequence('sale', 2026), 1);
  assert.equal(reopened.incrementSequence('sale', 2026), 2);
  assert.equal(store.getSequence('sale', 2026), 2);
  assert.equal(store.getSequence('quote', 2026), 0);
  assert.equal(store.getSequence('sale', 2027), 0);
  assert.equal(store.incrementSequence('quote', 2026), 1);
  assert.equal(store.incrementSequence('sale', 2027), 1);

  const higher = saleReceipt(5);
  store.saveReceipt(higher);
  assert.equal(reopened.getSequence('sale', 2026), 5);
  store.saveReceipt(saleReceipt(1));
  store.removeReceipt(higher.number);
  assert.equal(reopened.incrementSequence('sale', 2026), 6);
  assert.equal(reopened.getSequence('quote', 2026), 1);
  assert.equal(reopened.getSequence('sale', 2027), 1);
});

test('malformed JSON loads empty defaults and the next write restores persistence', () => {
  const adapter = new MockStorage();
  adapter.setItem(STORAGE_KEY, '{"version":1,"profile":');
  const store = createStore(adapter);

  assert.equal(store.notice, '');
  assert.deepEqual(store.getProfile(), {});
  assert.deepEqual(store.getCatalog(), []);
  assert.deepEqual(store.getHistory(), []);
  assert.equal(store.getSequence('sale', 2026), 0);
  assert.deepEqual(store.getPreferences(), { templateId: 'clasico' });

  const profile = { name: 'Recovered shop' };
  store.setProfile(profile);
  assert.equal(JSON.parse(adapter.getItem(STORAGE_KEY)).version, 1);
  assert.deepEqual(createStore(adapter).getProfile(), profile);
  assert.equal(store.notice, '');
});

test('quota errors retain the failed write in session memory and preserve persisted data', () => {
  const adapter = new MockStorage();
  const store = createStore(adapter);
  const persistedProfile = { name: 'Saved shop' };
  const sessionProfile = { name: 'Session shop' };
  const product = { id: 'demo-1', name: 'Saved product' };

  store.setProfile(persistedProfile);
  store.saveProduct(product);
  store.incrementSequence('sale', 2026);
  assert.equal(store.notice, '');

  adapter.quotaExceeded = true;
  store.setProfile(sessionProfile);
  assert.equal(store.notice, STORAGE_FALLBACK_NOTICE);
  assert.notEqual(store.notice, '');
  assert.deepEqual(store.getProfile(), sessionProfile);
  assert.deepEqual(store.getCatalog(), [product]);

  adapter.quotaExceeded = false;
  assert.equal(store.incrementSequence('sale', 2026), 2);
  assert.equal(store.getSequence('sale', 2026), 2);
  assert.deepEqual(store.getProfile(), sessionProfile);

  const reopened = createStore(adapter);
  assert.deepEqual(reopened.getProfile(), persistedProfile);
  assert.deepEqual(reopened.getCatalog(), [product]);
  assert.equal(reopened.getSequence('sale', 2026), 1);
  assert.equal(reopened.notice, '');
});

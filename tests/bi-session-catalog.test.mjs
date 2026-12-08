import assert from 'node:assert/strict';
import test from 'node:test';
import { createBiSessionCatalog } from '../src/data/bi-session-catalog.ts';

const fixtures = [{ id: 1, name: 'Original' }, { id: 2, name: 'Another' }];
const key = 'catalog';

function session(t, initial) {
  const values = new Map(initial === undefined ? [] : [[key, initial]]);
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const old = Object.getOwnPropertyDescriptor(globalThis, 'window');
  globalThis.window = Object.assign(new EventTarget(), { sessionStorage: storage });
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'window', old);
    else delete globalThis.window;
  });
  return { create: () => createBiSessionCatalog(key, fixtures), storage };
}

test('restores legacy entries, edits and deletions across catalogs without changing fixtures', t => {
  const { create } = session(t, JSON.stringify([{ id: 3, name: 'Legacy', surveyId: 7 }]));
  const first = create();
  const other = create();
  let notifications = 0;
  const unsubscribe = other.subscribe(() => notifications++);
  assert.equal(first.list()[0].surveyId, 7);
  assert.equal(first.save({ id: 1, name: 'Renamed' }), true);
  assert.equal(first.save(fixtures[1], true), true);
  assert.deepEqual(other.list().map(r => r.name), ['Renamed', 'Legacy']);
  unsubscribe();
  assert.equal(first.saveAll([{ id: 4, name: 'First split' }, { id: 5, name: 'Second split' }]), true);
  assert.equal(notifications, 2);
  assert.deepEqual(create().list().map(r => r.id), [4, 5, 1, 3]);
  assert.deepEqual(fixtures.map(r => r.name), ['Original', 'Another']);
});

test('keeps unreadable catalogs intact and surfaces failed writes', t => {
  const { create, storage } = session(t, 'invalid');
  const catalog = create();
  assert.deepEqual(catalog.list(), fixtures);
  assert.equal(catalog.save({ id: 3, name: 'Draft' }), false);
  assert.equal(storage.getItem(key), 'invalid');
  storage.setItem(key, '[]');
  storage.setItem = () => { throw new Error('Quota exceeded'); };
  assert.equal(catalog.saveAll([{ id: 3, name: 'One' }, { id: 4, name: 'Two' }]), false);
  assert.deepEqual(catalog.list(), fixtures);
});

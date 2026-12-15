import { expect, test } from 'bun:test';
import * as database from 'fake-indexeddb';
import { commitSet, getRecord, loadLibrary, saveRecord } from '../src/lib/data/storage';

Object.assign(globalThis, database);

const sample = { id: 'x', name: 'Test', cards: [{ questions: [{ text: 'Q', order: 1 }], answer: 'A' }] };

test('IndexedDB commits edits, clears the draft and keeps deleted sets out of the library', async () => {
  expect((await loadLibrary()).user).toEqual([]);
  await commitSet('x', sample);
  const [original] = (await loadLibrary()).user;
  expect(original.name).toBe('Test');
  await saveRecord('draft:x', { name: 'Editing' });
  await commitSet('x', { ...original, name: 'Updated' });
  expect(await getRecord('draft:x')).toBeUndefined();
  const updated = await loadLibrary();
  expect(updated.user[0].name).toBe('Updated');
  expect(updated.backups).toEqual([original]);
  await commitSet('x');
  const final = await loadLibrary();
  expect(final.user).toEqual([]);
  expect(final.backups[0].name).toBe('Updated');
});

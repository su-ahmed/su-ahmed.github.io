// Run with: npm test
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

// Stand-in for the iPhone's photo library, which doesn't exist on a computer.
const phone = (globalThis.phone = { photos: new Set(), batches: [], onDelete: () => {} });
globalThis.FakeAsset = class {
  constructor(id) {
    this.id = id;
  }
  async getMediaType() {
    if (phone.broken) throw new Error('Library is busy');
    if (!phone.photos.has(this.id)) throw new Error(`Asset not found: ${this.id}`);
    return 'image';
  }
  static async delete(assets) {
    const ids = assets.map((a) => a.id);
    phone.batches.push(ids);
    phone.onDelete(ids);
  }
};
const fake =
  'data:text/javascript,export const Asset = globalThis.FakeAsset; export const AssetField = {}, MediaType = {}, Query = null;';
registerHooks({
  resolve: (name, context, next) =>
    name === 'expo-media-library' ? { url: fake, shortCircuit: true } : next(name, context),
});
const { deletePhotos } = await import('./library.ts');

const remove = (ids) => ids.forEach((id) => phone.photos.delete(id));
function setup(photos, onDelete) {
  Object.assign(phone, { photos: new Set(photos), batches: [], onDelete, broken: false });
}

test('deletes everything in one batch', async () => {
  setup(['a', 'b', 'other'], remove);
  assert.deepEqual(await deletePhotos(['a', 'b']), { deleted: 2, remaining: [], error: undefined });
  assert.deepEqual(phone.batches, [['a', 'b']]);
  assert.deepEqual([...phone.photos], ['other']);
});

test('cancelling keeps the whole list', async () => {
  setup(['a', 'b'], () => {
    throw new Error('The operation couldn’t be completed. (PHPhotosErrorDomain error 3072.)');
  });
  const result = await deletePhotos(['a', 'b']);
  assert.deepEqual(result, { deleted: 0, remaining: ['a', 'b'], error: 'cancelled' });
});

test('any other failure is reported, not called a cancel', async () => {
  setup(['a'], () => {
    throw new Error('disk trouble');
  });
  const result = await deletePhotos(['a']);
  assert.deepEqual(result, { deleted: 0, remaining: ['a'], error: 'disk trouble' });
});

test('counts only photos that were really deleted', async () => {
  setup(['a', 'b'], () => remove(['a']));
  const result = await deletePhotos(['a', 'b', 'gone already']);
  assert.deepEqual(result, { deleted: 1, remaining: ['b'], error: undefined });
});

test('photos that are already gone cause no pop-up', async () => {
  setup([], remove);
  assert.deepEqual(await deletePhotos(['a']), { deleted: 0, remaining: [] });
  assert.deepEqual(phone.batches, []);
});

test('a photo that can’t be checked stays on the list', async () => {
  setup(['a'], () => {});
  phone.broken = true;
  assert.deepEqual((await deletePhotos(['a'])).remaining, ['a']);
});

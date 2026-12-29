// Run with: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { createFeed, PAGE } from './feed.ts';

const library = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, creationTime: i }));
const settle = () => new Promise((resolve) => setImmediate(resolve));

/** Swipes through the whole feed and returns the ids in the order they were shown. */
async function swipeAll(feed, reviewed, onSwipe = () => {}) {
  const shown = [];
  feed.subscribe(() => {});
  for (;;) {
    await settle();
    const [photo] = feed.getState().queue;
    if (!photo) return shown;
    shown.push(photo.id);
    reviewed.add(photo.id);
    feed.remove(photo.id);
    onSwipe(photo, shown.length);
  }
}

function setup(photos, random, reviewed = new Set()) {
  const lib = { photos, biggest: 0 };
  const fetchPage = async (offset, limit) => {
    lib.biggest = Math.max(lib.biggest, limit);
    return lib.photos.slice(offset, offset + limit);
  };
  return { lib, reviewed, feed: createFeed(fetchPage, random, (id) => reviewed.has(id)) };
}

for (const random of [false, true]) {
  const order = random ? 'random' : 'in order';

  test(`${order}: shows every photo once, in small pages`, async () => {
    const { lib, feed, reviewed } = setup(library(PAGE * 2 + 23), random);
    const shown = await swipeAll(feed, reviewed);
    assert.equal(shown.length, PAGE * 2 + 23);
    assert.equal(new Set(shown).size, shown.length);
    assert.equal(lib.biggest, PAGE);
    assert.equal(feed.getState().status, 'done');
    assert.equal(feed.getState().empty, false);
    const sorted = library(shown.length).map((p) => p.id);
    if (random) assert.notDeepEqual(shown, sorted);
    else assert.deepEqual(shown, sorted);
  });

  test(`${order}: skips photos reviewed earlier`, async () => {
    const reviewed = new Set(library(PAGE * 3).map((p) => p.id));
    const { feed } = setup(library(PAGE * 3 + 2), random, reviewed);
    assert.deepEqual((await swipeAll(feed, reviewed)).sort(), [`p${PAGE * 3}`, `p${PAGE * 3 + 1}`]);
  });

  test(`${order}: misses nothing when photos are deleted part-way`, async () => {
    const { lib, feed, reviewed } = setup(library(PAGE * 3), random);
    const shown = await swipeAll(feed, reviewed, (_, count) => {
      if (count !== 60) return;
      const gone = [...reviewed];
      lib.photos = lib.photos.filter((p) => !reviewed.has(p.id));
      feed.rescan(gone);
    });
    assert.equal(new Set(shown).size, PAGE * 3);
  });

  test(`${order}: tells an empty library from a finished one`, async () => {
    const { feed, reviewed } = setup([], random);
    await swipeAll(feed, reviewed);
    assert.deepEqual(feed.getState(), { queue: [], status: 'done', empty: true });
  });
}

test('undo puts the photo back on top', async () => {
  const { feed, reviewed } = setup(library(5), false);
  await swipeAll(feed, reviewed);
  feed.restore({ id: 'p3', creationTime: 3 });
  assert.equal(feed.getState().queue[0].id, 'p3');
});

test('a failed load can be retried', async () => {
  let broken = true;
  const feed = createFeed(async () => {
    if (broken) throw new Error('nope');
    return [];
  }, false, () => false);
  feed.subscribe(() => {});
  await settle();
  assert.equal(feed.getState().status, 'failed');
  broken = false;
  feed.rescan();
  await settle();
  assert.equal(feed.getState().status, 'done');
});

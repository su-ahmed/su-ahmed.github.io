import { Asset, AssetField, MediaType, Query } from 'expo-media-library';

import type { FetchPage } from './feed';

/** A month is the timestamp of its first moment, in the phone's time zone. */
export type Order = 'newest' | 'oldest' | 'random' | { month: number };

const photosBy = (ascending: boolean) =>
  new Query()
    .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
    .orderBy({ key: AssetField.CREATION_TIME, ascending });

const monthStart = (time: number, plus = 0) => {
  const date = new Date(time);
  return new Date(date.getFullYear(), date.getMonth() + plus, 1).getTime();
};

export const orderLabel = (order: Order) =>
  typeof order === 'object'
    ? new Date(order.month).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : { newest: 'Newest first', oldest: 'Oldest first', random: 'Random' }[order];

export const pageFetcher =
  (order: Order): FetchPage =>
  async (offset, limit) => {
    const query = photosBy(order === 'oldest');
    if (typeof order === 'object') {
      query
        .gte(AssetField.CREATION_TIME, order.month)
        .lt(AssetField.CREATION_TIME, monthStart(order.month, 1));
    }
    const page = await query.offset(offset).limit(limit).exeForMetadata();
    return page.map(({ id, creationTime }) => ({ id, creationTime }));
  };

/** Months that contain photos, newest first. Costs one tiny query per month. */
export async function listMonths() {
  const months: number[] = [];
  for (;;) {
    const query = photosBy(false).limit(1);
    const previous = months.at(-1);
    if (previous !== undefined) query.lt(AssetField.CREATION_TIME, previous);
    const [photo] = await query.exeForMetadata();
    if (photo?.creationTime == null) return months;
    months.push(monthStart(photo.creationTime));
  }
}

async function stillInLibrary(ids: string[]) {
  const found = await Promise.all(
    ids.map((id) =>
      new Asset(id).getMediaType().then(
        () => true,
        (error) => !String(error).includes('Asset not found'),
      ),
    ),
  );
  return ids.filter((_, i) => found[i]);
}

export type DeleteResult = { deleted: number; remaining: string[]; error?: string };

/** Deletes everything in one batch, so iOS asks once. Counts what really went. */
export async function deletePhotos(ids: string[]): Promise<DeleteResult> {
  const existing = await stillInLibrary(ids);
  if (!existing.length) return { deleted: 0, remaining: [] };
  let error: string | undefined;
  try {
    await Asset.delete(existing.map((id) => new Asset(id)));
  } catch (e) {
    // 3072 is PHPhotosError.userCancelled: "Don't Allow" was tapped.
    error = String(e).includes('3072') ? 'cancelled' : e instanceof Error ? e.message : String(e);
  }
  const remaining = await stillInLibrary(existing);
  return { deleted: existing.length - remaining.length, remaining, error };
}

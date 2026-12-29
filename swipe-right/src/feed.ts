export type Photo = { id: string; creationTime: number | null };
export type FetchPage = (offset: number, limit: number) => Promise<Photo[]>;
export type Feed = ReturnType<typeof createFeed>;
type FeedState = {
  queue: Photo[];
  status: 'loading' | 'done' | 'failed';
  /** True once we know there are no photos at all, reviewed or not. */
  empty: boolean;
};

// Entries are only an id and a date. Smaller pages make skipping reviewed photos slow.
export const PAGE = 200;
const LOW = 10;

/** Keeps a short queue of unreviewed photos topped up, one small page at a time. */
export function createFeed(
  fetchPage: FetchPage,
  random: boolean,
  isReviewed: (id: string) => boolean,
) {
  let state: FeedState = { queue: [], status: 'loading', empty: false };
  let listener = () => {};
  let busy = false;
  // Reset by rescan(); `scan` lets a fetch that was already running notice that.
  let scan = 0;
  let offset = 0;
  let randomPages: number[] | undefined;
  let sawPhotos = false;

  const set = (next: Partial<FeedState>) => {
    state = { ...state, ...next };
    listener();
  };
  const isNew = ({ id }: Photo) => !isReviewed(id) && !state.queue.some((p) => p.id === id);

  async function fill() {
    if (busy) return;
    busy = true;
    try {
      while (state.status === 'loading' && state.queue.length < LOW) {
        const thisScan = scan;
        let pages: number[] = [];
        if (random) {
          pages = randomPages ?? Array.from({ length: await countPages(fetchPage) }, (_, i) => i);
          if (thisScan !== scan) continue;
          randomPages = pages;
        }
        const pick = Math.floor(Math.random() * pages.length);
        const pageOffset = random ? (pages[pick] ?? 0) * PAGE : offset;
        const page = random && !pages.length ? [] : await fetchPage(pageOffset, PAGE);
        if (thisScan !== scan) continue;

        sawPhotos ||= page.length > 0;
        let fresh = page.filter(isNew);
        if (random) {
          // Take one photo per visit, so picks are spread over the whole library.
          if (fresh.length <= 1) pages.splice(pick, 1);
          const one = fresh[Math.floor(Math.random() * fresh.length)];
          fresh = one ? [one] : [];
        } else {
          offset += page.length;
        }
        const finished = random ? !pages.length : !page.length;
        if (fresh.length || finished) {
          set({
            queue: [...state.queue, ...fresh],
            status: finished ? 'done' : 'loading',
            empty: finished && !sawPhotos,
          });
        }
      }
    } catch {
      set({ status: 'failed' });
    } finally {
      busy = false;
    }
  }

  return {
    getState: () => state,
    subscribe(next: () => void) {
      listener = next;
      void fill();
      return () => {
        listener = () => {};
      };
    },
    /** Takes a photo off the queue once it has been decided. */
    remove(id: string) {
      set({ queue: state.queue.filter((p) => p.id !== id) });
      void fill();
    },
    /** Puts an undone photo back on top. */
    restore(photo: Photo) {
      set({ queue: [photo, ...state.queue.filter((p) => p.id !== photo.id)] });
    },
    /** The library changed, so page offsets have shifted: look again from the start. */
    rescan(deletedIds: string[] = []) {
      const deleted = new Set(deletedIds);
      scan++;
      offset = 0;
      randomPages = undefined;
      sawPhotos = false;
      set({ queue: state.queue.filter((p) => !deleted.has(p.id)), status: 'loading' });
      void fill();
    },
  };
}

/** The library has no count call, so find the last non-empty page by doubling, then bisecting. */
async function countPages(fetchPage: FetchPage) {
  const hasPage = async (page: number) => (await fetchPage(page * PAGE, 1)).length > 0;
  if (!(await hasPage(0))) return 0;
  let last = 0;
  let end = 1;
  while (await hasPage(end)) {
    last = end;
    end *= 2;
  }
  while (end - last > 1) {
    const middle = Math.floor((last + end) / 2);
    if (await hasPage(middle)) last = middle;
    else end = middle;
  }
  return end;
}

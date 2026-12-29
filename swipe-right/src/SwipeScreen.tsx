import { addListener } from 'expo-media-library';
import { type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ActionSheetIOS, ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, type CardHandle } from './Card';
import { forgetDecisions, loadDecisions, saveDecision } from './decisions';
import { createFeed, type Photo } from './feed';
import { type DeleteResult, type Order, orderLabel, pageFetcher } from './library';
import { MonthPicker } from './MonthPicker';
import { ReviewScreen } from './ReviewScreen';
import { Button, colors, Message } from './ui';

// The top card plus the next two, which load out of sight behind it.
const MOUNTED_CARDS = 3;

export function SwipeScreen() {
  const [saved] = useState(loadDecisions);
  const [reviewed] = useState(() => new Set(saved.map((d) => d.id)));
  const [pending, setPending] = useState(() => saved.filter((d) => d.toDelete).map((d) => d.id));
  const [history, setHistory] = useState<Photo[]>([]);
  const [order, setOrder] = useState<Order>('newest');
  const [sheet, setSheet] = useState<'review' | 'months'>();
  const { top, bottom } = useSafeAreaInsets();
  const topCard = useRef<CardHandle>(null);

  const feed = useMemo(
    () => createFeed(pageFetcher(order), order === 'random', (id) => reviewed.has(id)),
    [order, reviewed],
  );
  const { queue, status, empty } = useSyncExternalStore(feed.subscribe, feed.getState);

  useEffect(() => {
    const subscription = addListener((e) => {
      if (!e.hasIncrementalChanges || e.insertedAssets?.length || e.deletedAssets?.length) {
        feed.rescan(e.deletedAssets);
      }
    });
    return () => subscription.remove();
  }, [feed]);

  function decide(photo: Photo, toDelete: boolean) {
    reviewed.add(photo.id);
    saveDecision(photo.id, toDelete);
    if (toDelete) setPending((ids) => [...ids, photo.id]);
    setHistory((photos) => [...photos, photo]);
    feed.remove(photo.id);
  }

  function undo() {
    const photo = history.at(-1);
    // A card still flying off isn't in the history yet, so Undo would take back the wrong swipe.
    if (!photo || topCard.current?.isFlung()) return;
    reviewed.delete(photo.id);
    forgetDecisions([photo.id]);
    setPending((ids) => ids.filter((id) => id !== photo.id));
    setHistory(history.slice(0, -1));
    feed.restore(photo);
  }

  function rescue(id: string) {
    saveDecision(id, false);
    setPending((ids) => ids.filter((other) => other !== id));
  }

  function removeDeleted({ remaining }: DeleteResult) {
    const kept = new Set(remaining);
    const gone = new Set(pending.filter((id) => !kept.has(id)));
    if (!gone.size) return;
    forgetDecisions([...gone]);
    // Not `remaining`: more photos may have been swiped while iOS was deleting.
    setPending((ids) => ids.filter((id) => !gone.has(id)));
    setHistory((photos) => photos.filter((p) => !gone.has(p.id)));
  }

  function chooseOrder() {
    const orders = ['newest', 'oldest', 'random'] as const;
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: 'Which photos first?',
        options: [...orders.map(orderLabel), 'By month…', 'Cancel'],
        cancelButtonIndex: 4,
        userInterfaceStyle: 'dark',
      },
      (index) => {
        const picked = orders[index];
        if (picked) setOrder(picked);
        else if (index === 3) setSheet('months');
      },
    );
  }

  const inMonth = typeof order === 'object';
  return (
    <View style={styles.screen}>
      <View style={StyleSheet.absoluteFill}>
        {!queue.length &&
          (status === 'loading' ? (
            <ActivityIndicator color={colors.text} style={{ flex: 1 }} />
          ) : status === 'failed' ? (
            <Message title="Couldn’t read your photos" body="Something went wrong loading your library.">
              <Button title="Try again" onPress={() => feed.rescan()} />
            </Message>
          ) : empty ? (
            <Message
              title="No photos here"
              body={
                inMonth
                  ? 'There are no photos left in this month. Pick another one at the top.'
                  : 'Your photo library is empty. Videos aren’t shown in this app.'
              }
            />
          ) : (
            <Message
              title="All done"
              body={
                (inMonth
                  ? `You’ve reviewed every photo from ${orderLabel(order)}.`
                  : 'You’ve reviewed every photo in your library.') +
                (pending.length ? ' Open Review to delete the ones you don’t want.' : '')
              }
            />
          ))}
        {queue
          .slice(0, MOUNTED_CARDS)
          .map((photo, i) => (
            <Card
              key={photo.id}
              ref={i === 0 ? topCard : undefined}
              photo={photo}
              isTop={i === 0}
              onSwiped={decide}
            />
          ))
          .reverse()}
      </View>

      <View pointerEvents="box-none" style={[styles.row, { top }]}>
        <Button title={orderLabel(order)} symbol="arrow.up.arrow.down" onPress={chooseOrder} />
        <Button
          title={`Review (${pending.length})`}
          symbol="square.grid.2x2"
          onPress={() => setSheet('review')}
        />
      </View>

      <View pointerEvents="box-none" style={[styles.row, { bottom: Math.max(bottom, 16) }]}>
        <Button
          grow
          title="Delete"
          symbol="trash"
          color={colors.delete}
          disabled={!queue.length}
          onPress={() => topCard.current?.fling(true)}
        />
        <Button
          round
          title="Undo"
          symbol="arrow.uturn.backward"
          disabled={!history.length}
          onPress={undo}
        />
        <Button
          grow
          title="Keep"
          symbol="checkmark"
          color={colors.keep}
          disabled={!queue.length}
          onPress={() => topCard.current?.fling(false)}
        />
      </View>

      <Sheet title="To delete" visible={sheet === 'review'} onClose={() => setSheet(undefined)}>
        <ReviewScreen pending={pending} onRescue={rescue} onDeleted={removeDeleted} />
      </Sheet>
      <Sheet title="Pick a month" visible={sheet === 'months'} onClose={() => setSheet(undefined)}>
        <MonthPicker
          onPick={(month) => {
            setOrder({ month });
            setSheet(undefined);
          }}
        />
      </Sheet>
    </View>
  );
}

type SheetProps = { title: string; visible: boolean; onClose: () => void; children: ReactNode };

function Sheet({ title, visible, onClose, children }: SheetProps) {
  return (
    <Modal
      animationType="slide"
      presentationStyle="pageSheet"
      visible={visible}
      onRequestClose={onClose}>
      <View style={styles.sheet}>
        <View style={styles.sheetHeader}>
          <Button round title="Close" symbol="xmark" onPress={onClose} />
          <Text accessibilityRole="header" style={styles.sheetTitle}>
            {title}
          </Text>
        </View>
        {children}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  row: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  sheet: { flex: 1, backgroundColor: colors.sheet },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  // The right margin matches the close button, which keeps the title centred.
  sheetTitle: {
    flex: 1,
    marginRight: 50,
    color: colors.text,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
});

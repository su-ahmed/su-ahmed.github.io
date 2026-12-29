import { Image } from 'expo-image';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type DeleteResult, deletePhotos } from './library';
import { Button, colors, Message } from './ui';

const photos = (n: number) => (n === 1 ? '1 photo' : `${n} photos`);

type Props = {
  pending: string[];
  onRescue: (id: string) => void;
  onDeleted: (result: DeleteResult) => void;
};

export function ReviewScreen({ pending, onRescue, onDeleted }: Props) {
  const [deleting, setDeleting] = useState(false);
  const { bottom } = useSafeAreaInsets();

  async function deleteAll() {
    setDeleting(true);
    const result = await deletePhotos(pending);
    setDeleting(false);
    onDeleted(result);

    if (result.deleted) {
      Alert.alert(
        `${photos(result.deleted)} deleted`,
        'They stay in Recently Deleted for up to 30 days, so your storage is not freed yet.\n\n' +
          'To free it now, open the Photos app, find Recently Deleted, tap Select, then delete them all.' +
          (result.remaining.length
            ? `\n\n${photos(result.remaining.length)} could not be deleted and are still in your list.`
            : ''),
      );
    } else if (result.error === 'cancelled') {
      Alert.alert('Nothing was deleted', 'You cancelled. Your list is still here.');
    } else if (result.remaining.length) {
      Alert.alert(
        'Nothing was deleted',
        `Your list is still here.\n\n${result.error ?? 'iOS did not delete these photos.'}`,
      );
    } else {
      Alert.alert('Already gone', 'These photos were already deleted from your library.');
    }
  }

  if (!pending.length) {
    return <Message title="Nothing to delete" body="Photos you swipe left on will wait here." />;
  }
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.hint}>Tap a photo to keep it.</Text>
      <FlatList
        data={pending}
        numColumns={3}
        keyExtractor={(id) => id}
        columnWrapperStyle={{ gap: 2 }}
        contentContainerStyle={{ gap: 2, paddingBottom: bottom + 90 }}
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Photo ${index + 1} of ${pending.length}, marked for deletion`}
            accessibilityHint="Keeps this photo"
            disabled={deleting}
            onPress={() => onRescue(item)}
            style={styles.cell}>
            <Image cachePolicy="memory" recyclingKey={item} source={item} style={{ flex: 1 }} />
          </Pressable>
        )}
      />
      <View style={[styles.deleteAll, { bottom: Math.max(bottom, 16) }]}>
        <Button
          title={deleting ? 'Deleting…' : `Delete all (${pending.length})`}
          symbol="trash"
          tint={colors.delete}
          disabled={deleting}
          onPress={deleteAll}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.muted, fontSize: 15, textAlign: 'center', paddingBottom: 12 },
  // A third of the row, so a last row with one or two photos doesn't stretch.
  cell: { width: '33%', aspectRatio: 1, backgroundColor: colors.cell },
  deleteAll: { position: 'absolute', left: 24, right: 24 },
});

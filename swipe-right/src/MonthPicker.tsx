import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { listMonths, orderLabel } from './library';
import { colors, Message } from './ui';

export function MonthPicker({ onPick }: { onPick: (month: number) => void }) {
  const [months, setMonths] = useState<number[] | 'failed'>();
  const { bottom } = useSafeAreaInsets();

  useEffect(() => {
    listMonths().then(setMonths, () => setMonths('failed'));
  }, []);

  if (!months) return <ActivityIndicator style={{ flex: 1 }} />;
  if (months === 'failed') {
    return <Message title="Couldn’t load months" body="Close this and try again." />;
  }
  return (
    <FlatList
      data={months}
      keyExtractor={String}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottom + 16 }}
      ListEmptyComponent={<Message title="No photos found" body="There are no months to show." />}
      renderItem={({ item, index }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => onPick(item)}
          style={({ pressed }) => [
            styles.row,
            index === 0 && styles.first,
            index === months.length - 1 && styles.last,
            pressed && { opacity: 0.6 },
          ]}>
          <Text style={styles.text}>{orderLabel({ month: item })}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: 20,
    backgroundColor: colors.cell,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.separator,
  },
  first: { borderTopLeftRadius: 26, borderTopRightRadius: 26 },
  last: { borderBottomLeftRadius: 26, borderBottomRightRadius: 26, borderBottomWidth: 0 },
  text: { color: colors.text, fontSize: 17 },
});

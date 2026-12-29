import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';

import { listMonths, orderLabel } from './library';
import { Button, Message } from './ui';

export function MonthPicker({ onPick }: { onPick: (month: number) => void }) {
  const [months, setMonths] = useState<number[] | 'failed'>();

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
      contentContainerStyle={{ padding: 16, gap: 10 }}
      ListEmptyComponent={<Message title="No photos found" body="There are no months to show." />}
      renderItem={({ item }) => (
        <View>
          <Button title={orderLabel({ month: item })} onPress={() => onPick(item)} />
        </View>
      )}
    />
  );
}

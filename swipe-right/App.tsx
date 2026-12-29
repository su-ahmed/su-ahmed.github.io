import { usePermissions } from 'expo-media-library';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect } from 'react';
import { AppState, Linking, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { SwipeScreen } from './src/SwipeScreen';
import { Button, colors, Message } from './src/ui';

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <PhotoAccess>
          <SwipeScreen />
        </PhotoAccess>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const SETTINGS_STEPS =
  '1. Tap Open Settings below.\n' +
  '2. Tap Photos.\n' +
  '3. Choose Full Access.\n' +
  '4. Come back to this app.\n\n' +
  'The settings page is called Expo Go, because this app runs inside Expo Go.';

function PhotoAccess({ children }: { children: ReactNode }) {
  const [permission, request, refresh] = usePermissions({ granularPermissions: ['photo'] });

  // Notice a change made in Settings.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  if (!permission) return null;
  if (permission.granted && permission.accessPrivileges !== 'limited') return children;

  const settingsButton = (
    <Button title="Open Settings" onPress={() => void Linking.openSettings()} />
  );
  return (
    <SafeAreaView style={styles.root}>
      {permission.granted ? (
        <Message
          title="Only some photos are shared"
          body={`Swipe Right needs your whole library to clean it up.\n\n${SETTINGS_STEPS}`}>
          {settingsButton}
        </Message>
      ) : permission.canAskAgain ? (
        <Message
          title="Swipe Right"
          body={
            'Swipe right to keep a photo, left to mark it for deletion. Nothing is deleted until you review the list and confirm.\n\n' +
            'Your photos never leave your phone.\n\n' +
            'When iOS asks, choose Allow Full Access.'
          }>
          <Button
            title="Allow photo access"
            color={colors.keep}
            tint={colors.keepTint}
            onPress={() => void request()}
          />
        </Message>
      ) : (
        <Message
          title="Photo access is off"
          body={`Swipe Right can’t show your photos without it.\n\n${SETTINGS_STEPS}`}>
          {settingsButton}
        </Message>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
});

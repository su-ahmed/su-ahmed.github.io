import { Image } from 'expo-image';
import { type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import type { Photo } from './feed';
import { Button, colors } from './ui';

export type CardHandle = { fling: (toDelete: boolean) => void; isFlung: () => boolean };

type Props = {
  photo: Photo;
  isTop: boolean;
  onSwiped: (photo: Photo, toDelete: boolean) => void;
  ref?: Ref<CardHandle>;
};

export function Card({ photo, isTop, onSwiped, ref }: Props) {
  const { width } = useWindowDimensions();
  const labelTop = { top: useSafeAreaInsets().top + 80 };
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const flung = useRef(false);

  function fling(toDelete: boolean) {
    if (flung.current) return;
    flung.current = true;
    // Also runs if the animation is interrupted, so a swipe is never lost.
    x.value = withTiming((toDelete ? -1.5 : 1.5) * width, { duration: 220 }, () => {
      scheduleOnRN(onSwiped, photo, toDelete);
    });
  }
  useImperativeHandle(ref, () => ({ fling, isFlung: () => flung.current }));

  const pan = usePanGesture({
    enabled: isTop,
    onUpdate: (e) => {
      x.value = e.translationX;
      y.value = e.translationY;
    },
    onDeactivate: (e) => {
      const far = Math.abs(e.translationX) > width * 0.3;
      const flicked = Math.abs(e.velocityX) > 800 && e.velocityX * e.translationX > 0;
      if (!e.canceled && (far || flicked)) {
        scheduleOnRN(fling, e.translationX < 0);
      } else {
        x.value = withSpring(0);
        y.value = withSpring(0);
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { rotate: `${interpolate(x.value, [-width, width], [-12, 12])}deg` },
    ],
  }));
  const keepStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [20, width * 0.3], [0, 1], 'clamp'),
  }));
  const deleteStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [-width * 0.3, -20], [1, 0], 'clamp'),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessibilityElementsHidden={!isTop}
        pointerEvents={isTop ? 'auto' : 'none'}
        style={[styles.card, cardStyle]}>
        <CardPhoto photo={photo} />
        <Animated.View pointerEvents="none" style={[styles.label, styles.keep, labelTop, keepStyle]}>
          <Text style={styles.labelText}>KEEP</Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.label, styles.delete, labelTop, deleteStyle]}>
          <Text style={styles.labelText}>DELETE</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

function CardPhoto({ photo }: { photo: Photo }) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [progress, setProgress] = useState<number>();

  // An iCloud photo that can't download may report no error at all, so also give up on silence.
  useEffect(() => {
    if (loaded || stuck) return;
    const timer = setTimeout(() => setStuck(true), 12_000);
    return () => clearTimeout(timer);
  }, [loaded, stuck, progress]);

  const date = photo.creationTime && new Date(photo.creationTime).toLocaleDateString();

  return (
    <>
      {/* A tiny copy, blown up and blurred, gives the glass buttons something to bend. */}
      <View style={styles.backdrop}>
        <Image blurRadius={6} cachePolicy="none" source={photo.id} style={{ flex: 1 }} />
      </View>
      <View style={styles.dim} />
      <Image
        key={attempt}
        accessible
        accessibilityLabel={date ? `Photo from ${date}` : 'Photo'}
        // The default would leave a copy of every photo in this app's storage.
        cachePolicy="none"
        contentFit="contain"
        source={photo.id}
        style={StyleSheet.absoluteFill}
        onError={() => setStuck(true)}
        onLoad={() => setLoaded(true)}
        // Only photos being fetched from iCloud report progress.
        onProgress={(e) => {
          const { progress: fraction } = e as { progress?: number };
          setStuck(false);
          setProgress(Math.round((fraction ?? 0) * 100));
        }}
      />
      {!loaded && (
        <View style={styles.status}>
          {stuck ? (
            <>
              <Text style={styles.statusText}>
                This photo won’t load. It’s probably stored in iCloud, so check your internet
                connection. You can also swipe past it.
              </Text>
              <Button
                title="Try again"
                onPress={() => {
                  setStuck(false);
                  setProgress(undefined);
                  setAttempt(attempt + 1);
                }}
              />
            </>
          ) : (
            <>
              <ActivityIndicator color={colors.text} />
              {progress !== undefined && (
                <Text style={styles.statusText}>Downloading from iCloud… {progress}%</Text>
              )}
            </>
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.sheet,
    borderRadius: 48,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  backdrop: {
    position: 'absolute',
    top: '45%',
    left: '45%',
    width: '10%',
    height: '10%',
    transform: [{ scale: 12 }],
  },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.35)' },
  status: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 32,
  },
  statusText: { color: colors.text, fontSize: 17, lineHeight: 24, textAlign: 'center' },
  label: {
    position: 'absolute',
    borderRadius: 30,
    paddingHorizontal: 22,
    paddingVertical: 10,
  },
  labelText: { color: colors.text, fontSize: 28, fontWeight: '800' },
  keep: { left: 24, backgroundColor: '#1F8A3B' },
  delete: { right: 24, backgroundColor: '#D70015' },
});

import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

// Apple's system colours in dark mode.
export const colors = {
  background: '#000000',
  sheet: '#1C1C1E',
  cell: '#2C2C2E',
  separator: 'rgba(84, 84, 88, 0.65)',
  text: '#FFFFFF',
  muted: 'rgba(235, 235, 245, 0.6)',
  blue: '#0A84FF',
  keep: '#30D158',
  delete: '#FF453A',
};

// Liquid Glass needs iOS 26. Older iPhones get solid buttons.
const hasGlass = isGlassEffectAPIAvailable();

type ButtonProps = {
  title: string;
  onPress: () => void;
  /** An SF Symbol name, from Apple's own icon set. */
  symbol?: string;
  /** Shows only the symbol; VoiceOver still reads the title. */
  round?: boolean;
  color?: string;
  tint?: string;
  disabled?: boolean;
  grow?: boolean;
};

export function Button({
  title,
  onPress,
  symbol,
  round,
  color = colors.text,
  tint,
  disabled,
  grow,
}: ButtonProps) {
  return (
    <GlassView
      isInteractive
      colorScheme="dark"
      tintColor={tint}
      style={[
        styles.button,
        round && { width: 50 },
        grow && { flex: 1 },
        !hasGlass && { backgroundColor: tint ?? colors.cell },
      ]}>
      <Pressable
        accessibilityLabel={title}
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.press,
          !round && { paddingHorizontal: 18 },
          { opacity: disabled ? 0.35 : pressed && !hasGlass ? 0.6 : 1 },
        ]}>
        {symbol && <Image source={`sf:${symbol}`} tintColor={color} style={styles.symbol} />}
        {!round && (
          <Text style={[styles.buttonText, { color }]} maxFontSizeMultiplier={1.4} numberOfLines={1}>
            {title}
          </Text>
        )}
      </Pressable>
    </GlassView>
  );
}

export function Message({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <View style={styles.message}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.body}>{body}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { height: 50, borderRadius: 25, flexShrink: 1 },
  press: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  symbol: { width: 21, height: 21 },
  buttonText: { flexShrink: 1, fontSize: 17, fontWeight: '600' },
  message: { flex: 1, justifyContent: 'center', padding: 28, gap: 16 },
  title: { color: colors.text, fontSize: 34, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 17, lineHeight: 24 },
});

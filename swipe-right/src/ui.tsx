import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export const colors = {
  background: '#0B0B0D',
  card: '#17171A',
  button: '#26262B',
  text: '#F5F5F7',
  muted: '#A1A1A8',
  keep: '#30D158',
  keepTint: '#12351D',
  delete: '#FF6961',
  deleteTint: '#421A19',
};

type ButtonProps = {
  title: string;
  onPress: () => void;
  color?: string;
  tint?: string;
  disabled?: boolean;
  grow?: boolean;
};

export function Button({
  title,
  onPress,
  color = colors.text,
  tint = colors.button,
  disabled,
  grow,
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: tint, opacity: disabled ? 0.35 : pressed ? 0.6 : 1 },
        grow && { flex: 1 },
      ]}>
      <Text style={[styles.buttonText, { color }]} maxFontSizeMultiplier={1.4} numberOfLines={1}>
        {title}
      </Text>
    </Pressable>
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
  button: {
    minHeight: 50,
    paddingHorizontal: 20,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 17, fontWeight: '600' },
  message: { flex: 1, justifyContent: 'center', padding: 28, gap: 16 },
  title: { color: colors.text, fontSize: 28, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 17, lineHeight: 25 },
});

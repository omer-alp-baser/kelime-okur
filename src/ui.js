import { Pressable, Text, View } from 'react-native';

export function Button({ t, label, onPress, ghost, disabled, small }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button"
      style={{ paddingVertical: small ? 8 : 12, paddingHorizontal: small ? 12 : 16, borderRadius: 10, borderWidth: 1, borderColor: ghost ? t.line : t.accent, backgroundColor: ghost ? 'transparent' : t.accent, opacity: disabled ? 0.35 : 1, alignItems: 'center' }}>
      <Text style={{ color: ghost ? t.text : t.onAccent, fontWeight: '600', fontSize: small ? 14 : 16 }}>{label}</Text>
    </Pressable>
  );
}

export const Card = ({ t, children, style }) => (
  <View style={[{ backgroundColor: t.card, borderRadius: 14, borderWidth: 1, borderColor: t.line, padding: 14 }, style]}>{children}</View>
);

import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import NightFilter from './NightFilter';

export function Button({ t, label, onPress, ghost, disabled, small, flex, tab }) {
  return (
    <Pressable onPress={onPress} disabled={!!disabled} accessibilityRole="button"
      style={{ flex, flexGrow: tab ? 1 : undefined, paddingVertical: small || tab ? 8 : 12, paddingHorizontal: tab ? 6 : small ? (flex ? 4 : 12) : 16, borderRadius: 10, borderWidth: 1, borderColor: ghost ? t.line : t.accent, backgroundColor: ghost ? 'transparent' : t.accent, opacity: disabled ? 0.35 : 1, alignItems: 'center' }}>
      <Text numberOfLines={flex ? 1 : undefined} style={{ color: ghost ? t.text : t.onAccent, fontWeight: '600', fontSize: tab ? 13 : small ? 14 : 16 }}>{label}</Text>
    </Pressable>
  );
}

export const Card = ({ t, children, style }) => (
  <View style={[{ backgroundColor: t.card, borderRadius: 14, borderWidth: 1, borderColor: t.line, padding: 14 }, style]}>{children}</View>
);

// Alttan açılan panel
export function Sheet({ t, prefs, title, onClose, children }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' }} onPress={onClose} accessibilityLabel="Kapat" />
      <View style={{ maxHeight: '75%', backgroundColor: t.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: insets.bottom + 8 }}>
        {!!title && <Text style={{ color: t.text, fontSize: 20, fontWeight: '700', padding: 18, paddingBottom: 6 }}>{title}</Text>}
        <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 8, gap: 12 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </Modal>
  );
}

export const Choice = ({ t, label, value, options, onChange }) => (
  <View style={{ gap: 6 }}>
    <Text style={{ color: t.sub }}>{label}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {options.map(([v, name]) => <Button key={String(v)} t={t} small flex={options.length > 3 ? undefined : 1} ghost={v !== value} label={name} onPress={() => onChange(v)} />)}
    </View>
  </View>
);

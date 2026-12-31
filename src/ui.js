// Ortak arayüz parçaları: ikonlar, düğmeler, kartlar, paneller, yükleniyor efekti
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import NightFilter from './NightFilter';

export const SERIF = 'serif';
export const Icon = ({ name, size = 20, color }) => <Feather name={name} size={size} color={color} />;

export function Button({ t, label, icon, onPress, ghost, disabled, small, flex, loading, selected }) {
  const color = ghost ? t.text : t.onAccent;
  return (
    <Pressable onPress={onPress} disabled={!!disabled || !!loading} accessibilityRole="button" accessibilityState={{ disabled: !!disabled || !!loading, selected }}
      style={({ pressed }) => ({ flex, flexDirection: 'row', gap: 7, justifyContent: 'center', alignItems: 'center', minHeight: small ? 38 : 48, paddingHorizontal: small ? (flex ? 8 : 14) : 18, borderRadius: 24, borderWidth: 1, borderColor: ghost ? t.line : t.accent, backgroundColor: ghost ? (pressed ? t.soft : 'transparent') : t.accent, opacity: disabled ? 0.35 : pressed && !ghost ? 0.85 : 1 })}>
      {loading ? <ActivityIndicator size="small" color={color} /> : !!icon && <Icon name={icon} size={small ? 16 : 18} color={color} />}
      {!!label && <Text numberOfLines={flex ? 1 : undefined} style={{ color, fontWeight: '600', fontSize: small ? 14 : 16 }}>{label}</Text>}
    </Pressable>
  );
}

// Yuvarlak ikon düğmesi. name: ekran okuyucunun söyleyeceği ad
export function IconButton({ t, icon, text, name, onPress, active, disabled, size = 42 }) {
  return (
    <Pressable onPress={onPress} disabled={!!disabled} accessibilityRole="button" accessibilityLabel={name} hitSlop={4}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: active ? t.accent : t.line, backgroundColor: active ? t.accent : pressed ? t.soft : 'transparent', opacity: disabled ? 0.3 : 1, alignItems: 'center', justifyContent: 'center' })}>
      {text ? <Text style={{ color: active ? t.onAccent : t.text, fontSize: 16, fontWeight: '600' }}>{text}</Text>
        : <Icon name={icon} size={size * 0.46} color={active ? t.onAccent : t.text} />}
    </Pressable>
  );
}

export const Card = ({ t, children, style }) => (
  <View style={[{ backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, padding: 14 }, style]}>{children}</View>
);

export const Title = ({ t, children, style }) => (
  <Text style={[{ color: t.text, fontFamily: SERIF, fontSize: 19, fontWeight: '700' }, style]}>{children}</Text>
);

export const Empty = ({ t, icon, title, children }) => (
  <View style={{ alignItems: 'center', gap: 10, paddingVertical: 36, paddingHorizontal: 20 }}>
    <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={30} color={t.accent} />
    </View>
    {!!title && <Title t={t} style={{ textAlign: 'center' }}>{title}</Title>}
    <Text style={{ color: t.sub, fontSize: 15, textAlign: 'center', lineHeight: 22 }}>{children}</Text>
  </View>
);

export const Loading = ({ t, label }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 10 }}>
    <ActivityIndicator color={t.accent} />
    <Text style={{ color: t.sub }}>{label}</Text>
  </View>
);

// Uzun işlemlerde ekranı kaplayan pencere. Animasyon yerel çalışır; JavaScript meşgulken de döner.
export function Busy({ t, label, hint }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <Modal transparent animationType="fade" onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <View style={{ backgroundColor: t.card, borderRadius: 22, padding: 26, gap: 16, alignItems: 'center', minWidth: 220 }}>
          <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.1] }) }], opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] }) }}>
            <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="book-open" size={32} color={t.accent} />
            </View>
          </Animated.View>
          <ActivityIndicator size="large" color={t.accent} />
          <Text style={{ color: t.text, fontSize: 16, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
          {!!hint && <Text style={{ color: t.sub, textAlign: 'center' }}>{hint}</Text>}
        </View>
      </View>
    </Modal>
  );
}

// Alttan açılan panel
export function Sheet({ t, prefs, title, onClose, children }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' }} onPress={onClose} accessibilityLabel="Kapat" />
      <View style={{ maxHeight: '75%', backgroundColor: t.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: insets.bottom + 8 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: t.line, marginTop: 10 }} />
        {!!title && <Title t={t} style={{ fontSize: 21, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 6 }}>{title}</Title>}
        <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 8, gap: 12 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </Modal>
  );
}

export const Label = ({ t, icon, children }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    {!!icon && <Icon name={icon} size={16} color={t.sub} />}
    <Text style={{ color: t.sub, fontSize: 14, fontWeight: '600' }}>{children}</Text>
  </View>
);

export const Choice = ({ t, label, icon, value, options, onChange }) => (
  <View style={{ gap: 8 }}>
    {!!label && <Label t={t} icon={icon}>{label}</Label>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map(([v, name]) => <Button key={String(v)} t={t} small flex={options.length > 3 ? undefined : 1} ghost={v !== value} selected={v === value} label={name} onPress={() => onChange(v)} />)}
    </View>
  </View>
);

export const SearchBox = ({ t, value, onChange, placeholder }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 12, backgroundColor: t.card }}>
    <Icon name="search" size={16} color={t.sub} />
    <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={t.sub} accessibilityLabel={placeholder}
      autoCorrect={false} style={{ flex: 1, paddingVertical: 8, color: t.text }} />
    {!!value && <IconButton t={t} size={28} icon="x" name="Aramayı temizle" onPress={() => onChange('')} />}
  </View>
);

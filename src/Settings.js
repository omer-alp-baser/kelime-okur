import { useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import NightFilter, { FILTERS } from './NightFilter';
import { FONTS, THEMES, defaultPrefs } from './theme';
import { Button, Card, Choice, IconButton, Label, Title } from './ui';

const APPEARANCE = ['theme', 'font', 'size', 'line', 'margin', 'align', 'mode', 'dim', 'filter'];
const MAX_DIM = 0.6;

// Parlaklık çubuğu: soldan sağa %40 - %100
function Slider({ t, value, onChange }) {
  const [width, setWidth] = useState(1);
  const ratio = 1 - value / MAX_DIM;
  const move = (e) => {
    const x = Math.min(1, Math.max(0, e.nativeEvent.locationX / width));
    onChange(Math.round((1 - x) * MAX_DIM * 100) / 100);
  };
  return (
    <View accessibilityLabel="Parlaklık çubuğu" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      onResponderGrant={move} onResponderMove={move} style={{ height: 36, justifyContent: 'center' }}>
      <View style={{ pointerEvents: 'none' }}>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: t.line }} />
        <View style={{ position: 'absolute', height: 4, borderRadius: 2, backgroundColor: t.accent, width: `${ratio * 100}%` }} />
        <View style={{ position: 'absolute', top: -9, left: Math.max(0, ratio * (width - 22)), width: 22, height: 22, borderRadius: 11, backgroundColor: t.accent }} />
      </View>
    </View>
  );
}

export default function Settings({ t, prefs, onChange, onClose, children }) {
  const insets = useSafeAreaInsets();
  const set = (key) => (value) => onChange({ [key]: value });
  const row = (label, icon, key, options) => <Choice t={t} label={label} icon={icon} value={prefs[key]} options={options} onChange={set(key)} />;
  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: 1, borderColor: t.line }}>
          <IconButton t={t} icon="arrow-left" name="Geri" onPress={onClose} />
          <Title t={t} style={{ flex: 1 }}>Görünüm ve Ayarlar</Title>
          <Button t={t} small ghost icon="rotate-ccw" label="Sıfırla" onPress={() => onChange(Object.fromEntries(APPEARANCE.map((k) => [k, defaultPrefs[k]])))} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: insets.bottom + 24 }}>
          {row('Tema', 'droplet', 'theme', Object.keys(THEMES).map((v) => [v, { light: 'Aydınlık', sepia: 'Sepya', dark: 'Karanlık' }[v]]))}
          <View style={{ gap: 8 }}>
            <Label t={t} icon="sun">Parlaklık</Label>
            <Slider t={t} value={prefs.dim} onChange={set('dim')} />
            <Choice t={t} value={prefs.dim} options={[[0, '%100'], [0.2, '%80'], [0.4, '%60'], [0.6, '%40']]} onChange={set('dim')} />
          </View>
          {row('Göz filtresi', 'eye', 'filter', FILTERS.map(([name], i) => [i, name]))}
          {row('Yazı tipi', 'type', 'font', [['sans', 'Düz'], ['serif', 'Kitap'], ['mono', 'Daktilo']])}
          {row('Yazı boyutu', 'maximize-2', 'size', [[16, '16'], [19, '19'], [22, '22'], [25, '25'], [28, '28']])}
          {row('Satır aralığı', 'menu', 'line', [[1.4, 'Sık'], [1.65, 'Normal'], [1.95, 'Geniş']])}
          {row('Kenar boşluğu', 'columns', 'margin', [[12, 'Dar'], [20, 'Normal'], [32, 'Geniş']])}
          {row('Hizalama', 'align-left', 'align', [['left', 'Sola'], ['justify', 'İki yana']])}
          {row('Okuma biçimi', 'book-open', 'mode', [['page', 'Yana çevir'], ['scroll', 'Dikey kaydır']])}
          <Card t={t} style={{ paddingHorizontal: prefs.margin, gap: 8 }}>
            <Label t={t}>Önizleme</Label>
            <Title t={t} style={{ fontSize: 17 }}>The Lighthouse Letter</Title>
            <Text style={{ color: t.text, fontSize: prefs.size, lineHeight: prefs.size * prefs.line, fontFamily: FONTS[prefs.font], textAlign: prefs.align }}>
              Clara had never been fond of the sea, yet she found herself standing on the narrow path that led to the old lighthouse.
            </Text>
          </Card>
          {children}
        </ScrollView>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </Modal>
  );
}

// Altı çizilen cümleyi görsel karta çevirir: biçim, renk, manzara seçilir; PNG olarak kaydedilir
import { useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { useFonts } from 'expo-font';
import { Caveat_400Regular } from '@expo-google-fonts/caveat/400Regular';
import { Yomogi_400Regular } from '@expo-google-fonts/yomogi/400Regular';
import { shareImage } from '../export';
import { isJapanese } from '../ja/segment';
import NightFilter from '../NightFilter';
import { Button, Choice, IconButton, Label, SERIF, Title } from '../ui';
import Art from './Art';
import { COLORS, SCENES, STYLES, sceneFor } from './styles';
import { saveImage } from './save';

export default function CardStudio({ t, prefs, quote, onClose }) {
  const insets = useSafeAreaInsets();
  // Eski notlarda dil kayıtlı değil
  const lang = isJapanese([quote.sentence]) ? 'ja' : quote.lang || 'en';
  const [style, setStyle] = useState('classic');
  const [picked, setPicked] = useState({});
  const [scene, setScene] = useState(sceneFor(lang));
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [busy, setBusy] = useState(false);
  const card = useRef(null);
  const [fonts] = useFonts({ Caveat_400Regular, Yomogi_400Regular });

  const colors = COLORS[style];
  const [, color, ink] = colors[picked[style] || 0];
  const time = style === 'scene' ? color : 'dusk';
  const hand = style === 'book' || style === 'postit';
  const font = hand && fonts ? (lang === 'ja' ? 'Yomogi_400Regular' : 'Caveat_400Regular') : SERIF;
  const long = quote.sentence.length + (quote.note?.length || 0);
  const unit = size.width / 360 || 1;
  const fontSize = (long < 80 ? 25 : long < 160 ? 21 : long < 280 ? 18 : 15) * unit * (font === 'Caveat_400Regular' ? 1.3 : 1);
  const scale = size.width ? (size.height * 360) / size.width : 450;
  const text = { color: ink, fontFamily: font };
  const pad = {
    classic: { padding: 34 }, glass: { paddingHorizontal: 46, paddingVertical: 64 }, postit: { paddingHorizontal: 54, paddingVertical: 80 },
    book: { paddingLeft: 50, paddingRight: 34, paddingTop: 66, paddingBottom: 100 }, scene: { paddingHorizontal: 50 },
  }[style];

  const capture = () => captureRef(card, { format: 'png', quality: 1, width: 1080, height: Math.round((1080 * size.height) / size.width) });
  const attempt = async (job, failed) => {
    setBusy(true);
    try { await job(); } catch { Alert.alert(failed); }
    setBusy(false);
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: 1, borderColor: t.line }}>
          <IconButton t={t} icon="arrow-left" name="Geri" onPress={onClose} />
          <Title t={t}>Alıntı kartı</Title>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
          <View ref={card} collapsable={false} onLayout={(e) => setSize(e.nativeEvent.layout)}
            style={{ width: '100%', maxWidth: 420, alignSelf: 'center', overflow: 'hidden', minHeight: size.width * 1.25, justifyContent: style === 'scene' ? 'flex-start' : 'center' }}>
            {size.height > 0 && <Art style={style} color={color} scene={scene} time={time} height={scale} />}
            <View style={[{ gap: 12 * unit }, pad, style === 'scene' && { marginTop: size.height * 0.2, minHeight: size.height * 0.5, justifyContent: 'center', paddingVertical: 14 }, style === 'postit' && { transform: [{ rotate: '-2deg' }] }]}>
              <Text style={[text, { fontSize, lineHeight: fontSize * 1.4 }]}>“{quote.sentence}”</Text>
              <Text style={[text, { fontSize: 14 * unit, opacity: 0.75 }]}>— {quote.bookTitle}</Text>
              {!!quote.note && <Text style={[text, { fontSize: 14 * unit, fontStyle: 'italic' }]}>{quote.note}</Text>}
              <Text style={{ color: ink, opacity: 0.9, fontSize: 13 * unit, fontWeight: '700', textAlign: 'right' }}>Kelime Okur</Text>
            </View>
          </View>

          <Choice t={t} label="Biçim" icon="layout" value={style} options={STYLES} onChange={setStyle} />
          <Label t={t} icon="droplet">Renk</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {colors.map(([name, c], i) => (
              <Pressable key={name} accessibilityLabel={name} onPress={() => setPicked((p) => ({ ...p, [style]: i }))}
                style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c === 'day' ? '#BFE3F5' : c === 'dusk' ? '#F7B7A3' : c === 'night' ? '#111A3A' : c,
                  borderWidth: (picked[style] || 0) === i ? 3 : 1, borderColor: (picked[style] || 0) === i ? t.accent : t.line }} />
            ))}
          </View>
          {(style === 'scene' || style === 'glass') && <Choice t={t} label="Manzara" icon="image" value={scene} options={SCENES} onChange={setScene} />}
          <Button t={t} icon="download" label="PNG olarak kaydet" loading={busy} onPress={() => attempt(async () => {
            Alert.alert((await saveImage(await capture())) ? 'Galeriye kaydedildi' : 'Galeri izni verilmedi');
          }, 'Kaydedilemedi')} />
          <Button t={t} ghost icon="share-2" label="Paylaş" onPress={() => attempt(async () => shareImage(await capture()), 'Paylaşılamadı')} />
        </ScrollView>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </Modal>
  );
}

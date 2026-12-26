// Altı çizilen cümleyi görsel karta çevirir: biçim, renk, manzara seçilir; PNG olarak kaydedilir
import { useEffect, useRef, useState } from 'react';
import { Alert, Modal, PixelRatio, Pressable, ScrollView, Text, View } from 'react-native';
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
import SavedNotice from './SavedNotice';

const RATIOS = { '4:5': 1.25, '1:1': 1, '9:16': 16 / 9 };

export default function CardStudio({ t, prefs, quote, onClose }) {
  const insets = useSafeAreaInsets();
  // Eski notlarda dil kayıtlı değil
  const lang = isJapanese([quote.sentence]) ? 'ja' : quote.lang || 'en';
  const [style, setStyle] = useState('classic');
  const [picked, setPicked] = useState({});
  const [scene, setScene] = useState(sceneFor(lang));
  const [shape, setShape] = useState('4:5');
  const [room, setRoom] = useState(0);
  const [shrink, setShrink] = useState(1);
  const [done, setDone] = useState(null); // kaydedilen görsel
  const [skip, setSkip] = useState(0); // defterde yazı ortalansın diye atlanan satır
  const ratio = RATIOS[shape];
  const width = Math.min(room, shape === '9:16' ? 300 : 420);
  const size = { width, height: Math.round(width * ratio) };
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
  useEffect(() => { setShrink(1); }, [style, shape, width, fonts]);
  const fontSize = (long < 80 ? 25 : long < 160 ? 21 : long < 280 ? 18 : 15) * unit * (font === 'Caveat_400Regular' ? 1.3 : 1) * (shape === '9:16' ? 1.15 : 1) * shrink;
  const scale = 360 * ratio;
  const text = { color: ink, fontFamily: font };
  // Kare kartta üst-alt boşluk daralır ki yazı sığsın
  const v = (n) => n * unit * (shape === '1:1' ? 0.7 : 1);
  const h = (n) => n * unit;
  const pad = {
    classic: { paddingHorizontal: h(34), paddingVertical: v(34) }, glass: { paddingHorizontal: h(46), paddingVertical: v(64) },
    postit: { paddingHorizontal: h(54), paddingVertical: v(76) }, book: { paddingLeft: h(50), paddingRight: h(34), paddingTop: v(66), paddingBottom: v(92) },
    scene: { paddingHorizontal: h(50), paddingVertical: h(10) },
  }[style];
  // Yazı alana sığmıyorsa biraz küçültülür
  const space = style === 'scene' ? size.height * 0.5 : size.height;
  const fit = (e) => { if (e.nativeEvent.layout.height > space + 1 && shrink > 0.4) setShrink(shrink * 0.9); };
  // Defterde bütün yazılar aynı satır aralığını kullanır ve çizgiler yazının tabanına göre çizilir
  const ruled = style === 'book';
  const line = PixelRatio.roundToNearestPixel(fontSize * 1.45);
  const top = PixelRatio.roundToNearestPixel(h(70)); // ayracın altından başlar
  // Satır kutusunda taban çizgisinin yeri: orta + (yükseliş - iniş) / 2 × punto
  const baseline = line / 2 + fontSize * (font === 'Yomogi_400Regular' ? 0.44 : 0.33);
  const rules = ruled ? { first: (top + baseline) / unit + 2, step: line / unit } : undefined;
  const fitBook = (e) => {
    const { height } = e.nativeEvent.layout;
    if (top + height > size.height + 1 && shrink > 0.4) setShrink(shrink * 0.9);
    else setSkip(Math.max(0, Math.floor((size.height - top - height) / 2 / line)));
  };
  // Telefonun yazı boyutu ayarı kartı bozmasın
  const fixed = { allowFontScaling: false };
  const capture = () => captureRef(card, { format: 'png', quality: 1, width: 1080, height: Math.round(1080 * ratio) });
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
          <View onLayout={(e) => setRoom(e.nativeEvent.layout.width)} style={{ alignItems: 'center' }}>
            <View ref={card} collapsable={false} style={{ width: size.width, height: size.height, overflow: 'hidden', justifyContent: style === 'scene' || ruled ? 'flex-start' : 'center' }}>
              {size.width > 0 && <Art style={style} color={color} scene={scene} time={time} height={scale} rules={rules} />}
              <View style={[style === 'scene' && { marginTop: size.height * 0.2, height: size.height * 0.5, justifyContent: 'center' }, ruled && { marginTop: top + skip * line }]}>
                <View key={ruled ? `book-${shape}-${fontSize}` : style} onLayout={ruled ? fitBook : fit}
                  style={[{ gap: ruled ? 0 : 12 * unit * shrink }, pad, ruled && { paddingTop: 0 }, style === 'postit' && { transform: [{ rotate: '-2deg' }] }]}>
                  <Text {...fixed} style={[text, { fontSize, lineHeight: ruled ? line : fontSize * 1.4 }]}>“{quote.sentence}”</Text>
                  <Text {...fixed} style={[text, { fontSize: 14 * unit * shrink, opacity: 0.75 }, ruled && { lineHeight: line, marginTop: line }]}>— {quote.bookTitle}</Text>
                  {!!quote.note && <Text {...fixed} style={[text, { fontSize: 14 * unit * shrink, fontStyle: 'italic' }, ruled && { lineHeight: line }]}>{quote.note}</Text>}
                  <Text {...fixed} style={[{ color: ink, opacity: 0.9, fontSize: 13 * unit * shrink, fontWeight: '700', textAlign: 'right', marginRight: h({ book: 60, postit: 36 }[style] || 0) }, ruled && { lineHeight: line }]}>Kelime Okur</Text>
                </View>
              </View>
            </View>
          </View>

          <Choice t={t} label="Boyut" icon="crop" value={shape} options={[['1:1', 'Kare 1:1'], ['4:5', 'Dikey 4:5'], ['9:16', 'Hikâye 9:16']]} onChange={setShape} />
          <Choice t={t} label="Biçim" icon="layout" value={style} options={STYLES} onChange={setStyle} />
          <Label t={t} icon="droplet">Renk</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {colors.map(([name, c], i) => (
              <Pressable key={name} accessibilityLabel={name} onPress={() => { setPicked((p) => ({ ...p, [style]: i })); }}
                style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c === 'day' ? '#BFE3F5' : c === 'dusk' ? '#F7B7A3' : c === 'night' ? '#111A3A' : c,
                  borderWidth: (picked[style] || 0) === i ? 3 : 1, borderColor: (picked[style] || 0) === i ? t.accent : t.line }} />
            ))}
          </View>
          {(style === 'scene' || style === 'glass') && <Choice t={t} label="Manzara" icon="image" value={scene} options={SCENES} onChange={setScene} />}
          <Button t={t} icon="download" label="PNG olarak kaydet" loading={busy} onPress={() => attempt(async () => {
            const uri = await capture();
            if (await saveImage(uri)) setDone(uri); else Alert.alert('Galeri izni verilmedi');
          }, 'Kaydedilemedi')} />
          <Button t={t} ghost icon="share-2" label="Paylaş" onPress={() => attempt(async () => shareImage(await capture()), 'Paylaşılamadı')} />
        </ScrollView>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
      {!!done && <SavedNotice t={t} uri={done} ratio={ratio} info={`PNG · 1080×${Math.round(1080 * ratio)}`} onShare={() => shareImage(done).catch(() => {})} onClose={() => setDone(null)} />}
    </Modal>
  );
}

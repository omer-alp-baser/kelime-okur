// İlerleme hikâyesini yatay kart olarak gösterir: renk ve tasarım seçilir, paylaşılır ya da kaydedilir
import { useRef, useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import Art from './card/Art';
import { saveImage } from './card/save';
import SavedNotice from './card/SavedNotice';
import { SCENES, nextTime, timeName } from './card/styles';
import { shareImage, shareText } from './export';
import NightFilter from './NightFilter';
import { MONTHS } from './report';
import { Button, Choice, Icon, IconButton, SERIF, Title } from './ui';

const THEMES = [
  { id: 'krem', name: 'Krem', bg: '#F5F4EE', ink: '#1F2321', accent: '#17604A', box: '#FBFCF8', line: '#DCE5DF' },
  { id: 'yesil', name: 'Yeşil', bg: '#17604A', ink: '#FFFFFF', accent: '#F3E3B5', box: 'rgba(255,255,255,0.09)', line: 'rgba(255,255,255,0.22)' },
  { id: 'gece', name: 'Gece', bg: '#15191D', ink: '#ECEFEA', accent: '#6FD3AE', box: '#1F252A', line: '#323B40' },
  { id: 'gul', name: 'Gül', bg: '#FBEDEA', ink: '#2E2024', accent: '#A93F55', box: '#FFF8F6', line: '#EFD3D3' },
  { id: 'gok', name: 'Gök', bg: '#E8F1FB', ink: '#17222E', accent: '#1F5C99', box: '#F8FBFF', line: '#CBDDF0' },
];
const DESIGNS = [['cards', 'Kutular'], ['list', 'Liste'], ['scene', 'Manzara']];
// Sayılar ve tarih kalın ve renkli yazılır
const BOLD = new RegExp(`(\\d{1,2} (?:${MONTHS.join('|')}) \\d{4}|%\\d+|\\d+ (?:gün|dakika|saat|kelime|kitabı|tekrar))`, 'g');

const W = 640;
const H = 360;

export default function StoryCard({ t, prefs, lines, onClose }) {
  const insets = useSafeAreaInsets();
  const [theme, setTheme] = useState('krem');
  const [design, setDesign] = useState('cards');
  const [scene, setScene] = useState('cappadocia');
  const [time, setTime] = useState('dusk');
  const [width, setWidth] = useState(0);
  const [done, setDone] = useState(null);
  const card = useRef(null);
  const picture = design === 'scene';
  // Manzaranın üstünde yazılar açık renk kutularda okunur
  const c = picture ? { ...THEMES[0], box: 'rgba(255,255,255,0.9)', line: 'rgba(255,255,255,0.9)' } : THEMES.find((x) => x.id === theme);
  const list = design === 'list';
  const columns = list || lines.length <= 4 ? 2 : 3;
  const itemWidth = (W - 48 - (columns - 1) * 10) / columns;
  const scale = width / W;
  const capture = () => captureRef(card, { format: 'png', quality: 1, width: 1920, height: 1080 });
  const share = async (uri) => { try { await shareImage(uri || await capture()); } catch { Alert.alert('Paylaşılamadı'); } };
  const words = (text, size, color) => (
    <Text allowFontScaling={false} style={{ flex: 1, color, fontSize: size, lineHeight: size * 1.3 }}>
      {text.split(BOLD).map((part, i) => (i % 2 ? <Text key={i} style={{ color: c.accent, fontWeight: '800' }}>{part}</Text> : part))}
    </Text>
  );
  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: 1, borderColor: t.line }}>
          <IconButton t={t} icon="arrow-left" name="Geri" onPress={onClose} />
          <Title t={t}>Hikâyeni paylaş</Title>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 24 }}>
          {/* Kart sabit ölçüde çizilir (çıktı net olsun diye), önizlemede küçültülür */}
          <View onLayout={(e) => setWidth(Math.min(e.nativeEvent.layout.width, W))} style={{ height: width * (H / W), overflow: 'hidden', borderRadius: 14 }}>
            <View style={{ width: W, height: H, transformOrigin: 'top left', transform: [{ scale: scale || 1 }] }}>
              <View ref={card} collapsable={false} style={{ width: W, height: H, overflow: 'hidden', backgroundColor: c.bg }}>
                {picture && <Art style="cover" scene={scene} time={time} height={203} />}
                <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, padding: 24, paddingVertical: 14 }}>
                  <View style={{ alignItems: list ? 'flex-start' : 'center', alignSelf: list ? 'flex-start' : 'center', ...(picture && { backgroundColor: c.box, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 4 }) }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Image source={require('../assets/logo.png')} style={{ width: 30, height: 30, borderRadius: 7 }} />
                      <Text allowFontScaling={false} style={{ color: c.ink, fontSize: 13, fontWeight: '700' }}>Kelime <Text style={{ color: c.accent }}>Okur</Text></Text>
                    </View>
                    <Text allowFontScaling={false} style={{ color: c.ink, fontSize: 32, fontWeight: '700', fontFamily: SERIF }}>İlerleme hikâyen</Text>
                    <View style={{ width: 80, height: 3, borderRadius: 2, backgroundColor: c.accent, opacity: 0.4 }} />
                  </View>
                  <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: list ? 'flex-start' : 'center', alignContent: 'center', alignItems: 'stretch', columnGap: 10, rowGap: list ? 14 : 8 }}>
                    {lines.map(([icon, text]) => (
                      <View key={icon} style={{ width: itemWidth, flexDirection: 'row', alignItems: 'center', gap: 9, ...((!list || picture) && { backgroundColor: c.box, borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 8 }) }}>
                        <Icon name={icon} size={list ? 22 : 20} color={c.accent} />
                        {words(text, list ? 15.5 : columns === 2 ? 15 : 13, c.ink)}
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            </View>
          </View>
          {!picture && (
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14 }}>
              {THEMES.map((x) => (
                <Pressable key={x.id} onPress={() => setTheme(x.id)} accessibilityRole="button" accessibilityLabel={`${x.name} renk`} accessibilityState={{ selected: theme === x.id }}
                  style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 3, padding: 3, borderColor: theme === x.id ? t.accent : 'transparent' }}>
                  <View style={{ flex: 1, borderRadius: 20, backgroundColor: x.bg, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: x.accent }} />
                  </View>
                </Pressable>
              ))}
            </View>
          )}
          <Choice t={t} label="Tasarım" icon="layout" value={design} options={DESIGNS} onChange={setDesign} />
          {picture && (
            <>
              <Choice t={t} label="Manzara" icon="image" value={scene} options={SCENES.map(([v, name]) => [v, v === scene ? `${name} · ${timeName(time)}` : name])}
                onChange={(v) => (v === scene ? setTime(nextTime(time)) : setScene(v))} />
              <Text style={{ color: t.sub, fontSize: 12 }}>İpucu: seçili manzaraya tekrar dokunarak gündüz, gün batımı ve gece arasında geçiş yapabilirsin.</Text>
            </>
          )}
          <Button t={t} icon="share-2" label="Paylaş" onPress={() => share()} />
          <Button t={t} ghost icon="download" label="Galeriye kaydet" onPress={async () => {
            try {
              const uri = await capture();
              if (await saveImage(uri)) setDone(uri); else Alert.alert('Galeri izni verilmedi');
            } catch { Alert.alert('Kaydedilemedi'); }
          }} />
          <Button t={t} ghost icon="type" label="Metin olarak paylaş" onPress={() => shareText(`Kelime Okur ile yolculuğum\n${lines.map((l) => l[1]).join('\n')}`).catch(() => {})} />
        </ScrollView>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
      {!!done && <SavedNotice t={t} uri={done} ratio={H / W} info="PNG · 1920×1080" onShare={() => share(done)} onClose={() => setDone(null)} />}
    </Modal>
  );
}

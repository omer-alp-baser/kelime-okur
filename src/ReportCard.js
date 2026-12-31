// Aylık karneyi paylaşılabilir kart olarak gösterir
import { WEB } from './platform';
import { useRef, useState } from 'react';
import { Alert, Modal, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import Art from './card/Art';
import { saveImage } from './card/save';
import SavedNotice from './card/SavedNotice';
import { SCENES, nextTime, timeName } from './card/styles';
import { shareImage } from './export';
import NightFilter from './NightFilter';
import { monthKey, monthReport } from './report';
import { Button, Choice, IconButton, SERIF, Title } from './ui';

export default function ReportCard({ t, prefs, stats, books, onClose }) {
  const insets = useSafeAreaInsets();
  const [offset, setOffset] = useState(0);
  const [scene, setScene] = useState('cappadocia');
  const [time, setTime] = useState('dusk');
  const [width, setWidth] = useState(0);
  const [done, setDone] = useState(null);
  const card = useRef(null);
  const r = monthReport(stats, books, offset === 'year' ? monthKey().slice(0, 4) : monthKey(offset));
  const height = width * 1.25;
  const u = width / 360 || 1; // ilk çizimde genişlik bilinmez; yazı boyutu 0 olursa Android uygulamayı kapatır
  const capture = () => captureRef(card, { format: 'png', quality: 1, width: 1080, height: 1350 });
  const share = async (uri) => { try { await shareImage(uri || await capture()); } catch { Alert.alert('Paylaşılamadı'); } };
  const figure = (value, label, size = 34) => (
    <View style={{ width: '50%', alignItems: 'center', paddingVertical: 8 * u }}>
      <Text style={{ color: '#17604A', fontSize: size * u, lineHeight: 42 * u, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: '#3A2F33', fontSize: 13 * u }}>{label}</Text>
    </View>
  );
  const hours = r.minutes >= 60 ? `${Math.floor(r.minutes / 60)} sa ${r.minutes % 60} dk` : `${r.minutes} dk`;
  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: 1, borderColor: t.line }}>
          <IconButton t={t} icon="arrow-left" name="Geri" onPress={onClose} />
          <Title t={t}>Okuma karnesi</Title>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 24 }}>
          <View onLayout={(e) => setWidth(Math.min(e.nativeEvent.layout.width, 420))} style={{ alignItems: 'center' }}>
            <View ref={card} collapsable={false} style={{ width, height, overflow: 'hidden' }}>
              {width > 0 && <Art style="cover" scene={scene} time={time} height={450} />}
              <View style={{ margin: 24 * u, marginTop: 30 * u, padding: 16 * u, borderRadius: 16 * u, backgroundColor: 'rgba(255,255,255,0.88)' }}>
                <Text style={{ textAlign: 'center', color: '#3A2F33', fontFamily: SERIF, fontWeight: '700', fontSize: 24 * u }}>{r.title}</Text>
                <Text style={{ textAlign: 'center', color: '#6B5B60', fontSize: 13 * u }}>Okuma karnem</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 * u }}>
                  {figure(r.books.length, 'kitap bitti')}
                  {figure(r.words, 'yeni kelime')}
                  {figure(hours, 'okuma', r.minutes >= 60 ? 24 : 34)}
                  {figure(r.days, 'gün çalıştım')}
                </View>
                {r.books.slice(0, 2).map((name) => <Text key={name} numberOfLines={1} style={{ textAlign: 'center', color: '#3A2F33', fontSize: 12 * u }}>📖 {name}</Text>)}
                <Text style={{ textAlign: 'center', color: '#17604A', fontWeight: '700', fontSize: 12 * u, marginTop: 6 * u }}>Kelime Okur</Text>
              </View>
            </View>
          </View>
          <Choice t={t} label="Dönem" icon="calendar" value={offset} options={[[0, 'Bu ay'], [-1, 'Geçen ay'], ['year', 'Bu yıl']]} onChange={setOffset} />
          <Choice t={t} label="Manzara" icon="image" value={scene} options={SCENES.map(([v, name]) => [v, v === scene ? `${name} · ${timeName(time)}` : name])}
            onChange={(v) => (v === scene ? setTime(nextTime(time)) : setScene(v))} />
          <Text style={{ color: t.sub, fontSize: 12 }}>İpucu: seçili manzaraya tekrar dokunarak gündüz, gün batımı ve gece arasında geçiş yapabilirsin.</Text>
          <Text style={{ color: t.sub, fontSize: 12 }}>Biten kitaplar, v3.0'dan itibaren “Bitti” rafına aldıklarından sayılır.</Text>
          {!WEB && (
            <>
          <Button t={t} icon="download" label="Karneyi kaydet" onPress={async () => {
            try {
              const uri = await capture();
              if (await saveImage(uri)) setDone(uri); else Alert.alert('Galeri izni verilmedi');
            } catch { Alert.alert('Kaydedilemedi'); }
          }} />
          <Button t={t} ghost icon="share-2" label="Paylaş" onPress={() => share()} />
            </>
          )}
        </ScrollView>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
      {!!done && <SavedNotice t={t} uri={done} ratio={1.25} info="PNG · 1080×1350" onShare={() => share(done)} onClose={() => setDone(null)} />}
    </Modal>
  );
}

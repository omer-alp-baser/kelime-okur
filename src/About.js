import { Text, View } from 'react-native';
import { Button, Label } from './ui';

// Ayarlar ekranının altı: yedekleme ve kaynaklar
export default function About({ t, onBackup, onRestore }) {
  return (
    <View style={{ gap: 10 }}>
      <Label t={t} icon="save">Yedekle / taşı</Label>
      <Text style={{ color: t.sub }}>Kitaplar, kelimeler, notlar ve kaldığın yer tek dosyaya yazılır. Drive'a kaydedip başka cihazda geri yükleyebilirsin.</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button t={t} small ghost flex={1} icon="upload" label="Yedek al" onPress={onBackup} />
        <Button t={t} small ghost flex={1} icon="download" label="Geri yükle" onPress={onRestore} />
      </View>
      <Label t={t} icon="info">Yapımcı: Ömer Alp Başer</Label>
      <Text style={{ color: t.sub, fontSize: 12 }}>Sözlük: FreeDict İngilizce-Türkçe (GPL) ve Princeton WordNet. Çevrimiçi çeviri: MyMemory. Seviyeler: CEFR-J Wordlist 1.5 (Y. Tono, TUFS) ve Octanove C1/C2 (CC BY-SA 4.0). PDF: pdf.js (Apache 2.0). Japonca: JMdict (EDRDG) ve Langle verisi (CC BY-SA 4.0), KANJIDIC, JLPT listeleri (J. Sinclair, tanos.co.uk). Almanca, Fransızca, İspanyolca: Langle verisi (Vikisözlük ve diğer kaynaklar, CC BY-SA 4.0); bazı Türkçe anlamlar yapay zekâ ile yazılmıştır. Sesli kitaplar: LibriVox (kamu malı). El yazısı tipleri: Caveat ve Yomogi (SIL OFL 1.1).</Text>
    </View>
  );
}

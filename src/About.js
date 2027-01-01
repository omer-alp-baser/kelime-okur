import { WEB } from './platform';
import { Text, View } from 'react-native';
import { Button, Label } from './ui';

// Ayarlar ekranının altı: yedekleme ve kaynaklar
export default function About({ t, prefs, onBackup, onRestore, onFolder, onStopAuto, onIntro }) {
  return (
    <View style={{ gap: 10 }}>
      <Label t={t} icon="save">Yedekle / taşı</Label>
      <Text style={{ color: t.sub }}>Kitaplar, kelimeler, notlar ve kaldığın yer tek dosyaya yazılır. Drive'a kaydedip başka cihazda geri yükleyebilirsin.</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button t={t} small ghost flex={1} icon="upload" label="Yedek al" onPress={onBackup} />
        <Button t={t} small ghost flex={1} icon="download" label="Geri yükle" onPress={onRestore} />
      </View>
      {WEB ? <Text style={{ color: t.sub }}>Web sürümünde kayıtlar yalnızca bu tarayıcıda durur. Ara ara yedek al.</Text> : (
        <>
      <Label t={t} icon="refresh-cw">Otomatik yedek</Label>
      <Text style={{ color: t.sub }}>{!prefs.backupDir ? 'Bir klasör seç; uygulamayı açtığında günde bir kez oraya yedek yazılır. Son üç yedek saklanır. Kapaklar ve ses dosyaları yedeğe girmez.'
        : `Klasör: ${prefs.backupDir.name}. ${prefs.backupError ? 'Son yedek yazılamadı; klasörü yeniden seç.' : prefs.backupAt ? `Son yedek: ${new Date(prefs.backupAt).toLocaleDateString('tr-TR')}` : 'Yedek hazırlanıyor…'}`}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button t={t} small ghost flex={1} icon="folder" label={prefs.backupDir ? 'Klasörü değiştir' : 'Klasör seç'} onPress={onFolder} />
        {!!prefs.backupDir && <Button t={t} small ghost flex={1} icon="x" label="Kapat" onPress={onStopAuto} />}
      </View>
        </>
      )}
      <Button t={t} small ghost icon="help-circle" label="Tanıtımı göster" onPress={onIntro} />
      <Label t={t} icon="info">Yapımcı: Ömer Alp Başer</Label>
      <Text style={{ color: t.sub, fontSize: 12 }}>Sözlük: FreeDict İngilizce-Türkçe (GPL) ve Princeton WordNet. Çevrimiçi çeviri: MyMemory. Seviyeler: CEFR-J Wordlist 1.5 (Y. Tono, TUFS) ve Octanove C1/C2 (CC BY-SA 4.0). PDF: pdf.js (Apache 2.0). Japonca: JMdict (EDRDG) ve Langle verisi (CC BY-SA 4.0), KANJIDIC, JLPT listeleri (J. Sinclair, tanos.co.uk). Kısa İngilizce anlamlar ve seviye testi: Langle en-tr (CC BY-SA 4.0; bazı anlamlar yapay zekâ ile yazılmıştır); Japonca testin Türkçe anlamları yapay zekâ ile hazırlandı. Gölgelemede sesin yalnızca telefonda işlenir. Yeni sürüm olup olmadığı internet varken GitHub'dan sorulur; kişisel bilgi gönderilmez. Almanca, Fransızca, İspanyolca, İtalyanca, Portekizce: Langle verisi (Vikisözlük ve diğer kaynaklar, CC BY-SA 4.0); bazı Türkçe anlamlar yapay zekâ ile yazılmıştır. Sesli kitaplar: LibriVox (kamu malı). El yazısı tipleri: Caveat ve Yomogi (SIL OFL 1.1).</Text>
    </View>
  );
}

// İlk açılışta gösterilen kısa tanıtım
import { WEB } from './platform';
import { useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, Title } from './ui';

const PAGES = [
  ['book-open', 'Kitabını ekle', WEB ? 'EPUB, MOBI ya da TXT dosyanı ekle. Kitapların ve kelimelerin bu tarayıcıda saklanır.' : 'EPUB, PDF, MOBI ya da TXT dosyanı ekle. Başka uygulamalardan “Paylaş” ile metin ve yazı da gönderebilirsin.'],
  ['message-square', 'Kelimeye dokun', 'Anlamı hemen açılır. Kaydettiğin kelimeler Tekrar sekmesinde aralıklı olarak karşına çıkar.'],
  ['headphones', 'Dinleyerek oku', WEB ? 'Kitabı tarayıcının sesiyle dinle. Cümleyi veya bölümü tekrar ettirebilirsin.' : 'Robot sesle ya da indirdiğin sesli kitapla dinle. Cümleyi veya bölümü tekrar ettirebilirsin.'],
  ['award', 'Alışkanlık edin', 'Günlük hedef koy; serini, rozetlerini ve okuma takvimini İstatistik ekranından izle.'],
];

export default function Intro({ t, onDone }) {
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const [icon, title, text] = PAGES[page];
  const last = page === PAGES.length - 1;
  return (
    <Modal animationType="fade" onRequestClose={() => (page ? setPage(page - 1) : onDone())}>
      <View style={{ flex: 1, backgroundColor: t.bg, padding: 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, gap: 16 }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
          <View style={{ width: 108, height: 108, borderRadius: 54, alignItems: 'center', justifyContent: 'center', backgroundColor: t.soft }}>
            <Icon name={icon} size={46} color={t.accent} />
          </View>
          <Title t={t}>{title}</Title>
          <Text style={{ color: t.sub, fontSize: 16, lineHeight: 24, textAlign: 'center' }}>{text}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          {PAGES.map((_, i) => <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i === page ? t.accent : t.line }} />)}
        </View>
        <Button t={t} label={last ? 'Başla' : 'İleri'} onPress={() => (last ? onDone() : setPage(page + 1))} />
        {!last && <Button t={t} ghost label="Atla" onPress={onDone} />}
      </View>
    </Modal>
  );
}

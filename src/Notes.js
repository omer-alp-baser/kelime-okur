import { useRef, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { shareImage, shareNotes, shareText } from './export';
import { highlightColor } from './theme';
import { Button, Card, Empty, Sheet } from './ui';

export default function Notes({ t, prefs, notes, onRemove }) {
  const [quote, setQuote] = useState(null);
  const card = useRef(null);
  const attempt = async (job) => { try { await job(); } catch { Alert.alert('Paylaşılamadı'); } };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
      {notes.length === 0 && <Empty t={t} icon="edit" title="Henüz not yok">Okurken bir kelimeye dokun, açılan kartın altından cümlenin altını çiz.</Empty>}
      {notes.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button t={t} small flex={1} icon="file-text" label="Metin dosyası" onPress={() => attempt(() => shareNotes(notes, 'txt'))} />
          <Button t={t} small flex={1} icon="file" label="PDF" onPress={() => attempt(() => shareNotes(notes, 'pdf'))} />
        </View>
      )}
      {notes.map((n) => (
        <Card t={t} key={n.id} style={{ gap: 6 }}>
          <Text style={{ color: t.sub, fontSize: 13 }}>{n.bookTitle}</Text>
          <Text style={{ color: t.text, fontSize: 16, backgroundColor: highlightColor(t, n.color) }}>“{n.sentence}”</Text>
          {!!n.note && <Text style={{ color: t.text }}>Not: {n.note}</Text>}
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Button t={t} small ghost flex={1} icon="image" label="Kart" onPress={() => setQuote(n)} />
            <Button t={t} small ghost flex={1} icon="share-2" label="Metin" onPress={() => attempt(() => shareText(`“${n.sentence}”\n— ${n.bookTitle}${n.note ? `\n\n${n.note}` : ''}`))} />
            <Button t={t} small ghost flex={1} icon="trash-2" label="Sil" onPress={() => onRemove(n.id)} />
          </View>
        </Card>
      ))}
      {quote && (
        <Sheet t={t} prefs={{ ...prefs, filter: 0, dim: 0 }} onClose={() => setQuote(null)}>
          <View ref={card} collapsable={false} style={{ backgroundColor: '#F4ECD8', padding: 28, borderRadius: 4, gap: 16 }}>
            <Text style={{ color: '#4B3B28', fontSize: 21, lineHeight: 32, fontFamily: 'serif' }}>“{quote.sentence}”</Text>
            <Text style={{ color: '#8A765B' }}>— {quote.bookTitle}</Text>
            {!!quote.note && <Text style={{ color: '#4B3B28', fontStyle: 'italic' }}>{quote.note}</Text>}
            <Text style={{ color: '#0F6E56', fontWeight: '700', textAlign: 'right' }}>Kelime Okur</Text>
          </View>
          <Button t={t} icon="share-2" label="Görseli paylaş" onPress={() => attempt(async () => shareImage(await captureRef(card, { format: 'png', quality: 1 })))} />
        </Sheet>
      )}
    </ScrollView>
  );
}

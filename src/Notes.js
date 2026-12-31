import { WEB } from './platform';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import CardStudio from './card/CardStudio';
import { shareNotes, shareText } from './export';
import { matches } from './search';
import { highlightColor } from './theme';
import { Button, Card, Empty, SearchBox } from './ui';

export default function Notes({ t, prefs, notes, onRemove }) {
  const [quote, setQuote] = useState(null);
  const [query, setQuery] = useState('');
  const found = notes.filter((n) => matches(query, n.sentence, n.note, n.bookTitle));
  const attempt = async (job) => { try { await job(); } catch { Alert.alert('Paylaşılamadı'); } };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
      {notes.length > 0 && <SearchBox t={t} value={query} onChange={setQuery} placeholder="Sözlerinde ara" />}
      {!!query && found.length === 0 && <Text style={{ color: t.sub }}>Aramana uyan söz yok.</Text>}
      {notes.length === 0 && <Empty t={t} icon="edit" title="Henüz not yok">Okurken bir kelimeye dokun, açılan kartın altından cümlenin altını çiz. Ya da kelimeye basılı tutup parmağını sürükle.</Empty>}
      {notes.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button t={t} small flex={1} icon="file-text" label="Metin dosyası" onPress={() => attempt(() => shareNotes(notes, 'txt'))} />
          {!WEB && <Button t={t} small flex={1} icon="file" label="PDF" onPress={() => attempt(() => shareNotes(notes, 'pdf'))} />}
        </View>
      )}
      {found.map((n) => (
        <Card t={t} key={n.id} style={{ gap: 6 }}>
          <Text style={{ color: t.sub, fontSize: 13 }}>{n.bookTitle}</Text>
          <Text style={{ color: t.text, fontSize: 16, backgroundColor: highlightColor(t, n.color) }}>“{n.sentence}”</Text>
          {!!n.note && <Text style={{ color: t.text }}>Not: {n.note}</Text>}
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {!WEB && <Button t={t} small ghost flex={1} icon="image" label="Kart" onPress={() => setQuote(n)} />}
            <Button t={t} small ghost flex={1} icon="share-2" label="Metin" onPress={() => attempt(() => shareText(`“${n.sentence}”\n— ${n.bookTitle}${n.note ? `\n\n${n.note}` : ''}`))} />
            <Button t={t} small ghost flex={1} icon="trash-2" label="Sil" onPress={() => onRemove(n.id)} />
          </View>
        </Card>
      ))}
      {quote && <CardStudio t={t} prefs={prefs} quote={quote} onClose={() => setQuote(null)} />}
    </ScrollView>
  );
}

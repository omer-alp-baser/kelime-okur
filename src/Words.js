import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { levelFor } from './dict';
import { levelForJa } from './ja';
import { levelForEu } from './eu';
import { EU, speechOf, wordKey } from './lang';
import { shareAnki } from './export';
import { matches } from './search';
import { Button, Card, Empty, IconButton, Label, SERIF, SearchBox } from './ui';

export default function Words({ t, saved, known, onRemove, onForget }) {
  const [query, setQuery] = useState('');
  const found = (s) => matches(query, s.word, s.reading, s.meaning, s.sentence);
  const mine = saved.filter(found);
  const learned = known.filter(found);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
      {saved.length + known.length > 0 && <SearchBox t={t} value={query} onChange={setQuery} placeholder="Kelimelerinde ara" />}
      {saved.length > 0 && <Button t={t} small ghost icon="external-link" label="Anki'ye aktar" onPress={() => shareAnki([...saved, ...known]).catch(() => Alert.alert('Paylaşılamadı'))} />}
      {!!query && mine.length + learned.length === 0 && <Text style={{ color: t.sub }}>Aramana uyan kelime yok.</Text>}
      {saved.length === 0 && <Empty t={t} icon="message-square" title="Öğrenilecek kelime yok">Okurken bir kelimeye dokunup “Kaydet”e bas.</Empty>}
      {mine.map((s) => (
        <Card t={t} key={wordKey(s)} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ flex: 1, color: t.text, fontSize: 19, fontWeight: '700', fontFamily: SERIF }}>{s.word} <Text style={{ color: t.sub, fontSize: 13 }}>{s.lang === 'ja' ? levelForJa(s.word) : EU.includes(s.lang) ? levelForEu(s.lang, s.word) : levelFor(s.word)}</Text></Text>
            <IconButton t={t} size={36} icon="volume-2" name="Dinle" onPress={() => Speech.speak(s.reading || s.word, { language: speechOf(s.lang) })} />
            <IconButton t={t} size={36} icon="trash-2" name="Sil" onPress={() => onRemove(s)} />
          </View>
          {!!s.reading && <Text style={{ color: t.text }}>{s.reading}</Text>}
          <Text style={{ color: t.accent, fontSize: 16 }}>{s.meaning}</Text>
          {!!s.sentence && <Text style={{ color: t.sub, fontStyle: 'italic' }}>{s.sentence}</Text>}
          {!!s.due && <Text style={{ color: t.sub, fontSize: 12 }}>Sonraki tekrar: {s.due.split('-').reverse().join('.')}</Text>}
        </Card>
      ))}
      {learned.length > 0 && <Label t={t} icon="check-circle">Bildiklerim ({learned.length})</Label>}
      {learned.map((k) => (
        <View key={wordKey(k)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ flex: 1, color: t.text, fontSize: 16 }}>{k.word}</Text>
          <IconButton t={t} size={34} icon="x" name="Çıkar" onPress={() => onForget(k)} />
        </View>
      ))}
    </ScrollView>
  );
}

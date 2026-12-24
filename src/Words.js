import { ScrollView, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { levelFor } from './dict';
import { levelForJa } from './ja';
import { levelForEu } from './eu';
import { EU, speechOf, wordKey } from './lang';
import { Button, Card } from './ui';

export default function Words({ t, saved, known, onRemove, onForget }) {
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
      {saved.length === 0 && <Text style={{ color: t.sub, fontSize: 16 }}>Öğrenilecek kelime yok. Okurken bir kelimeye dokunup “Kaydet”e bas.</Text>}
      {saved.map((s) => (
        <Card t={t} key={wordKey(s)} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ flex: 1, color: t.text, fontSize: 18, fontWeight: '700' }}>{s.word} <Text style={{ color: t.sub, fontSize: 13 }}>{s.lang === 'ja' ? levelForJa(s.word) : EU.includes(s.lang) ? levelForEu(s.lang, s.word) : levelFor(s.word)}</Text></Text>
            <Button t={t} small ghost label="🔊" onPress={() => Speech.speak(s.reading || s.word, { language: speechOf(s.lang) })} />
            <Button t={t} small ghost label="Sil" onPress={() => onRemove(s)} />
          </View>
          {!!s.reading && <Text style={{ color: t.text }}>{s.reading}</Text>}
          <Text style={{ color: t.accent, fontSize: 16 }}>{s.meaning}</Text>
          {!!s.sentence && <Text style={{ color: t.sub, fontStyle: 'italic' }}>{s.sentence}</Text>}
          {!!s.due && <Text style={{ color: t.sub, fontSize: 12 }}>Sonraki tekrar: {s.due.split('-').reverse().join('.')}</Text>}
        </Card>
      ))}
      {known.length > 0 && <Text style={{ color: t.text, fontSize: 18, fontWeight: '700', marginTop: 12 }}>Bildiklerim ({known.length})</Text>}
      {known.map((k) => (
        <View key={wordKey(k)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ flex: 1, color: t.text, fontSize: 16 }}>{k.word}</Text>
          <Button t={t} small ghost label="Çıkar" onPress={() => onForget(k)} />
        </View>
      ))}
    </ScrollView>
  );
}

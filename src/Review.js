import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { day, isDue } from './srs';
import { speechOf } from './lang';
import { Button, Card } from './ui';

export default function Review({ t, saved, onReview }) {
  const [shown, setShown] = useState(false);
  const due = saved.filter((c) => isDue(c));
  const card = due[0];
  const next = saved.map((c) => c.due).filter((d) => d && d > day()).sort()[0];

  if (!card) {
    return (
      <View style={{ padding: 24, gap: 10 }}>
        <Text style={{ color: t.text, fontSize: 20, fontWeight: '700' }}>Bugünlük tekrar yok ✓</Text>
        <Text style={{ color: t.sub, fontSize: 16 }}>
          {next ? `Sıradaki tekrar: ${next.split('-').reverse().join('.')}` : 'Okurken kelime kaydet; ertesi gün burada kart olarak karşına çıkar.'}
        </Text>
      </View>
    );
  }

  const answer = (knew) => { setShown(false); onReview(card, knew); };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Text style={{ color: t.sub }}>Bugün {due.length} kart kaldı</Text>
      <Card t={t} style={{ gap: 14, minHeight: 260, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: t.text, fontSize: 32, fontWeight: '700' }}>{card.word}</Text>
        {!!card.sentence && <Text style={{ color: t.sub, fontStyle: 'italic', textAlign: 'center' }}>{card.sentence}</Text>}
        {shown && !!card.reading && <Text style={{ color: t.text, fontSize: 22 }}>{card.reading}</Text>}
        {shown && <Text style={{ color: t.accent, fontSize: 20, textAlign: 'center' }}>{card.meaning}</Text>}
        <Button t={t} small ghost label="🔊 Dinle" onPress={() => Speech.speak(card.reading || card.word, { language: speechOf(card.lang) })} />
      </Card>
      {shown ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Button t={t} ghost label="✗ Bilemedim" onPress={() => answer(false)} /></View>
          <View style={{ flex: 1 }}><Button t={t} label="✓ Bildim" onPress={() => answer(true)} /></View>
        </View>
      ) : <Button t={t} label="Anlamı göster" onPress={() => setShown(true)} />}
    </ScrollView>
  );
}

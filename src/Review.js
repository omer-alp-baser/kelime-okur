import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { day, isDue } from './srs';
import { speechOf } from './lang';
import { Button, Card, Empty, SERIF } from './ui';

export default function Review({ t, saved, onReview }) {
  const [shown, setShown] = useState(false);
  const due = saved.filter((c) => isDue(c));
  const card = due[0];
  const next = saved.map((c) => c.due).filter((d) => d && d > day()).sort()[0];

  if (!card) {
    return (
      <Empty t={t} icon="check-circle" title="Bugünlük tekrar yok">
        {next ? `Sıradaki tekrar: ${next.split('-').reverse().join('.')}` : 'Okurken kelime kaydet; ertesi gün burada kart olarak karşına çıkar.'}
      </Empty>
    );
  }

  const answer = (knew) => { setShown(false); onReview(card, knew); };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Text style={{ color: t.sub }}>Bugün {due.length} kart kaldı</Text>
      <Card t={t} style={{ gap: 14, minHeight: 260, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: t.text, fontSize: 34, fontWeight: '700', fontFamily: SERIF }}>{card.word}</Text>
        {!!card.sentence && <Text style={{ color: t.sub, fontStyle: 'italic', textAlign: 'center' }}>{card.sentence}</Text>}
        {shown && !!card.reading && <Text style={{ color: t.text, fontSize: 22 }}>{card.reading}</Text>}
        {shown && <Text style={{ color: t.accent, fontSize: 20, textAlign: 'center' }}>{card.meaning}</Text>}
        <Button t={t} small ghost icon="volume-2" label="Dinle" onPress={() => Speech.speak(card.reading || card.word, { language: speechOf(card.lang) })} />
      </Card>
      {shown ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Button t={t} ghost icon="x" label="Bilemedim" onPress={() => answer(false)} /></View>
          <View style={{ flex: 1 }}><Button t={t} icon="check" label="Bildim" onPress={() => answer(true)} /></View>
        </View>
      ) : <Button t={t} icon="eye" label="Anlamı göster" onPress={() => setShown(true)} />}
    </ScrollView>
  );
}

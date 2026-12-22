import { useState } from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';
import * as Speech from 'expo-speech';
import { Button, Card } from './ui';

export default function Words({ t, saved, onRemove }) {
  const [study, setStudy] = useState(false);
  const [open, setOpen] = useState({});
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
      {saved.length === 0 && <Text style={{ color: t.sub, fontSize: 16 }}>Henüz kelime yok. Okurken bir kelimeye dokunup “Kaydet”e bas.</Text>}
      {saved.length > 0 && <Button t={t} ghost={!study} label={study ? 'Çalışmayı bitir' : 'Çalışma modu (anlamları gizle)'} onPress={() => { setStudy(!study); setOpen({}); }} />}
      {saved.map((s) => (
        <Pressable key={s.word} onPress={() => setOpen({ ...open, [s.word]: !open[s.word] })}>
          <Card t={t} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ flex: 1, color: t.text, fontSize: 18, fontWeight: '700' }}>{s.word}</Text>
              <Button t={t} small ghost label="🔊" onPress={() => Speech.speak(s.word, { language: 'en-US' })} />
              <Button t={t} small ghost label="Sil" onPress={() => onRemove(s.word)} />
            </View>
            {!study || open[s.word] ? (
              <>
                <Text style={{ color: t.accent, fontSize: 16 }}>{s.meaning}</Text>
                {!!s.sentence && <Text style={{ color: t.sub, fontStyle: 'italic' }}>{s.sentence}</Text>}
              </>
            ) : <Text style={{ color: t.sub }}>Anlamı görmek için dokun</Text>}
          </Card>
        </Pressable>
      ))}
    </ScrollView>
  );
}

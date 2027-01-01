import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { levelFor } from './dict';
import { levelForJa } from './ja';
import { levelForEu } from './eu';
import { EU, LANGS, speechOf, wordKey } from './lang';
import { BADGE, wordLang } from './wordlang';
import { matches } from './search';
import { Card, Empty, IconButton, Label, SERIF, SearchBox } from './ui';

// Dil etiketi: dokununca sıradaki dile geçer (tahmin yanlışsa düzeltmek için)
const NEXT = { en: 'fr', fr: 'de', de: 'es', es: 'it', it: 'pt', pt: 'en' };
const LangTag = ({ t, card, onLang }) => {
  const lang = wordLang(card);
  return (
    <Pressable onPress={() => NEXT[lang] && onLang(card, NEXT[lang])} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Kelimenin dili: ${LANGS[lang].name}`}
      style={{ borderWidth: 1, borderColor: t.line, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ color: t.sub, fontSize: 12 }}>{BADGE[lang]}</Text>
    </Pressable>
  );
};

export default function Words({ t, saved, known, onRemove, onForget, onLang }) {
  const [query, setQuery] = useState('');
  const found = (s) => matches(query, s.word, s.reading, s.meaning, s.sentence);
  const mine = saved.filter(found);
  const learned = known.filter(found);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
      {saved.length + known.length > 0 && <SearchBox t={t} value={query} onChange={setQuery} placeholder="Kelimelerinde ara" />}
      {saved.length + known.length > 0 && <Text style={{ color: t.sub, fontSize: 12 }}>Dil etiketi yanlışsa üstüne dokunup değiştirebilirsin.</Text>}
      {!!query && mine.length + learned.length === 0 && <Text style={{ color: t.sub }}>Aramana uyan kelime yok.</Text>}
      {saved.length === 0 && <Empty t={t} icon="message-square" title="Öğrenilecek kelime yok">Okurken bir kelimeye dokunup “Kaydet”e bas.</Empty>}
      {mine.map((s) => (
        <Card t={t} key={wordKey(s)} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ flexShrink: 1, color: t.text, fontSize: 19, fontWeight: '700', fontFamily: SERIF }}>{s.word} <Text style={{ color: t.sub, fontSize: 13 }}>{s.lang === 'ja' ? levelForJa(s.word) : EU.includes(s.lang) ? levelForEu(s.lang, s.word) : wordLang(s) === 'en' ? levelFor(s.word) : ''}</Text></Text>
            <LangTag t={t} card={s} onLang={onLang} />
            <View style={{ flex: 1 }} />
            <IconButton t={t} size={36} icon="volume-2" name="Dinle" onPress={() => Speech.speak(s.reading || s.word, { language: speechOf(wordLang(s)) })} />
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
          <Text style={{ flexShrink: 1, color: t.text, fontSize: 16 }}>{k.word}</Text>
          <LangTag t={t} card={k} onLang={onLang} />
          <View style={{ flex: 1 }} />
          <IconButton t={t} size={34} icon="x" name="Çıkar" onPress={() => onForget(k)} />
        </View>
      ))}
    </ScrollView>
  );
}

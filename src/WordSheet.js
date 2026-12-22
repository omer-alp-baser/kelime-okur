import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { lookup, translateOnline } from './dict';
import { Button } from './ui';

export default function WordSheet({ t, selection, saved, onToggleSave, onClose }) {
  const insets = useSafeAreaInsets();
  const [online, setOnline] = useState({});
  useEffect(() => setOnline({}), [selection]);
  if (!selection) return null;

  const { word, sentence } = selection;
  const entries = lookup(word);
  const key = entries[0]?.word ?? word.toLowerCase();
  const isSaved = saved.some((s) => s.word === key);

  const translate = async (field, text) => {
    setOnline((o) => ({ ...o, [field]: 'Çevriliyor…' }));
    let result;
    try { result = await translateOnline(text); }
    catch { result = 'Çeviri alınamadı. İnternet bağlantını kontrol et.'; }
    setOnline((o) => ({ ...o, [field]: result }));
  };

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' }} onPress={onClose} accessibilityLabel="Kapat" />
      <View style={{ maxHeight: '70%', backgroundColor: t.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: insets.bottom + 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 18, paddingBottom: 8 }}>
          <Text style={{ flex: 1, fontSize: 26, fontWeight: '700', color: t.text }}>{word}</Text>
          <Button t={t} small ghost label="🔊" onPress={() => { Speech.stop(); Speech.speak(word, { language: 'en-US' }); }} />
          <Button t={t} small ghost={!isSaved} label={isSaved ? '★ Kayıtlı' : '☆ Kaydet'}
            onPress={() => onToggleSave({ word: key, form: word.toLowerCase(), meaning: entries[0]?.tr.slice(0, 3).join(', ') || entries[0]?.en[0]?.[1] || online.word || '', sentence })} />
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, gap: 14, paddingBottom: 8 }}>
          {entries.length === 0 && <Text style={{ color: t.sub, fontSize: 16 }}>Çevrimdışı sözlükte bulunamadı. Aşağıdan internette çevirebilirsin.</Text>}
          {entries.map((e) => (
            <View key={e.word} style={{ gap: 6 }}>
              {e.word !== word.toLowerCase() && <Text style={{ color: t.sub, fontStyle: 'italic' }}>kök biçim: {e.word}</Text>}
              {e.tr.length > 0 && <Text style={{ color: t.accent, fontSize: 19, fontWeight: '600' }}>{e.tr.join(', ')}</Text>}
              {e.en.map(([pos, def, example], i) => (
                <View key={i}>
                  <Text style={{ color: t.text, fontSize: 15 }}><Text style={{ color: t.sub }}>{pos} · </Text>{def}</Text>
                  {!!example && <Text style={{ color: t.sub, fontSize: 14, fontStyle: 'italic' }}>“{example}”</Text>}
                </View>
              ))}
            </View>
          ))}
          {!!online.word && <Text style={{ color: t.text, fontSize: 17 }}>İnternet: {online.word}</Text>}
          {!!online.sentence && <Text style={{ color: t.text, fontSize: 16 }}>Cümle: {online.sentence}</Text>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button t={t} small ghost label="🌐 Kelimeyi çevir" onPress={() => translate('word', word)} />
            <Button t={t} small ghost label="🌐 Cümleyi çevir" onPress={() => translate('sentence', sentence)} />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

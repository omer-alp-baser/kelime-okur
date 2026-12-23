import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { HIGHLIGHTS, highlightColor } from './theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { levelFor, lookup, lookupPhrase, phrasesAt, translateOnline } from './dict';
import NightFilter from './NightFilter';
import { Button } from './ui';

export default function WordSheet({ t, selection, saved, known, prefs, note, onToggleSave, onToggleKnown, onNote, onRemoveNote, onClose }) {
  const insets = useSafeAreaInsets();
  const [online, setOnline] = useState({});
  const [text, setText] = useState('');
  useEffect(() => { setOnline({}); setText(note?.note || ''); }, [selection]);
  if (!selection) return null;

  const { word, sentence, offset, phrase } = selection;
  // phrase: kullanıcı birden çok kelime seçti
  const exact = phrase ? lookupPhrase(word) : null;
  const entries = phrase ? (exact ? [exact] : []) : lookup(word);
  const found = phrase ? [] : phrasesAt(sentence, offset);
  const key = entries[0]?.word ?? word.toLowerCase();
  const level = phrase ? null : levelFor(word);
  const isSaved = saved.some((s) => s.word === key);
  const isKnown = known.some((s) => s.word === key);
  const meaningOf = (e) => e?.tr.slice(0, 3).join(', ') || e?.en[0]?.[1] || '';
  const makeEntry = (e, w) => ({ word: w, form: word.toLowerCase(), meaning: meaningOf(e) || online.word || '', sentence });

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
          <Text style={{ flex: 1, fontSize: 24, fontWeight: '700', color: t.text }}>{word}</Text>
          {!!level && <Text style={{ color: t.onAccent, backgroundColor: t.accent, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, fontWeight: '700' }}>{level}</Text>}
          <Button t={t} small ghost label="🔊" onPress={() => { Speech.stop(); Speech.speak(word, { language: 'en-US' }); }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 18, paddingBottom: 10 }}>
          <Button t={t} small ghost={!isSaved} label={isSaved ? '★ Kayıtlı' : '☆ Kaydet'} onPress={() => onToggleSave(makeEntry(entries[0], key))} />
          <Button t={t} small ghost={!isKnown} label={isKnown ? '✓ Biliniyor' : '✓ Biliyorum'} onPress={() => onToggleKnown(makeEntry(entries[0], key))} />
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, gap: 14, paddingBottom: 8 }}>
          {found.map((p) => (
            <View key={p.word} style={{ borderWidth: 1, borderColor: t.accent, borderRadius: 10, padding: 10, gap: 6 }}>
              <Text style={{ color: t.sub }}>Kalıp: <Text style={{ color: t.text, fontWeight: '700', fontSize: 17 }}>{p.word}</Text></Text>
              <Text style={{ color: t.accent, fontSize: 17 }}>{meaningOf(p)}</Text>
              <Button t={t} small ghost label={saved.some((s) => s.word === p.word) ? '★ Kalıp kayıtlı' : '☆ Kalıbı kaydet'}
                onPress={() => onToggleSave({ word: p.word, meaning: meaningOf(p), sentence })} />
            </View>
          ))}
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
          <View style={{ borderTopWidth: 1, borderColor: t.line, paddingTop: 10, gap: 8 }}>
            <Text style={{ color: t.sub }}>Cümlenin altını çiz</Text>
            <Text style={{ color: t.text, fontStyle: 'italic' }}>{sentence}</Text>
            <TextInput value={text} onChangeText={setText} placeholder="Not (isteğe bağlı), sonra bir renk seç" placeholderTextColor={t.sub} multiline
              style={{ borderWidth: 1, borderColor: t.line, borderRadius: 10, padding: 10, color: t.text }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {Object.keys(HIGHLIGHTS).map((color) => (
                <Pressable key={color} accessibilityLabel={`${color} renk`} onPress={() => onNote(color, text.trim())}
                  style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: highlightColor(t, color), borderWidth: note?.color === color ? 3 : 1, borderColor: note?.color === color ? t.text : t.line }} />
              ))}
              {note && <Button t={t} small ghost label="Çizgiyi sil" onPress={() => { onRemoveNote(note.id); setText(''); }} />}
            </View>
          </View>
        </ScrollView>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </Modal>
  );
}

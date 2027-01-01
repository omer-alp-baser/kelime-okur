import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Dots, NoteCard } from './Highlight';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { levelFor, lookup, meaningText, lookupPhrase, phrasesAt, translateOnline } from './dict';
import { lookupJa } from './ja';
import { eu, levelForEu } from './eu';
import { clean } from './eu/core';
import { EU, sameWord, speechOf } from './lang';
import NightFilter from './NightFilter';
import { Button, IconButton, Loading, SERIF } from './ui';

// Tanımlık: kelimenin cinsiyeti
const GENDERS = {
  de: { m: 'der', f: 'die', n: 'das' },
  fr: { m: '(eril)', f: '(dişil)', mf: '(eril/dişil)' },
  es: { m: 'el', f: 'la', mf: 'el/la' },
  it: { m: '(eril)', f: '(dişil)', mf: '(eril/dişil)' },
  pt: { m: 'o', f: 'a', mf: 'o/a' },
};

export default function WordSheet({ t, selection, saved, known, prefs, note, onToggleSave, onToggleKnown, onNote, onRemoveNote, onClose }) {
  const insets = useSafeAreaInsets();
  const [online, setOnline] = useState({});
  const [noting, setNoting] = useState(false);
  const [more, setMore] = useState(false);
  useEffect(() => { setOnline({}); setNoting(false); setMore(false); }, [selection]);
  if (!selection) return null;

  const { word, sentence, offset, phrase } = selection;
  const japanese = selection.lang === 'ja';
  const ja = japanese ? lookupJa(word, phrase ? undefined : selection.base) : null;
  // phrase: kullanıcı birden çok kelime seçti
  const lang = selection.lang || 'en';
  const european = EU.includes(lang);
  const english = lang === 'en';
  const lower = european ? clean(word) : word.toLowerCase();
  // Çok kelimeli seçim sözlükte tek madde olarak aranır
  const exact = english && phrase ? lookupPhrase(word) : null;
  const entries = japanese ? ja.entries
    : european ? (phrase ? [eu(lang).entry(lower)].filter(Boolean) : eu(lang).lookup(word))
      : phrase ? (exact ? [exact] : []) : lookup(word);
  const found = japanese || phrase ? [] : european ? eu(lang).phrases(sentence, offset) : phrasesAt(sentence, offset);
  const key = entries[0]?.word ?? (japanese ? word : lower);
  const level = japanese ? entries[0]?.level : phrase ? null : european ? levelForEu(lang, word) : levelFor(word);
  const tag = english ? {} : { lang };
  const isSaved = saved.some((s) => sameWord(s, { word: key, ...tag }));
  const isKnown = known.some((s) => sameWord(s, { word: key, ...tag }));
  const meaningOf = (e) => (japanese
    ? e?.tr || e?.meanings[0]?.text || ''
    : european ? e?.tr || e?.english[0]?.def || ''
      : meaningText(e));
  const makeEntry = (e, w) => ({
    word: w, form: japanese ? word : lower, meaning: meaningOf(e) || online.word || '', sentence, ...tag,
    ...(japanese && { reading: e?.reading || '' }),
  });
  const speech = speechOf(lang);

  const translate = async (field, text) => {
    setOnline((o) => ({ ...o, [field]: '', [`${field}Loading`]: true }));
    let result;
    try { result = await translateOnline(text, lang); }
    catch { result = 'Çeviri alınamadı. İnternet bağlantını kontrol et.'; }
    setOnline((o) => ({ ...o, [field]: result, [`${field}Loading`]: false }));
  };

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' }} onPress={onClose} accessibilityLabel="Kapat" />
      <View style={{ maxHeight: '70%', backgroundColor: t.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: insets.bottom + 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 18, paddingBottom: 8 }}>
          <Text style={{ flex: 1, fontSize: 26, fontWeight: '700', fontFamily: SERIF, color: t.text }}>{word}</Text>
          {!!level && <Text style={{ color: t.onAccent, backgroundColor: t.accent, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, fontWeight: '700' }}>{level}</Text>}
          <IconButton t={t} icon="volume-2" name="Dinle" onPress={() => { Speech.stop(); Speech.speak(japanese ? entries[0]?.reading || word : word, { language: speech }); }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 18, paddingBottom: 10 }}>
          <Button t={t} small ghost={!isSaved} flex={1} icon="star" label={isSaved ? 'Kayıtlı' : 'Kaydet'} onPress={() => onToggleSave(makeEntry(entries[0], key))} />
          <Button t={t} small ghost={!isKnown} flex={1} icon="check" label={isKnown ? 'Biliniyor' : 'Biliyorum'} onPress={() => onToggleKnown(makeEntry(entries[0], key))} />
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, gap: 14, paddingBottom: 8 }}>
          {found.map((p) => (
            <View key={p.word} style={{ borderWidth: 1, borderColor: t.accent, borderRadius: 10, padding: 10, gap: 6 }}>
              <Text style={{ color: t.sub }}>Kalıp: <Text style={{ color: t.text, fontWeight: '700', fontSize: 17 }}>{p.word}</Text></Text>
              <Text style={{ color: t.accent, fontSize: 17 }}>{meaningOf(p)}</Text>
              <Button t={t} small ghost label={saved.some((s) => sameWord(s, { word: p.word, ...tag })) ? 'Kalıp kayıtlı' : 'Kalıbı kaydet'} icon="star"
                onPress={() => onToggleSave({ word: p.word, meaning: meaningOf(p), sentence, ...tag })} />
            </View>
          ))}
          {entries.length === 0 && <Text style={{ color: t.sub, fontSize: 16 }}>Çevrimdışı sözlükte bulunamadı. Aşağıdan internette çevirebilirsin.</Text>}
          {japanese ? (
            <>
              {entries.map((e) => (
                <View key={e.word} style={{ gap: 4 }}>
                  <Text style={{ color: t.text, fontSize: 20 }}>{e.word} <Text style={{ color: t.sub, fontSize: 16 }}>【{e.reading}】</Text></Text>
                  {!!e.tr && <Text style={{ color: t.accent, fontSize: 19, fontWeight: '600' }}>{e.tr}{e.exactTr ? '' : ' (yaklaşık)'}</Text>}
                  {e.meanings.map((m, i) => <Text key={i} style={{ color: t.text, fontSize: 15 }}><Text style={{ color: t.sub }}>{m.pos} · </Text>{m.text}</Text>)}
                </View>
              ))}
              {ja.kanji.length > 0 && <Text style={{ color: t.sub, fontWeight: '700' }}>Kanji</Text>}
              {ja.kanji.map((k) => (
                <View key={k.c} style={{ flexDirection: 'row', gap: 12, borderWidth: 1, borderColor: t.line, borderRadius: 10, padding: 10 }}>
                  <Text style={{ color: t.text, fontSize: 40 }}>{k.c}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text }}>{k.tr ? `${k.tr} · ` : ''}{k.meanings.join(', ')}{k.level ? `  (N${k.level})` : ''}</Text>
                    {k.on.length > 0 && <Text style={{ color: t.sub }}>On: {k.on.join('、')}</Text>}
                    {k.kun.length > 0 && <Text style={{ color: t.sub }}>Kun: {k.kun.join('、')}</Text>}
                  </View>
                </View>
              ))}
            </>
          ) : european ? (
            entries.map((e) => (
              <View key={e.word} style={{ gap: 6 }}>
                <Text style={{ color: t.sub, fontStyle: 'italic' }}>{e.word !== lower ? 'kök biçim: ' : ''}{GENDERS[lang]?.[e.gender] ? `${GENDERS[lang][e.gender]} ` : ''}{lang === 'de' && e.gender ? e.word[0].toUpperCase() + e.word.slice(1) : e.word}</Text>
                {!!e.tr && <Text style={{ color: t.accent, fontSize: 19, fontWeight: '600' }}>{e.tr}</Text>}
                {(more || !e.tr) && e.meanings.filter((m) => m.def).map((m, i) => <Text key={i} style={{ color: t.text, fontSize: 15 }}><Text style={{ color: t.sub }}>{m.pos} · {m.tr}: </Text>{m.def}</Text>)}
                {(more || !e.tr) && e.english.map((m, i) => <Text key={i} style={{ color: t.text, fontSize: 15 }}><Text style={{ color: t.sub }}>{m.pos} (İngilizce) · </Text>{m.def}</Text>)}
              </View>
            ))
          ) : (
            <>
          {entries.map((e) => (
            <View key={e.word} style={{ gap: 6 }}>
              {e.word !== word.toLowerCase() && <Text style={{ color: t.sub, fontStyle: 'italic' }}>kök biçim: {e.word}</Text>}
              {e.short ? e.short.slice(0, more ? 4 : 3).map(([pos, meaning], i) => (
                <Text key={i} style={{ color: t.accent, fontSize: 19, fontWeight: '600' }}>{meaning} <Text style={{ color: t.sub, fontSize: 13, fontWeight: '400' }}>{pos}</Text></Text>
              )) : e.tr.length > 0 && <Text style={{ color: t.accent, fontSize: 19, fontWeight: '600' }}>{e.tr.slice(0, 4).join(', ')}</Text>}
              {more && e.tr.length > (e.short ? 0 : 4) && <Text style={{ color: t.text, fontSize: 15 }}><Text style={{ color: t.sub }}>Diğer karşılıklar · </Text>{e.tr.join(', ')}</Text>}
              {(more || (!e.short && !e.tr.length)) && e.en.map(([pos, def, example], i) => (
                <View key={i}>
                  <Text style={{ color: t.text, fontSize: 15 }}><Text style={{ color: t.sub }}>{pos} · </Text>{def}</Text>
                  {!!example && <Text style={{ color: t.sub, fontSize: 14, fontStyle: 'italic' }}>“{example}”</Text>}
                </View>
              ))}
            </View>
          ))}
            </>
          )}
          {!japanese && entries.some((e) => (european ? e.tr && (e.english.length || e.meanings.some((m) => m.def)) : e.short || e.tr.length > 4 || e.en.length)) && (
            <Button t={t} small ghost icon={more ? 'chevron-up' : 'chevron-down'} label={more ? 'Daha az' : 'Daha fazla anlam ve tanım'} onPress={() => setMore(!more)} />
          )}
          {(online.wordLoading || online.sentenceLoading) && <Loading t={t} label="Çevriliyor…" />}
          {!!online.word && <Text style={{ color: t.text, fontSize: 17 }}>İnternet: {online.word}</Text>}
          {!!online.sentence && <Text style={{ color: t.text, fontSize: 16 }}>Cümle: {online.sentence}</Text>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button t={t} small ghost  icon="globe" label="Kelimeyi çevir" loading={online.wordLoading} onPress={() => translate('word', word)} />
            <Button t={t} small ghost  icon="globe" label="Cümleyi çevir" loading={online.sentenceLoading} onPress={() => translate('sentence', sentence)} />
          </View>
          <View style={{ borderTopWidth: 1, borderColor: t.line, paddingTop: 10, gap: 8 }}>
            <Text style={{ color: t.sub }}>Cümlenin altını çiz</Text>
            <Text style={{ color: t.text, fontStyle: 'italic' }}>{note?.sentence || sentence}</Text>
            {!!note?.note && <Text style={{ color: t.text }}>Not: {note.note}</Text>}
            <Dots t={t} selected={note?.color} onPick={(color) => onNote(color, note?.note || '')} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Button t={t} small ghost icon="edit-3" label={note?.note ? 'Notu düzenle' : 'Not ekle'} onPress={() => setNoting(true)} />
              {note && <Button t={t} small ghost icon="trash-2" label="Çizgiyi sil" onPress={() => onRemoveNote(note.id)} />}
            </View>
          </View>
        </ScrollView>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
      {noting && (
        <NoteCard t={t} prefs={prefs} quote={note?.sentence || sentence} note={note?.note} color={note?.color} onClose={() => setNoting(false)}
          onSave={(color, value) => { onNote(color, value); setNoting(false); }} />
      )}
    </Modal>
  );
}

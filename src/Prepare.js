// Okumadan önce: kitapta sık geçen ve henüz bilinmeyen 20 kelime
import { useEffect, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { sentences } from './book';
import { levelFor, lookup } from './dict';
import { lookupJa, segmentJa } from './ja';
import { eu, levelForEu } from './eu';
import { clean, splitWords } from './eu/core';
import { EU, speechOf } from './lang';
import { pickWords, shorten } from './practice';
import NightFilter from './NightFilter';
import { Button, Busy, Card, Empty, IconButton, SERIF, Title } from './ui';

const split = (lang) => (p) => (lang === 'ja'
  ? segmentJa(p).filter((x) => x.word).map((x) => ({ text: x.text, base: x.base }))
  : splitWords(p, lang).filter((x) => x.word).map((x) => ({ text: lang === 'en' ? x.text : lang === 'de' ? clean(x.text).toLowerCase() : clean(x.text) })));

const info = (lang) => (form, base) => {
  if (lang === 'ja') {
    const e = lookupJa(form, base).entries[0];
    if (!e || (e.word.length < 2 && !/[㐀-鿿]/.test(e.word))) return null;
    return { word: e.word, meaning: e.tr || e.meanings[0]?.text, reading: e.reading, level: e.level, hard: !['N5', 'N4'].includes(e.level) };
  }
  if (form.length < 3) return null;
  if (EU.includes(lang)) {
    const e = eu(lang).lookup(form)[0];
    const level = levelForEu(lang, form);
    return e && { word: e.word, meaning: e.tr, level, hard: !['A1', 'A2'].includes(level) };
  }
  const all = lookup(form);
  // "found" gibi biçimlerin kökü kolaysa (find) kelime atlanır
  if (all.slice(1).some((x) => ['A1', 'A2'].includes(levelFor(x.word)))) return null;
  const e = all[0];
  const level = levelFor(form);
  return e && { word: e.word, meaning: e.tr.slice(0, 3).join(', '), level, hard: !['A1', 'A2'].includes(level) };
};

export default function Prepare({ t, prefs, book, lang, saved, known, onAdd, onKnow, onClose }) {
  const insets = useSafeAreaInsets();
  const [list, setList] = useState(null);
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false);
  const [added, setAdded] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      const skip = new Set([...saved, ...known].filter((s) => (s.lang || 'en') === lang).flatMap((s) => [s.word, s.form]));
      setList(pickWords(book.paragraphs.slice(0, 4000), split(lang), info(lang), skip));
    }, 120);
    return () => clearTimeout(timer);
  }, []);

  const card = list?.[at];
  const sentence = card && shorten(card.sentence, card.form, sentences);
  const next = (learn) => {
    const { count, ...entry } = card;
    const full = { ...entry, sentence, ...(lang !== 'en' && { lang }) };
    if (learn) { onAdd(full); setAdded((n) => n + 1); } else onKnow(full);
    setShown(false);
    setAt((n) => n + 1);
  };

  if (!list) return <Busy t={t} label="Kelimeler seçiliyor…" />;
  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: 1, borderColor: t.line }}>
          <IconButton t={t} icon="arrow-left" name="Geri" onPress={onClose} />
          <Title t={t}>Okumadan önce</Title>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
          {!card ? (
            <Empty t={t} icon="check-circle" title={list.length ? 'Hazırsın' : 'Yeni kelime bulunamadı'}>
              {list.length ? `${added} kelime tekrar kartlarına eklendi.` : 'Bu kitapta sık geçen ve bilmediğin kelime kalmamış görünüyor.'}
            </Empty>
          ) : (
            <>
              <Text style={{ color: t.sub }}>{at + 1} / {list.length} · kitapta {card.count} kez geçiyor</Text>
              <Card t={t} style={{ gap: 14, minHeight: 260, justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ color: t.text, fontSize: 34, fontWeight: '700', fontFamily: SERIF }}>{card.word}</Text>
                <Text style={{ color: t.sub, fontStyle: 'italic', textAlign: 'center' }}>{sentence}</Text>
                {shown && !!card.reading && <Text style={{ color: t.text, fontSize: 22 }}>{card.reading}</Text>}
                {shown && <Text style={{ color: t.accent, fontSize: 20, textAlign: 'center' }}>{card.meaning}</Text>}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button t={t} small ghost icon="volume-2" label="Dinle" onPress={() => Speech.speak(card.reading || card.word, { language: speechOf(lang) })} />
                  {!shown && <Button t={t} small ghost icon="eye" label="Anlamı göster" onPress={() => setShown(true)} />}
                </View>
              </Card>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button t={t} ghost flex={1} icon="check" label="Biliyorum" onPress={() => next(false)} />
                <Button t={t} flex={1} icon="plus" label="Karta ekle" onPress={() => next(true)} />
              </View>
            </>
          )}
        </ScrollView>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </Modal>
  );
}

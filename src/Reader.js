import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { analyze } from './dict';
import { LEVELS } from './level';
import NightFilter, { FILTERS } from './NightFilter';
import { paginate } from './parse';
import { normalize } from './lemma';
import { Button, Card } from './ui';

const WORD = /([A-Za-zÀ-ÿ]+(?:['’-][A-Za-zÀ-ÿ]+)*)/;

const sentenceAt = (text, offset) => {
  let pos = 0;
  for (const s of text.match(/[^.!?]+[.!?]*["”’']?\s*|[.!?]+\s*/g) || [text]) {
    pos += s.length;
    if (offset < pos) return s.trim();
  }
  return text;
};

const Paragraph = memo(function Paragraph({ text, t, size, learning, known, start, onWord, onLong }) {
  let offset = 0;
  return (
    <Text style={{ color: t.text, fontSize: size, lineHeight: size * 1.65, marginBottom: 14 }}>
      {text.split(WORD).map((part, i) => {
        const at = offset;
        offset += part.length;
        if (i % 2 === 0) return part;
        const w = normalize(part);
        // Öğrenilen: renkli ve altı çizili. Bilinen: yalnızca ince alt çizgi
        const style = start === at ? { backgroundColor: t.mark }
          : learning.has(w) ? { textDecorationLine: 'underline', color: t.accent }
          : known.has(w) ? { textDecorationLine: 'underline' } : undefined;
        const pick = () => ({ word: part, sentence: sentenceAt(text, at), text, at });
        return (
          <Text key={i} suppressHighlighting={false} onPress={() => onWord(pick())} onLongPress={() => onLong(pick())} style={style}>{part}</Text>
        );
      })}
    </Text>
  );
});

// Cümlenin paragraf içindeki başlangıcı (kalıp araması cümle içi konum ister)
const offsetIn = ({ text, sentence, at }) => at - Math.max(0, text.lastIndexOf(sentence, at));

export default function Reader({ t, book, startPage, size, onSize, onPage, onBack, saved, known, filter, onFilter, onWord }) {
  const pages = useMemo(() => paginate(book.paragraphs), [book]);
  const [page, setPage] = useState(Math.min(startPage, pages.length - 1));
  const scroll = useRef(null);
  const learning = useMemo(() => new Set(saved.flatMap((s) => [s.word, s.form])), [saved]);
  const knownSet = useMemo(() => new Set(known.flatMap((s) => [s.word, s.form])), [known]);
  const [start, setStart] = useState(null); // çoklu seçimin ilk kelimesi
  const [stats, setStats] = useState(null);
  const startRef = useRef(null);
  startRef.current = start;

  const tap = useCallback((x) => {
    const first = startRef.current;
    setStart(null);
    if (first && first.text === x.text && first.at !== x.at) {
      const [a, b] = first.at < x.at ? [first, x] : [x, first];
      const phrase = x.text.slice(a.at, b.at + b.word.length);
      if (phrase.length <= 80) { onWord({ word: phrase, sentence: a.sentence, phrase: true }); return; }
    }
    onWord({ word: x.word, sentence: x.sentence, offset: offsetIn(x) });
  }, [onWord]);
  const go = (n) => { setStart(null); setPage(n); onPage(n); scroll.current?.scrollTo({ y: 0, animated: false }); };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderBottomWidth: 1, borderColor: t.line }}>
        <Button t={t} small ghost label="‹ Kitaplar" onPress={onBack} />
        <Text numberOfLines={1} style={{ flex: 1, color: t.sub }}>{book.title}</Text>
        <Button t={t} small ghost label="A−" onPress={() => onSize(Math.max(14, size - 2))} />
        <Button t={t} small ghost label="A+" onPress={() => onSize(Math.min(30, size + 2))} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 10, paddingTop: 8 }}>
        <Button t={t} small ghost={!filter} label={`👁 Göz filtresi: ${FILTERS[filter][0]}`} onPress={() => onFilter((filter + 1) % FILTERS.length)} />
        <Button t={t} small ghost label="📊 Zorluk" onPress={() => setStats(analyze(book.paragraphs))} />
      </View>
      {start && <Text style={{ color: t.accent, paddingHorizontal: 12, paddingTop: 8 }}>“{start.word}” seçildi. Kalıbın son kelimesine dokun.</Text>}
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 20 }}>
        {pages[page].map((p, i) => <Paragraph key={`${page}-${i}`} text={p} t={t} size={size} learning={learning} known={knownSet}
          start={start?.text === p ? start.at : null} onWord={tap} onLong={setStart} />)}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderTopWidth: 1, borderColor: t.line }}>
        <Button t={t} small ghost label="‹ Önceki" disabled={page === 0} onPress={() => go(page - 1)} />
        <Text style={{ color: t.sub }}>{page + 1} / {pages.length}</Text>
        <Button t={t} small ghost label="Sonraki ›" disabled={page === pages.length - 1} onPress={() => go(page + 1)} />
      </View>
      {stats && (
        <Modal transparent animationType="fade" onRequestClose={() => setStats(null)}>
          <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.4)' }}>
            <Card t={t} style={{ gap: 8 }}>
              <Text style={{ color: t.text, fontSize: 20, fontWeight: '700' }}>Tahmini seviye: {stats.level}</Text>
              <Text style={{ color: t.sub }}>{stats.unique} farklı kelime biçimi. Yalnızca kelimelere bakan yaklaşık bir ölçümdür.</Text>
              {[...LEVELS, '?'].map((l) => (
                <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ width: 70, color: t.text }}>{l === '?' ? 'Liste dışı' : l}</Text>
                  <View style={{ flex: 1, height: 10 }}><View style={{ width: `${stats.percent[l]}%`, height: 10, borderRadius: 5, backgroundColor: t.accent }} /></View>
                  <Text style={{ width: 42, textAlign: 'right', color: t.sub }}>%{stats.percent[l]}</Text>
                </View>
              ))}
              <Button t={t} label="Kapat" onPress={() => setStats(null)} />
            </Card>
          </View>
          <NightFilter level={filter} />
        </Modal>
      )}
    </View>
  );
}

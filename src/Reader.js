import { memo, useMemo, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { paginate } from './parse';
import { normalize } from './lemma';
import { Button } from './ui';

const WORD = /([A-Za-zÀ-ÿ]+(?:['’-][A-Za-zÀ-ÿ]+)*)/;

const sentenceAt = (text, offset) => {
  let pos = 0;
  for (const s of text.match(/[^.!?]+[.!?]*["”’']?\s*|[.!?]+\s*/g) || [text]) {
    pos += s.length;
    if (offset < pos) return s.trim();
  }
  return text;
};

const Paragraph = memo(function Paragraph({ text, t, size, marked, onWord }) {
  let offset = 0;
  return (
    <Text style={{ color: t.text, fontSize: size, lineHeight: size * 1.65, marginBottom: 14 }}>
      {text.split(WORD).map((part, i) => {
        const at = offset;
        offset += part.length;
        if (i % 2 === 0) return part;
        return (
          <Text key={i} suppressHighlighting={false} onPress={() => onWord({ word: part, sentence: sentenceAt(text, at) })}
            style={marked.has(normalize(part)) ? { backgroundColor: t.mark } : undefined}>{part}</Text>
        );
      })}
    </Text>
  );
});

export default function Reader({ t, book, startPage, size, onSize, onPage, onBack, saved, onWord }) {
  const pages = useMemo(() => paginate(book.paragraphs), [book]);
  const [page, setPage] = useState(Math.min(startPage, pages.length - 1));
  const scroll = useRef(null);
  const marked = useMemo(() => new Set(saved.flatMap((s) => [s.word, s.form])), [saved]);
  const go = (n) => { setPage(n); onPage(n); scroll.current?.scrollTo({ y: 0, animated: false }); };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderBottomWidth: 1, borderColor: t.line }}>
        <Button t={t} small ghost label="‹ Kitaplar" onPress={onBack} />
        <Text numberOfLines={1} style={{ flex: 1, color: t.sub }}>{book.title}</Text>
        <Button t={t} small ghost label="A−" onPress={() => onSize(Math.max(14, size - 2))} />
        <Button t={t} small ghost label="A+" onPress={() => onSize(Math.min(30, size + 2))} />
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 20 }}>
        {pages[page].map((p, i) => <Paragraph key={`${page}-${i}`} text={p} t={t} size={size} marked={marked} onWord={onWord} />)}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderTopWidth: 1, borderColor: t.line }}>
        <Button t={t} small ghost label="‹ Önceki" disabled={page === 0} onPress={() => go(page - 1)} />
        <Text style={{ color: t.sub }}>{page + 1} / {pages.length}</Text>
        <Button t={t} small ghost label="Sonraki ›" disabled={page === pages.length - 1} onPress={() => go(page + 1)} />
      </View>
    </View>
  );
}

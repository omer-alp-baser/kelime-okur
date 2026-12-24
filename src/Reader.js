import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, Text, TextInput, View, useWindowDimensions, Pressable } from 'react-native';
import { analyze } from './dict';
import { analyzeJa, segmentJa } from './ja';
import { isJapanese, JLPT } from './ja/segment';
import { LEVELS } from './level';
import { normalize } from './lemma';
import { analyzeBookEu } from './eu';
import { clean, detectLanguage, splitWords } from './eu/core';
import { EU, LANGS } from './lang';
import { capacityFor, chapters, layoutPages, pageOf, positionOf, searchBook, sentences } from './book';
import { FONTS, highlightColor } from './theme';
import Settings from './Settings';
import { Button, Choice, Sheet } from './ui';

const sentenceAt = (text, offset) => {
  let pos = 0;
  for (const s of sentences(text)) {
    pos += s.length;
    if (offset < pos) return s.trim();
  }
  return text;
};

// Cümlenin parça içindeki başlangıcı (kalıp araması cümle içi konum ister)
const offsetIn = ({ text, sentence, at }) => at - Math.max(0, text.lastIndexOf(sentence, at));

const Paragraph = memo(function Paragraph({ piece, lang, t, prefs, learning, known, marks, start, onWord, onLong }) {
  const { text, i: paragraph } = piece;
  const ranges = marks.filter((m) => m.p === paragraph).map((m) => {
    const from = text.indexOf(m.sentence);
    return from < 0 ? null : [from, from + m.sentence.length, highlightColor(t, m.color)];
  }).filter(Boolean);
  const background = (at) => ranges.find(([a, b]) => at >= a && at < b)?.[2];
  // Parçalar: Japoncada sözlükle, diğer dillerde boşluk ve noktalamayla ayrılır
  const japanese = lang === 'ja';
  const parts = japanese
    ? segmentJa(text).map((x) => ({ text: x.text, at: x.at, word: x.word, base: x.base }))
    : splitWords(text, lang);
  return (
    <Text style={{ color: t.text, fontSize: prefs.size, lineHeight: prefs.size * prefs.line, fontFamily: FONTS[prefs.font], textAlign: prefs.align, marginBottom: 14 }}>
      {parts.map(({ text: part, at, word, base }, i) => {
        const color = background(at);
        if (!word) return color ? <Text key={i} style={{ backgroundColor: color }}>{part}</Text> : part;
        const w = japanese ? part : lang === 'en' ? normalize(part) : clean(part);
        // Öğrenilen: renkli ve altı çizili. Bilinen: yalnızca ince alt çizgi
        const style = [
          color && { backgroundColor: color },
          start === at ? { backgroundColor: t.mark }
            : learning.has(w) || learning.has(base) ? { textDecorationLine: 'underline', color: t.accent }
            : known.has(w) || known.has(base) ? { textDecorationLine: 'underline' } : null,
        ];
        const pick = () => ({ word: part, base, sentence: sentenceAt(text, at), text, at, paragraph });
        return <Text key={i} suppressHighlighting={false} onPress={() => onWord(pick())} onLongPress={() => onLong(pick())} style={style}>{part}</Text>;
      })}
    </Text>
  );
});

export default function Reader({ t, prefs, onPrefs, book, position, onPosition, bookmarks, onBookmarks, notes, onRemoveNote, saved, known, onBack, onWord }) {
  const { width, height } = useWindowDimensions();
  const paged = prefs.mode === 'page';
  const detected = useMemo(() => (isJapanese(book.paragraphs) ? 'ja' : detectLanguage(book.paragraphs)), [book]);
  const lang = prefs.langs?.[book.id] || detected;
  const japanese = lang === 'ja';
  const capacity = paged ? capacityFor(width, height, prefs, japanese) : japanese ? 700 : 1800;
  const pages = useMemo(() => layoutPages(book.paragraphs, capacity), [book, capacity]);
  const anchor = useRef(position);
  const [page, setPage] = useState(() => pageOf(pages, position));
  const [start, setStart] = useState(null); // çoklu seçimin ilk kelimesi
  const [panel, setPanel] = useState(null); // 'settings' | 'go' | 'search' | 'stats'
  const [query, setQuery] = useState('');
  const [jumps, setJumps] = useState(0);
  const list = useRef(null);
  // Ayar değişip sayfalar yeniden dizilince aynı yerde kal
  const [laid, setLaid] = useState(pages);
  if (laid !== pages) { setLaid(pages); setPage(pageOf(pages, anchor.current)); }
  const startRef = useRef(null);
  startRef.current = start;

  const learning = useMemo(() => new Set(saved.filter((s) => (s.lang || 'en') === lang).flatMap((s) => [s.word, s.form])), [saved, lang]);
  const knownSet = useMemo(() => new Set(known.filter((s) => (s.lang || 'en') === lang).flatMap((s) => [s.word, s.form])), [known, lang]);
  const marks = useMemo(() => notes.filter((n) => n.bookId === book.id), [notes, book.id]);
  const current = Math.min(page, pages.length - 1);
  const marked = bookmarks.filter((p) => pageOf(pages, p) === current);

  // Görünen sayfa değiştiğinde konumu kaydet. FlatList bu işlevin sabit kalmasını ister.
  const live = useRef({});
  live.current = { pages, onPosition };
  const show = useCallback((n) => {
    const { pages: all, onPosition: save } = live.current;
    if (!all[n]) return;
    setPage(n);
    // Kayıtlı konum zaten bu sayfadaysa değiştirme
    if (pageOf(all, anchor.current) === n) return;
    anchor.current = positionOf(all[n][0].i, all[n][0].from);
    save(anchor.current);
  }, []);
  const onViewable = useRef(({ viewableItems }) => { if (viewableItems[0]) show(viewableItems[0].index); }).current;
  const viewability = useRef({ itemVisiblePercentThreshold: 1 }).current;

  const go = (n) => {
    setStart(null);
    list.current?.scrollToIndex({ index: n, animated: paged });
    show(n);
  };
  // Uzak bir paragrafa atla: listeyi o sayfadan yeniden kur
  const jump = (p) => {
    anchor.current = p;
    onPosition(p);
    setPage(pageOf(pages, p));
    setJumps((j) => j + 1);
    setPanel(null);
  };

  const tap = useCallback((x) => {
    const first = startRef.current;
    setStart(null);
    if (first && first.text === x.text && first.at !== x.at) {
      const [a, b] = first.at < x.at ? [first, x] : [x, first];
      const phrase = x.text.slice(a.at, b.at + b.word.length);
      if (phrase.length <= 80) { onWord({ word: phrase, sentence: a.sentence, phrase: true, paragraph: x.paragraph, lang }); return; }
    }
    onWord({ word: x.word, base: x.base, sentence: x.sentence, offset: offsetIn(x), paragraph: x.paragraph, lang });
  }, [onWord, lang]);

  const content = (items) => items.map((piece, i) => (
    <Paragraph key={`${piece.i}-${i}`} piece={piece} lang={lang} t={t} prefs={prefs} learning={learning} known={knownSet} marks={marks}
      start={start?.text === piece.text ? start.at : null} onWord={tap} onLong={setStart} />
  ));

  const stats = panel === 'stats' ? (japanese ? analyzeJa(book.paragraphs) : EU.includes(lang) ? analyzeBookEu(lang, book.paragraphs) : analyze(book.paragraphs)) : null;
  const results = panel === 'search' ? searchBook(book.paragraphs, query) : [];
  const row = (key, text, onPress, extra) => (
    <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable style={{ flex: 1, paddingVertical: 8 }} onPress={onPress}><Text style={{ color: t.text, fontSize: 15 }}>{text}</Text></Pressable>
      {extra}
    </View>
  );
  const heading = (text) => <Text style={{ color: t.sub, fontWeight: '700' }}>{text}</Text>;

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderBottomWidth: 1, borderColor: t.line }}>
        <Button t={t} small ghost label="‹" onPress={onBack} />
        <Text numberOfLines={1} style={{ flex: 1, color: t.sub }}>{book.title}</Text>
        <Button t={t} small ghost={!marked.length} label="🔖" onPress={() => onBookmarks(marked.length ? bookmarks.filter((p) => !marked.includes(p)) : [...bookmarks, positionOf(pages[current][0].i, pages[current][0].from)])} />
        <Button t={t} small ghost label="🔍" onPress={() => setPanel('search')} />
        <Button t={t} small ghost label="☰" onPress={() => setPanel('go')} />
        <Button t={t} small ghost label="Aa" onPress={() => setPanel('settings')} />
      </View>
      {start && <Text style={{ color: t.accent, paddingHorizontal: 12, paddingTop: 8 }}>“{start.word}” seçildi. Kalıbın son kelimesine dokun.</Text>}
      <FlatList
        key={`${prefs.mode}-${capacity}-${width}-${jumps}`}
        ref={list}
        data={pages}
        extraData={[t, prefs, saved, known, notes, start, lang]}
        horizontal={paged}
        pagingEnabled={paged}
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={current}
        initialNumToRender={1}
        windowSize={3}
        getItemLayout={paged ? (_, i) => ({ length: width, offset: width * i, index: i }) : undefined}
        onScrollToIndexFailed={({ index, averageItemLength }) => {
          list.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
          setTimeout(() => list.current?.scrollToIndex({ index, animated: false }), 100);
        }}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={viewability}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item }) => (paged
          ? <ScrollView style={{ width }} contentContainerStyle={{ padding: prefs.margin }}>{content(item)}</ScrollView>
          : <View style={{ paddingHorizontal: prefs.margin, paddingTop: 6 }}>{content(item)}</View>)}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 8, borderTopWidth: 1, borderColor: t.line }}>
        <Button t={t} small ghost label="‹ Önceki" disabled={current === 0} onPress={() => go(current - 1)} />
        <Text style={{ color: t.sub }}>{current + 1} / {pages.length}</Text>
        <Button t={t} small ghost label="Sonraki ›" disabled={current === pages.length - 1} onPress={() => go(current + 1)} />
      </View>

      {panel === 'settings' && <Settings t={t} prefs={prefs} onChange={onPrefs} onClose={() => setPanel(null)} />}
      {panel === 'search' && (
        <Sheet t={t} prefs={prefs} title="Kitapta ara" onClose={() => setPanel(null)}>
          <TextInput value={query} onChangeText={setQuery} autoFocus placeholder="Kelime veya karakter adı" placeholderTextColor={t.sub}
            style={{ borderWidth: 1, borderColor: t.line, borderRadius: 10, padding: 10, color: t.text }} />
          {query.trim().length > 1 && <Text style={{ color: t.sub }}>{results.length === 100 ? 'İlk 100 sonuç' : `${results.length} sonuç`}</Text>}
          {results.map((r) => row(r.i, r.snippet, () => jump(positionOf(r.i, r.at))))}
        </Sheet>
      )}
      {panel === 'go' && (
        <Sheet t={t} prefs={prefs} title="Git" onClose={() => setPanel(null)}>
          <Button t={t} small ghost label="📊 Kitabın zorluk analizi" onPress={() => setPanel('stats')} />
          <Choice t={t} label="Kitabın dili" value={lang} options={Object.entries(LANGS).map(([v, x]) => [v, x.name])}
            onChange={(v) => onPrefs({ langs: { ...prefs.langs, [book.id]: v } })} />
          {heading(`Yer imleri (${bookmarks.length})`)}
          {[...bookmarks].sort((a, b) => a - b).map((p) => row(`b${p}`, `🔖 ${(book.paragraphs[Math.floor(p)] || '').slice(Math.round((p % 1) * 10000)).slice(0, 80)}…`, () => jump(p),
            <Button t={t} small ghost label="Sil" onPress={() => onBookmarks(bookmarks.filter((x) => x !== p))} />))}
          {heading(`Altı çizililer (${marks.length})`)}
          {marks.map((m) => row(m.id, `“${m.sentence.slice(0, 90)}”${m.note ? `\n📝 ${m.note}` : ''}`, () => jump(positionOf(m.p, (book.paragraphs[m.p] || '').indexOf(m.sentence))),
            <Button t={t} small ghost label="Sil" onPress={() => onRemoveNote(m.id)} />))}
          {chapters(book.paragraphs).length > 0 && heading('Bölümler')}
          {chapters(book.paragraphs).map((c) => row(`c${c.i}`, c.text, () => jump(c.i)))}
        </Sheet>
      )}
      {stats && (
        <Sheet t={t} prefs={prefs} title={`Tahmini seviye: ${stats.level}`} onClose={() => setPanel(null)}>
          <Text style={{ color: t.sub }}>{stats.unique} farklı kelime{stats.sampled ? ' (kitabın baş kısmından)' : ''}. Yalnızca kelimelere bakan yaklaşık bir ölçümdür.{EU.includes(lang) ? ' Seviyeler kelimenin günlük dildeki sıklığından tahmin edilir.' : ''}</Text>
          {[...(japanese ? JLPT : LEVELS), '?'].map((l) => (
            <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ width: 70, color: t.text }}>{l === '?' ? 'Liste dışı' : l}</Text>
              <View style={{ flex: 1, height: 10 }}><View style={{ width: `${stats.percent[l]}%`, height: 10, borderRadius: 5, backgroundColor: t.accent }} /></View>
              <Text style={{ width: 42, textAlign: 'right', color: t.sub }}>%{stats.percent[l]}</Text>
            </View>
          ))}
        </Sheet>
      )}
    </View>
  );
}

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, FlatList, ScrollView, Text, TextInput, View, useWindowDimensions, Pressable } from 'react-native';
import * as Speech from 'expo-speech';
import Prepare from './Prepare';
import AudioBar from './AudioBar';
import { matchSection } from './match';
import { analyze } from './dict';
import { analyzeJa, segmentJa } from './ja';
import { isJapanese, JLPT } from './ja/segment';
import { LEVELS } from './level';
import { normalize } from './lemma';
import { analyzeBookEu } from './eu';
import { clean, detectLanguage, splitWords } from './eu/core';
import { EU, LANGS, speechOf } from './lang';
import { capacityFor, chapters, layoutPages, pageOf, positionOf, searchBook, sentences } from './book';
import { FONTS, highlightColor } from './theme';
import Settings from './Settings';
import { Busy, Button, Choice, IconButton, Label, SERIF, Sheet } from './ui';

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

const Paragraph = memo(function Paragraph({ piece, lang, t, prefs, learning, known, marks, start, spoken, onWord, onLong }) {
  const { text, i: paragraph } = piece;
  const ranges = marks.filter((m) => m.p === paragraph).map((m) => {
    const from = text.indexOf(m.sentence);
    return from < 0 ? null : [from, from + m.sentence.length, highlightColor(t, m.color)];
  }).filter(Boolean);
  // Sesli okunan cümle
  if (spoken) ranges.unshift([spoken.from, spoken.to, t.soft]);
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

export default function Reader({ t, prefs, onPrefs, book, position, onPosition, bookmarks, onBookmarks, notes, onRemoveNote, saved, known, onBack, onWord, onProgress, onActivity, onAddCard, onKnow, onBook }) {
  const { width, height } = useWindowDimensions();
  const paged = prefs.mode === 'page';
  const detected = useMemo(() => (isJapanese(book.paragraphs) ? 'ja' : detectLanguage(book.paragraphs)), [book.paragraphs]);
  const lang = prefs.langs?.[book.id] || detected;
  const japanese = lang === 'ja';
  const capacity = paged ? capacityFor(width, height, prefs, japanese) : japanese ? 700 : 1800;
  const pages = useMemo(() => layoutPages(book.paragraphs, capacity), [book.paragraphs, capacity]);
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
  const progress = pages.length > 1 ? current / (pages.length - 1) : 1;
  useEffect(() => { onProgress?.(progress); }, [progress]);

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

  // Sesli okuma: ekrandaki sayfanın cümleleri sırayla okunur, bitince sayfa çevrilir
  const [reading, setReading] = useState(null); // { page, index }
  const [rate, setRate] = useState(1);
  const lines = useMemo(() => {
    if (!reading) return [];
    return (pages[reading.page] || []).flatMap((piece) => {
      let at = 0;
      return sentences(piece.text).map((s) => { const from = at; at += s.length; return { text: piece.text, from, to: at, say: s.trim() }; }).filter((x) => x.say);
    });
  }, [pages, reading?.page, !reading]);
  const line = reading ? lines[reading.index] : null;
  const session = useRef(0);
  useEffect(() => {
    if (!reading) return undefined;
    const id = ++session.current;
    const advance = () => {
      if (id !== session.current) return;
      if (reading.index + 1 < lines.length) setReading({ page: reading.page, index: reading.index + 1 });
      else if (reading.page + 1 < pages.length) {
        list.current?.scrollToIndex({ index: reading.page + 1, animated: false });
        show(reading.page + 1);
        setReading({ page: reading.page + 1, index: 0 });
      } else setReading(null);
    };
    if (!line) { advance(); return undefined; }
    Speech.speak(line.say, { language: speechOf(lang), rate, onDone: advance, onError: (e) => {
        if (id !== session.current) return;
        console.log('Seslendirme hatası:', String(e?.message || e));
        setReading(null);
        Alert.alert('Seslendirme yapılamadı', 'Telefon ayarlarında "Metin okuma" bölümünden bu dilin ses paketini indirip tekrar dene.');
      } });
    return () => { session.current++; Speech.stop(); };
  }, [reading, rate]);
  const [listening, setListening] = useState(null); // indirilen sesli kitabın başlayacağı yer
  const human = !!book.audioReady && book.voice !== 'tts';
  const hush = () => setReading(null);

  // Okuma süresi: son iki dakikada sayfaya dokunulduysa ya da sesli okunuyorsa sayılır
  const touched = useRef(Date.now());
  const speaking = useRef(false);
  speaking.current = !!reading || !!listening;
  useEffect(() => {
    const timer = setInterval(() => {
      if (AppState.currentState === 'active' && (speaking.current || Date.now() - touched.current < 120000)) onActivity?.({ seconds: 15 });
    }, 15000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => { touched.current = Date.now(); }, [current]);

  const go = (n) => {
    setStart(null);
    hush();
    list.current?.scrollToIndex({ index: n, animated: paged });
    show(n);
  };
  // Uzak bir paragrafa atla: listeyi o sayfadan yeniden kur
  const jump = (p) => {
    hush();
    anchor.current = p;
    onPosition(p);
    setPage(pageOf(pages, p));
    setJumps((j) => j + 1);
    setPanel(null);
  };

  const tap = useCallback((x) => {
    setReading(null);
    touched.current = Date.now();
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
      start={start?.text === piece.text ? start.at : null} spoken={line?.text === piece.text ? line : null} onWord={tap} onLong={setStart} />
  ));

  // Okunan bölümün sesinden başlanır; aynı bölümde kalındıysa kalınan saniyeden
  const listen = () => {
    const piece = pages[current][pages[current].length - 1];
    const { index, exact } = matchSection(book.audio.sections, contents, book.paragraphs, piece.i);
    const last = book.audioAt;
    const near = last && (exact ? last.index === index : Math.abs(last.index - index) <= 1);
    setListening(near ? { index: last.index, time: last.time } : { index, time: 0 });
  };

  // Analiz uzun sürebilir: önce yükleniyor penceresi çizilir, sonra hesaplanır
  const [stats, setStats] = useState(null);
  useEffect(() => {
    if (panel !== 'stats') { setStats(null); return undefined; }
    const timer = setTimeout(() => setStats(japanese ? analyzeJa(book.paragraphs) : EU.includes(lang) ? analyzeBookEu(lang, book.paragraphs) : analyze(book.paragraphs)), 120);
    return () => clearTimeout(timer);
  }, [panel, lang]);
  const contents = useMemo(() => chapters(book.paragraphs), [book.paragraphs]);
  const results = panel === 'search' ? searchBook(book.paragraphs, query) : [];
  const row = (key, text, onPress, extra) => (
    <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable style={{ flex: 1, paddingVertical: 8 }} onPress={onPress}><Text style={{ color: t.text, fontSize: 15 }}>{text}</Text></Pressable>
      {extra}
    </View>
  );
  const heading = (icon, text) => <Label t={t} icon={icon}>{text}</Label>;

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: t.line }}>
        <IconButton t={t} size={38} icon="arrow-left" name="Geri" onPress={onBack} />
        <Text numberOfLines={1} style={{ flex: 1, color: t.text, fontFamily: SERIF, fontSize: 15 }}>{book.title}</Text>
        <IconButton t={t} size={38} icon="bookmark" name="Yer imi" active={!!marked.length} onPress={() => onBookmarks(marked.length ? bookmarks.filter((p) => !marked.includes(p)) : [...bookmarks, positionOf(pages[current][0].i, pages[current][0].from)])} />
        <IconButton t={t} size={38} icon="search" name="Kitapta ara" onPress={() => setPanel('search')} />
        <IconButton t={t} size={38} icon="list" name="İçindekiler" onPress={() => setPanel('go')} />
        <IconButton t={t} size={38} text="Aa" name="Görünüm" onPress={() => setPanel('settings')} />
      </View>
      {start && <Text style={{ color: t.accent, paddingHorizontal: 12, paddingTop: 8 }}>“{start.word}” seçildi. Kalıbın son kelimesine dokun.</Text>}
      <FlatList
        key={`${prefs.mode}-${capacity}-${width}-${jumps}`}
        ref={list}
        data={pages}
        extraData={[t, prefs, saved, known, notes, start, lang, line]}
        onScrollBeginDrag={() => { touched.current = Date.now(); if (paged) hush(); }}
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
      {listening && human && (
        <AudioBar t={t} book={book} from={listening} onSave={(audioAt) => onBook({ audioAt })} onRobot={() => { setListening(null); onBook({ voice: 'tts' }); }} />
      )}
      {reading && (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 6 }}>
          {[[0.7, 'Yavaş'], [1, 'Normal'], [1.25, 'Hızlı']].map(([v, name]) => <Button key={v} t={t} small ghost={rate !== v} label={name} onPress={() => setRate(v)} />)}
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 1, borderColor: t.line }}>
        <IconButton t={t} icon="chevron-left" name="Önceki" disabled={current === 0} onPress={() => go(current - 1)} />
        <View style={{ flex: 1, alignItems: 'center', gap: 5 }}>
          <View style={{ alignSelf: 'stretch', height: 4, borderRadius: 2, backgroundColor: t.line }}>
            <View style={{ height: 4, borderRadius: 2, width: `${progress * 100}%`, backgroundColor: t.accent }} />
          </View>
          <Text style={{ color: t.sub, fontSize: 13 }}>{current + 1} / {pages.length}</Text>
        </View>
        <IconButton t={t} icon={reading || listening ? 'pause' : 'play'} name={reading || listening ? 'Durdur' : 'Sesli oku'} active={!!reading || !!listening}
          onPress={() => (human ? (listening ? setListening(null) : listen()) : reading ? hush() : setReading({ page: current, index: 0 }))} />
        <IconButton t={t} icon="chevron-right" name="Sonraki" disabled={current === pages.length - 1} onPress={() => go(current + 1)} />
      </View>

      {panel === 'prepare' && <Prepare t={t} prefs={prefs} book={book} lang={lang} saved={saved} known={known} onAdd={onAddCard} onKnow={onKnow} onClose={() => setPanel(null)} />}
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
          <Button t={t} small icon="layers" label="Okumadan önce 20 kelime" onPress={() => { hush(); setPanel('prepare'); }} />
          <Button t={t} small ghost icon="bar-chart-2" label="Kitabın zorluk analizi" onPress={() => setPanel('stats')} />
          <Choice t={t} label="Kitabın dili" icon="globe" value={lang} options={Object.entries(LANGS).map(([v, x]) => [v, x.name])}
            onChange={(v) => onPrefs({ langs: { ...prefs.langs, [book.id]: v } })} />
          {heading('bookmark', `Yer imleri (${bookmarks.length})`)}
          {[...bookmarks].sort((a, b) => a - b).map((p) => row(`b${p}`, `${(book.paragraphs[Math.floor(p)] || '').slice(Math.round((p % 1) * 10000)).slice(0, 80)}…`, () => jump(p),
            <IconButton t={t} size={36} icon="trash-2" name="Sil" onPress={() => onBookmarks(bookmarks.filter((x) => x !== p))} />))}
          {heading('edit-3', `Altı çizililer (${marks.length})`)}
          {marks.map((m) => row(m.id, `“${m.sentence.slice(0, 90)}”${m.note ? `\nNot: ${m.note}` : ''}`, () => jump(positionOf(m.p, (book.paragraphs[m.p] || '').indexOf(m.sentence))),
            <IconButton t={t} size={36} icon="trash-2" name="Sil" onPress={() => onRemoveNote(m.id)} />))}
          {contents.length > 0 && heading('list', 'Bölümler')}
          {contents.map((c) => row(`c${c.i}`, c.text, () => jump(c.i)))}
        </Sheet>
      )}
      {panel === 'stats' && !stats && <Busy t={t} label="Seviye belirleniyor…" hint="Uzun kitaplarda birkaç saniye sürebilir." />}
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

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, FlatList, ScrollView, Text, TextInput, View, useWindowDimensions, Pressable } from 'react-native';
import * as Speech from 'expo-speech';
import Prepare from './Prepare';
import AudioBar from './AudioBar';
import { addAnchor, addAuto, anchorPosition, followPosition, matchSection, sectionRange, syncWindow } from './match';
import { align, bookIndex, heardWords } from './align';
import { downloadModel, listen as transcribe, modelReady, release } from './autosync';
import AutoSyncModal from './AutoSyncModal';
import { MarkMenu, NoteCard } from './Highlight';
import { markRange, wordBounds } from './marks';
import { offsetAt } from './textpos';
import { audioUri } from './storage';
import { daysLeft, duration, minutesLeft } from './pace';
import { findNames } from './names';
import { week } from './stats';
import { analyze } from './dict';
import { analyzeJa, segmentJa } from './ja';
import { isJapanese, JLPT } from './ja/segment';
import { LEVELS } from './level';
import { normalize } from './lemma';
import { analyzeBookEu, eu } from './eu';
import { clean, detectLanguage, splitWords } from './eu/core';
import { EU, LANGS, speechOf } from './lang';
import MiniTour from './MiniTour';
import { shuffle } from './practice';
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

const REPEATS = { off: 'Tekrar: Kapalı', line: 'Tekrar: Cümle', chapter: 'Tekrar: Bölüm' };

// Sayfadaki cümleler: hangi parçada ve paragrafta oldukları ile birlikte
const linesOf = (page = []) => page.flatMap((piece) => {
  let at = 0;
  return sentences(piece.text).map((s) => { const from = at; at += s.length; return { text: piece.text, p: piece.i, from, to: at, say: s.trim() }; }).filter((x) => x.say);
});

// Cümlenin parça içindeki başlangıcı (kalıp araması cümle içi konum ister)
const offsetIn = ({ text, sentence, at }) => at - Math.max(0, text.lastIndexOf(sentence, at));

const Paragraph = memo(function Paragraph({ piece, lang, t, prefs, learning, known, marks, start, spoken, selected, onWord, onLong, onNoteMark }) {
  const { text, i: paragraph } = piece;
  const node = useRef(null);
  const noted = []; // notlu çizgilerin bittiği yerler
  const ranges = marks.filter((m) => m.p === paragraph).map((m) => {
    const range = markRange(m, piece);
    if (range && m.note) noted.push({ end: range[1], mark: m });
    return range && [...range, highlightColor(t, m.color)];
  }).filter(Boolean);
  // Sesli okunan cümle
  if (spoken) ranges.unshift([spoken.from, spoken.to, t.soft]);
  // Parmakla sürüklenen seçim
  if (selected) ranges.unshift([selected[0], selected[1], t.mark]);
  const background = (at) => ranges.find(([a, b]) => at >= a && at < b)?.[2];
  // Parçalar: Japoncada sözlükle, diğer dillerde boşluk ve noktalamayla ayrılır
  const japanese = lang === 'ja';
  const parts = japanese
    ? segmentJa(text).map((x) => ({ text: x.text, at: x.at, word: x.word, base: x.base }))
    : splitWords(text, lang);
  // Not işaretleri metne eklendiği için dokunma konumu hesaplanırken bunlar düşülür
  const icons = [];
  const withIcons = (element, end, i) => {
    const here = noted.filter((n) => !n.done && end >= n.end);
    if (!here.length) return element;
    return [element, ...here.map((n) => {
      n.done = true;
      icons.push(end);
      return <Text key={`n${i}-${n.mark.id}`} accessibilityLabel="Notu aç" onPress={() => onNoteMark(n.mark)} style={{ color: t.accent }}>✎</Text>;
    })];
  };
  return (
    <Text ref={node} style={{ color: t.text, fontSize: prefs.size, lineHeight: prefs.size * prefs.line, fontFamily: FONTS[prefs.font], textAlign: prefs.align, marginBottom: 14 }}>
      {parts.map(({ text: part, at, word, base }, i) => {
        const color = background(at);
        const end = at + part.length;
        if (!word) return withIcons(color ? <Text key={i} style={{ backgroundColor: color }}>{part}</Text> : part, end, i);
        const w = japanese ? part : lang === 'en' ? normalize(part) : clean(part);
        // Öğrenilen: renkli ve altı çizili. Bilinen: yalnızca ince alt çizgi
        const style = [
          color && { backgroundColor: color },
          start === at ? { backgroundColor: t.mark }
            : learning.has(w) || learning.has(base) ? { textDecorationLine: 'underline', color: t.accent }
            : known.has(w) || known.has(base) ? { textDecorationLine: 'underline' } : null,
        ];
        const pick = () => ({ word: part, base, sentence: sentenceAt(text, at), text, at, paragraph, from: piece.from || 0 });
        return withIcons(<Text key={i} suppressHighlighting={false} onPress={() => onWord(pick())} onLongPress={() => onLong({ ...pick(), node: node.current, icons })} style={style}>{part}</Text>, end, i);
      })}
    </Text>
  );
});

export default function Reader({ t, prefs, onPrefs, book, position, onPosition, bookmarks, onBookmarks, notes, onRemoveNote, onSaveNote, saved, known, onBack, onWord, onProgress, onActivity, onAddCard, onKnow, onBook, stats: days }) {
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
  const lines = useMemo(() => (reading ? linesOf(pages[reading.page]) : []), [pages, reading?.page, !reading]);
  const [repeat, setRepeat] = useState('off'); // 'off' | 'line' | 'chapter'
  const repeatRef = useRef(repeat);
  repeatRef.current = repeat;
  const contents = useMemo(() => chapters(book.paragraphs), [book.paragraphs]);
  const chapterAt = (p) => {
    if (!contents.length) return null;
    const starts = contents.map((c) => c.i);
    return { start: [...starts].reverse().find((x) => x <= p) ?? 0, end: starts.find((x) => x > p) ?? book.paragraphs.length };
  };
  // Okumayı başka sayfadaki bir cümleye taşır
  const readAt = (n, index) => {
    if (n !== reading.page) {
      list.current?.scrollToIndex({ index: n, animated: false });
      show(n);
    }
    setReading({ page: n, index });
  };
  const line = reading ? lines[reading.index] : null;
  const session = useRef(0);
  useEffect(() => {
    if (!reading) return undefined;
    const id = ++session.current;
    const advance = () => {
      if (id !== session.current) return;
      const mode = line ? repeatRef.current : 'off';
      if (mode === 'line') { setReading({ ...reading }); return; }
      const next = reading.index + 1 < lines.length ? { page: reading.page, index: reading.index + 1, p: lines[reading.index + 1].p }
        : reading.page + 1 < pages.length ? { page: reading.page + 1, index: 0, p: pages[reading.page + 1][0].i } : null;
      if (mode === 'chapter') {
        // Bölüm başlığı bulunamayan kitapta sayfa tekrar edilir
        const part = chapterAt(line.p);
        if (!next || (part ? next.p >= part.end : next.page !== reading.page)) {
          const n = part ? pageOf(pages, part.start) : reading.page;
          readAt(n, part ? Math.max(0, linesOf(pages[n]).findIndex((x) => x.p >= part.start)) : 0);
          return;
        }
      }
      if (next) readAt(next.page, next.index);
      else setReading(null);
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
  const step = (by) => {
    const index = reading.index + by;
    if (index >= 0 && index < lines.length) setReading({ page: reading.page, index });
    else if (pages[reading.page + by]) readAt(reading.page + by, by > 0 ? 0 : linesOf(pages[reading.page + by]).length - 1);
  };

  // Sesli kitapta okunan yer: bölümün süresine oranla tahmin edilir
  const [follow, setFollow] = useState(true);
  const [heard, setHeard] = useState(null); // { p, char, sentence }
  const range = useRef({});
  const clockAt = useRef({ index: 0, time: 0 }); // çalan bölüm ve saniye
  const [syncing, setSyncing] = useState(false); // "Buradan eşitle": duyulan cümleye dokunulması bekleniyor
  // Kaydın ortalama okuma hızı (harf/saniye)
  const pace = useMemo(() => (book.audio ? book.paragraphs.reduce((n, p) => n + p.length, 0) / (book.audio.sections.reduce((n, x) => n + x.seconds, 0) || 1) : 0), [book.paragraphs, book.audio]);
  const synced = useRef(book.sync);
  synced.current = book.sync;
  // Kayıttaki saniyeyi kitapta işaretler
  const mark = ({ p, char }) => {
    const sentence = sentenceAt(book.paragraphs[p] || '', char);
    setHeard((h) => (h && h.p === p && h.sentence === sentence ? h : { p, char, sentence }));
  };
  const speedOfBook = pace >= 8 && pace <= 25 ? pace : 15;

  // Otomatik eşitleme: sesin bir parçası telefonda yazıya dökülüp kitapta aranır
  const canAuto = ['en', 'de', 'fr', 'es'].includes(lang);
  const auto = canAuto && !!prefs.autoSync && !!book.audio && modelReady();
  const autoOn = useRef(false);
  autoOn.current = auto;
  const [autoText, setAutoText] = useState('');
  const busy = useRef(false);
  const tried = useRef(new Set());
  const indexed = useRef(null);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; release(); }, []);
  const autoSync = async (index, time, force) => {
    if (!autoOn.current || busy.current || AppState.currentState !== 'active') return;
    // "Şimdi dinle": yakında nokta olsa da o anki yerden dinlenir
    const span = syncWindow(force ? undefined : synced.current?.[index], time);
    const key = `${index}:${Math.floor(time / 60)}`;
    if (!span || (!force && tried.current.has(key))) return;
    busy.current = true;
    tried.current.add(key);
    setAutoText('Sesi dinleyip kitapta arıyor…');
    try {
      const segments = await transcribe(audioUri(book.id, index), span[0], span[1], lang);
      if (!alive.current) return;
      indexed.current ||= bookIndex(book.paragraphs);
      const found = align(indexed.current, heardWords(segments, span[0]));
      if (!found.length) { setAutoText('Duyulan kısım kitapta bulunamadı, ileride yeniden denenecek.'); return; }
      const list = found.reduce(addAuto, synced.current?.[index]);
      const next = { ...synced.current, [index]: list };
      synced.current = next;
      onBook({ sync: next });
      if (clockAt.current.index === index && list?.length) mark(anchorPosition(list, book.paragraphs, clockAt.current.time, speedOfBook));
      setAutoText('Eşitlendi ✓');
    } catch (e) {
      console.warn('otomatik eşitleme', e);
      setAutoText('Otomatik eşitleme çalışmadı.');
    } finally {
      busy.current = false;
    }
  };
  const startAuto = () => {
    onPrefs({ autoSync: true });
    autoOn.current = true;
    tried.current.clear();
    setAutoText('');
    autoSync(clockAt.current.index, clockAt.current.time);
  };
  const [autoOpen, setAutoOpen] = useState(false);
  const [percent, setPercent] = useState(null); // model iniyorsa yüzdesi
  const toggleAuto = () => {
    if (auto) { onPrefs({ autoSync: false }); autoOn.current = false; setAutoText(''); } else startAuto();
  };
  const download = () => {
    setPercent(0);
    setAutoText('');
    downloadModel((n) => alive.current && setPercent(n))
      .then(() => { if (alive.current) { setPercent(null); startAuto(); } })
      .catch(() => { if (alive.current) { setPercent(null); setAutoText('Model indirilemedi. İnternet bağlantını kontrol et.'); } });
  };

  const hear = ({ index, time, duration: seconds }) => {
    clockAt.current = { index, time };
    const anchors = synced.current?.[index];
    let at;
    if (anchors?.length) at = anchorPosition(anchors, book.paragraphs, time, speedOfBook);
    else {
      if (range.current.index !== index) range.current = { index, at: sectionRange(book.audio.sections, contents, book.paragraphs, index) };
      at = followPosition(range.current.at, book.paragraphs, time, seconds > 0 ? seconds : book.audio.sections[index].seconds);
    }
    mark(at);
    autoSync(index, time);
  };
  useEffect(() => { if (!listening) { setHeard(null); setSyncing(false); } }, [listening]);
  // Dokunulan kelime, o an duyulan yer olarak kaydedilir
  const sync = useRef(null);
  sync.current = !syncing ? null : (x) => {
    const { index, time } = clockAt.current;
    const text = book.paragraphs[x.paragraph] || '';
    const anchor = { time: Math.max(0, time - 1), p: x.paragraph, char: Math.max(0, text.indexOf(x.text)) + x.at };
    const next = { ...synced.current, [index]: addAnchor(synced.current?.[index], anchor) };
    synced.current = next;
    onBook({ sync: next });
    setSyncing(false);
    setFollow(true);
    setHeard({ p: anchor.p, char: anchor.char, sentence: sentenceAt(text, anchor.char) });
  };
  useEffect(() => {
    if (!heard || !follow) return;
    const n = pageOf(pages, positionOf(heard.p, heard.char));
    if (paged) {
      if (n !== current) { list.current?.scrollToIndex({ index: n, animated: true }); show(n); }
      return;
    }
    // Kaydırma modunda cümle, parçanın neresindeyse ekranın da orasına gelir
    const items = pages[n] || [];
    const size = items.reduce((sum, x) => sum + x.text.length, 0) || 1;
    let before = 0;
    for (const x of items) {
      if (x.i === heard.p && x.from + x.text.length >= heard.char) { before += Math.max(0, heard.char - x.from); break; }
      before += x.text.length;
    }
    list.current?.scrollToIndex({ index: n, viewPosition: Math.min(1, before / size), animated: true });
    show(n);
  }, [heard, follow]);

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
    setFollow(false);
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
    if (sync.current) { sync.current(x); return; }
    setReading(null);
    touched.current = Date.now();
    const first = startRef.current;
    setStart(null);
    if (first && first.text === x.text && first.at !== x.at) {
      const [a, b] = first.at < x.at ? [first, x] : [x, first];
      const phrase = x.text.slice(a.at, b.at + b.word.length);
      if (phrase.length <= 80) { onWord({ word: phrase, sentence: a.sentence, phrase: true, paragraph: x.paragraph, lang }); return; }
    }
    onWord({ word: x.word, base: x.base, sentence: x.sentence, offset: offsetIn(x), paragraph: x.paragraph, pos: x.from + x.at, lang });
  }, [onWord, lang]);

  // Kelimeye basılı tutup sürükleyince seçim uzar; bırakınca renk ve not menüsü açılır.
  // Parmak kımıldamadan kalkarsa eski davranış sürer (kalıbın son kelimesine dokunulur).
  const [drag, setDrag] = useState(null); // { key, range: [ilk, son] }
  const dragRef = useRef(null);
  const [menu, setMenu] = useState(null); // { p, at, sentence, y }
  const [noting, setNoting] = useState(null); // not penceresindeki çizgi
  const grab = useCallback((x) => {
    setStart(x);
    const range = [x.at, x.at + x.word.length];
    dragRef.current = { ...x, key: x.text, first: range, range, moved: false, job: Promise.resolve() };
    setDrag({ key: x.text, range });
  }, []);
  const move = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const { pageX, pageY } = e.nativeEvent.touches?.[0] || e.nativeEvent;
    d.y = pageY;
    d.next = [pageX, pageY];
    if (d.waiting) return;
    d.waiting = true;
    // Aynı anda tek sorgu gider; o sırada parmağın son yeri saklanır
    d.job = d.job.then(async () => {
      while (d.next) {
        const [x, y] = d.next;
        d.next = null;
        let at = await offsetAt(d.node, x, y);
        if (at < 0) continue;
        at -= d.icons.filter((i) => i < at).length;
        const [a, b] = wordBounds(d.text, at);
        const range = [Math.min(a, d.first[0]), Math.max(b, d.first[1])];
        if (range[0] === d.range[0] && range[1] === d.range[1]) continue;
        d.range = range;
        d.moved = true;
        if (dragRef.current === d) setDrag({ key: d.key, range });
      }
      d.waiting = false;
    }).catch((e) => { d.waiting = false; console.warn('seçim', e); });
  };
  const drop = () => {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    d.job.then(() => {
      setDrag(null);
      if (!d.moved) return;
      setStart(null);
      const [a, b] = d.range;
      setMenu({ p: d.paragraph, at: d.from + a, sentence: d.text.slice(a, b), y: d.y, key: d.key, range: d.range });
    });
  };
  const keep = (mark, color, note) => {
    onSaveNote({ ...mark, color, note, lang });
    setMenu(null);
    setNoting(null);
  };

  const heardIn = (piece) => {
    if (!heard || piece.i !== heard.p) return null;
    const from = piece.text.indexOf(heard.sentence);
    return from < 0 ? null : { from, to: from + heard.sentence.length };
  };
  const content = (items) => items.map((piece, i) => (
    <Paragraph key={`${piece.i}-${i}`} piece={piece} lang={lang} t={t} prefs={prefs} learning={learning} known={knownSet} marks={marks}
      start={start?.text === piece.text ? start.at : null} spoken={line?.text === piece.text ? line : heardIn(piece)} selected={drag?.key === piece.text ? drag.range : menu?.key === piece.text ? menu.range : null} onWord={tap} onLong={grab} onNoteMark={setNoting} />
  ));

  // Okunan bölümün sesinden başlanır; aynı bölümde kalındıysa kalınan saniyeden
  const listen = () => {
    setFollow(true);
    const piece = pages[current][pages[current].length - 1];
    const { index, exact } = matchSection(book.audio.sections, contents, book.paragraphs, piece.i);
    const last = book.audioAt;
    const near = last && (exact ? last.index === index : Math.abs(last.index - index) <= 1);
    setListening(near ? { index: last.index, time: last.time } : { index, time: 0 });
  };

  // Sayfa çevirerek yeni bölüme geçince biten bölümde kaydedilen kelimeler sorulur
  const chapterNo = contents.filter((c) => c.i <= pages[current][0].i).length;
  const behind = useRef({ page: current, chapter: chapterNo });
  const toured = useRef(new Set());
  const [tour, setTour] = useState(null);
  useEffect(() => {
    const was = behind.current;
    behind.current = { page: current, chapter: chapterNo };
    if (current !== was.page + 1 || was.chapter === 0 || chapterNo !== was.chapter + 1 || reading || listening || toured.current.has(was.chapter)) return;
    const text = book.paragraphs.slice(contents[was.chapter - 1].i, contents[was.chapter].i).join('\n');
    const words = shuffle(saved.filter((c) => c.sentence && text.includes(c.sentence))).slice(0, 3);
    if (words.length) { toured.current.add(was.chapter); setTour(words); }
  }, [current]);

  // Analiz uzun sürebilir: önce yükleniyor penceresi çizilir, sonra hesaplanır
  const [stats, setStats] = useState(null);
  useEffect(() => {
    if (panel !== 'stats') { setStats(null); return undefined; }
    const timer = setTimeout(() => setStats(japanese ? analyzeJa(book.paragraphs) : EU.includes(lang) ? analyzeBookEu(lang, book.paragraphs) : analyze(book.paragraphs)), 120);
    return () => clearTimeout(timer);
  }, [panel, lang]);
  // Tahmini bitirme süresi
  const left = useMemo(() => minutesLeft(book.paragraphs, positionOf(pages[current][0].i, pages[current][0].from), japanese), [book.paragraphs, pages, current, japanese]);

  // Karakter ve yer adları uzun kitapta birkaç saniye sürer
  const [names, setNames] = useState(null);
  useEffect(() => {
    if (panel !== 'names') { setNames(null); return undefined; }
    const timer = setTimeout(() => setNames(japanese ? { people: [], places: [] }
      : findNames(book.paragraphs, lang === 'de' ? (w) => !!eu('de').rankOf(w) : undefined)), 120);
    return () => clearTimeout(timer);
  }, [panel, lang]);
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
      {syncing && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingTop: 8 }}>
          <Text style={{ flex: 1, color: t.accent }}>Şu an duyduğun kelimeye dokun. Gerekirse önce sayfayı çevir.</Text>
          <Button t={t} small ghost label="Vazgeç" onPress={() => setSyncing(false)} />
        </View>
      )}
      {/* Sürüklerken gösterilmez; yazı metni parmağın altından kaydırmasın */}
      {start && !drag && <Text style={{ color: t.accent, paddingHorizontal: 12, paddingTop: 8 }}>“{start.word}” seçildi. Kalıbın son kelimesine dokun.</Text>}
      <View style={{ flex: 1 }} onTouchMove={move} onTouchEnd={drop} onTouchCancel={drop}>
      <FlatList
        key={`${prefs.mode}-${capacity}-${width}-${jumps}`}
        ref={list}
        data={pages}
        extraData={[t, prefs, saved, known, notes, start, lang, line, heard, drag, menu]}
        scrollEnabled={!drag}
        onScrollBeginDrag={() => { touched.current = Date.now(); if (paged) hush(); if (listening) setFollow(false); }}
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
          ? <ScrollView style={{ width }} contentContainerStyle={{ padding: prefs.margin }} scrollEnabled={!drag}>{content(item)}</ScrollView>
          : <View style={{ paddingHorizontal: prefs.margin, paddingTop: 6 }}>{content(item)}</View>)}
      />
      </View>
      {listening && human && (
        <AudioBar t={t} book={book} from={listening} onSave={(audioAt) => onBook({ audioAt })} onRobot={() => { setListening(null); onBook({ voice: 'tts' }); }}
          onTick={hear} small={!!prefs.audioSmall} onSmall={(audioSmall) => onPrefs({ audioSmall })} follow={follow} onFollow={() => setFollow(!follow)}
          onSync={() => { setFollow(false); setStart(null); setSyncing(true); }}
          auto={canAuto ? { on: auto, text: percent === null ? autoText : `Model indiriliyor %${percent}`, open: () => setAutoOpen(true) } : null} />
      )}
      {reading && (
        <View style={{ gap: 6, paddingVertical: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
            {[[0.7, 'Yavaş'], [1, 'Normal'], [1.25, 'Hızlı']].map(([v, name]) => <Button key={v} t={t} small ghost={rate !== v} label={name} onPress={() => setRate(v)} />)}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
            <IconButton t={t} size={36} icon="rewind" name="Önceki cümle" onPress={() => step(-1)} />
            <Button t={t} small ghost={repeat === 'off'} icon="repeat" label={REPEATS[repeat]} onPress={() => setRepeat({ off: 'line', line: 'chapter', chapter: 'off' }[repeat])} />
            <IconButton t={t} size={36} icon="fast-forward" name="Sonraki cümle" onPress={() => step(1)} />
          </View>
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 1, borderColor: t.line }}>
        <IconButton t={t} icon="chevron-left" name="Önceki" disabled={current === 0} onPress={() => go(current - 1)} />
        <View style={{ flex: 1, alignItems: 'center', gap: 5 }}>
          <View style={{ alignSelf: 'stretch', height: 4, borderRadius: 2, backgroundColor: t.line }}>
            <View style={{ height: 4, borderRadius: 2, width: `${progress * 100}%`, backgroundColor: t.accent }} />
          </View>
          <Text style={{ color: t.sub, fontSize: 13 }}>{current + 1} / {pages.length}{current < pages.length - 1 ? ` · ~${duration(left)} kaldı` : ''}</Text>
        </View>
        <IconButton t={t} icon={reading || listening ? 'pause' : 'play'} name={reading || listening ? 'Durdur' : 'Sesli oku'} active={!!reading || !!listening}
          onPress={() => (human ? (listening ? setListening(null) : listen()) : reading ? hush() : setReading({ page: current, index: 0 }))} />
        <IconButton t={t} icon="chevron-right" name="Sonraki" disabled={current === pages.length - 1} onPress={() => go(current + 1)} />
      </View>

      {tour && <MiniTour t={t} prefs={prefs} words={tour} onClose={() => setTour(null)} />}
      {autoOpen && (
        <AutoSyncModal t={t} prefs={prefs} ready={modelReady()} on={auto} percent={percent} status={autoText} onDownload={download} onToggle={toggleAuto}
          onNow={() => { setAutoText(''); autoSync(clockAt.current.index, clockAt.current.time, true); }} onClose={() => setAutoOpen(false)} />
      )}
      {menu && (
        <MarkMenu t={t} prefs={prefs} quote={menu.sentence} lang={lang} y={menu.y} onClose={() => setMenu(null)}
          onColor={(color) => keep({ p: menu.p, at: menu.at, sentence: menu.sentence }, color, '')}
          onNote={() => { setNoting({ p: menu.p, at: menu.at, sentence: menu.sentence }); setMenu(null); }} />
      )}
      {noting && (
        <NoteCard t={t} prefs={prefs} quote={noting.sentence} note={noting.note} color={noting.color} onClose={() => setNoting(null)}
          onSave={(color, text) => keep(noting, color, text)} onDelete={noting.id ? () => { onRemoveNote(noting.id); setNoting(null); } : undefined} />
      )}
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
          <Button t={t} small ghost icon="users" label="Karakterler ve yerler" onPress={() => setPanel('names')} />
          <Text style={{ color: t.sub }}>Tahmini bitirme: yaklaşık {duration(left)} okuma, bu hızla {daysLeft(left, week(days), prefs.goal)} gün.</Text>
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
      {panel === 'names' && !names && <Busy t={t} label="Adlar aranıyor…" hint="Uzun kitaplarda birkaç saniye sürebilir." />}
      {names && (
        <Sheet t={t} prefs={prefs} title="Karakterler ve yerler" onClose={() => setPanel(null)}>
          <Text style={{ color: t.sub }}>{japanese ? 'Japonca kitaplarda ad listesi henüz çıkarılamıyor.'
            : 'Büyük harfli sözcüklerden tahmin edilir; arada yanlışlar olabilir. Bir ada dokununca kitapta geçtiği yerler açılır.'}</Text>
          {[['user', 'Karakterler', names.people], ['map-pin', 'Yerler', names.places]].map(([icon, title, items]) => items.length > 0 && (
            <View key={title}>
              {heading(icon, `${title} (${items.length})`)}
              {items.map((x) => row(x.name, `${x.name}  ·  ${x.count} kez`, () => { setQuery(x.name); setPanel('search'); }))}
            </View>
          ))}
          {!japanese && !names.people.length && !names.places.length && <Text style={{ color: t.sub }}>Bu kitapta tekrar eden ad bulunamadı.</Text>}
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

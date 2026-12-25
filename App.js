import { useEffect, useState } from 'react';
import { Alert, BackHandler, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as DocumentPicker from 'expo-document-picker';
import * as store from './src/storage';
import { paginate, parseEpub, parseText } from './src/parse';
import { parseMobi } from './src/mobi';
import { fetchWithTimeout } from './src/gutenberg';
import { mergeBackup } from './src/backup';
import { shareFile } from './src/export';
import { sample } from './src/sample';
import { sampleJa } from './src/ja/sample';
import { euSamples } from './src/eu/samples';
import { sameWord } from './src/lang';
import { cleanAozora, decodeJapanese, tidy } from './src/ja/text';
import JSZip from 'jszip';
import { THEMES, defaultPrefs, withDefaults } from './src/theme';
import { Busy, Icon } from './src/ui';
import About from './src/About';
import Discover from './src/Discover';
import Library from './src/Library';
import Reader from './src/Reader';
import Words from './src/Words';
import Notes from './src/Notes';
import Settings from './src/Settings';
import PdfExtractor from './src/PdfExtractor';
import WordSheet from './src/WordSheet';
import Review from './src/Review';
import NightFilter from './src/NightFilter';
import { isDue, newCard, review } from './src/srs';

export default function App() {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('library');
  const [books, setBooks] = useState([]);
  const [saved, setSaved] = useState([]);
  const [known, setKnown] = useState([]);
  const [notes, setNotes] = useState([]);
  const [bookmarks, setBookmarks] = useState({});
  const [prefs, setPrefs] = useState(defaultPrefs);
  const [book, setBook] = useState(null);
  const [selection, setSelection] = useState(null);
  const [busy, setBusy] = useState('');
  const [pdfJob, setPdfJob] = useState(null);
  const [settings, setSettings] = useState(false);
  const [discover, setDiscover] = useState(false);
  const t = THEMES[prefs.theme] || THEMES.light;
  const dueCount = saved.filter((c) => isDue(c)).length;
  const changePrefs = (change) => setPrefs((p) => ({ ...p, ...change }));

  useEffect(() => {
    Promise.all([store.load('books', []), store.load('words', []), store.load('prefs', null), store.load('known', []), store.load('notes', []), store.load('bookmarks', {})])
      .then(([b, w, p, k, n, m]) => { setBooks(b); setSaved(w); setKnown(k); setNotes(n); setBookmarks(m); setPrefs(withDefaults(p)); setReady(true); })
      // Okunamayan kayıtların üzerine boş liste yazılmasın diye ready açılmaz
      .catch(() => Alert.alert('Kayıtlar okunamadı', 'Uygulamayı kapatıp tekrar aç.'));
  }, []);
  useEffect(() => { if (ready) store.save('books', books); }, [ready, books]);
  useEffect(() => { if (ready) store.save('words', saved); }, [ready, saved]);
  useEffect(() => { if (ready) store.save('prefs', prefs); }, [ready, prefs]);
  useEffect(() => { if (ready) store.save('known', known); }, [ready, known]);
  useEffect(() => { if (ready) store.save('notes', notes); }, [ready, notes]);
  useEffect(() => { if (ready) store.save('bookmarks', bookmarks); }, [ready, bookmarks]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (book) { setBook(null); return true; }
      if (discover) { setDiscover(false); return true; }
      if (tab !== 'library') { setTab('library'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [book, tab, discover]);

  const addBook = async (title, raw) => {
    const paragraphs = raw.map(tidy).filter(Boolean);
    if (!paragraphs.length) throw new Error('Kitapta okunabilir metin yok (taranmış sayfalar desteklenmez)');
    const id = String(Date.now());
    await store.saveBook(id, paragraphs);
    setBooks((b) => [{ id, title, status: 'todo' }, ...b]);
  };

  // Yükleniyor penceresi ekrana çizilsin diye ağır işten önce kısa süre beklenir
  const show = async (label) => {
    setBusy(label);
    await new Promise((resolve) => setTimeout(resolve, 80));
  };
  const run = async (job, failed = 'Kitap eklenemedi') => {
    try { await job(); }
    catch (e) { Alert.alert(failed, e.message); }
    setBusy('');
  };

  const extractPdf = (base64) => new Promise((resolve, reject) => {
    const done = (finish) => (value) => { setPdfJob(null); finish(value); };
    setPdfJob({ base64, onDone: done(resolve), onError: done(reject) });
  });

  const pick = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    return r.canceled ? null : r.assets[0];
  };

  // TXT: UTF-8 ya da Japonca Shift_JIS / EUC-JP
  const textBook = (bytes, utf8) => parseText(cleanAozora((decodeJapanese(bytes) ?? utf8).replace(/\r\n?/g, '\n')));

  const importBook = () => run(async () => {
    const asset = await pick();
    if (!asset) return;
    await show('Kitap yükleniyor…');
    const type = asset.name.match(/\.(epub|txt|zip|pdf|mobi|azw3|azw|prc)$/i)?.[1].toLowerCase();
    const name = asset.name.replace(/\.[^.]+$/, '');
    if (type === 'txt') return addBook(name, textBook(new Uint8Array(await store.readBytes(asset)), await store.readText(asset)));
    // Aozora Bunko kitapları içinde TXT olan ZIP olarak iner
    if (type === 'zip') {
      const zip = await JSZip.loadAsync(await store.readBytes(asset));
      const file = Object.values(zip.files).find((f) => /\.txt$/i.test(f.name));
      if (!file) throw new Error('ZIP içinde TXT dosyası yok');
      const bytes = await file.async('uint8array');
      return addBook(name, textBook(bytes, new TextDecoder('utf-8').decode(bytes)));
    }
    if (type === 'pdf') {
      const { title, paragraphs } = await extractPdf(await store.readBase64(asset));
      return addBook(title || name, paragraphs);
    }
    if (type) {
      const bytes = await store.readBytes(asset);
      const { title, paragraphs } = type === 'epub' ? await parseEpub(bytes) : parseMobi(bytes);
      return addBook(title || name, paragraphs);
    }
    throw new Error('Desteklenen türler: EPUB, PDF, MOBI, AZW3, TXT, ZIP');
  });

  const download = (r) => run(async () => {
    await show('Kitap indiriliyor…');
    await addBook(r.title, parseText(await fetchWithTimeout(r.url, 60000)));
    Alert.alert('Eklendi', r.title);
  });

  const backup = () => run(async () => {
    setSettings(false);
    await show('Yedek hazırlanıyor…');
    const full = [];
    for (const b of books) full.push({ ...b, paragraphs: await store.loadBook(b.id) });
    const data = { app: 'kelime-okur', version: 1, books: full, words: saved, known, notes, bookmarks, pos: prefs.pos };
    await shareFile('kelime-okur-yedek.json', JSON.stringify(data), 'application/json');
  }, 'Yedek alınamadı');

  const restore = () => run(async () => {
    setSettings(false);
    const asset = await pick();
    if (!asset) return;
    await show('Yedek geri yükleniyor…');
    let data;
    try { data = JSON.parse(await store.readText(asset)); }
    catch { throw new Error('Dosya okunamadı'); }
    const merged = mergeBackup({ books, words: saved, known, notes, bookmarks, pos: prefs.pos }, data);
    const have = new Set(books.map((b) => b.id));
    for (const b of data.books || []) if (!have.has(b.id)) await store.saveBook(b.id, b.paragraphs);
    setBooks(merged.books); setSaved(merged.words); setKnown(merged.known); setNotes(merged.notes); setBookmarks(merged.bookmarks);
    changePrefs({ pos: merged.pos });
    Alert.alert('Yedek yüklendi');
  }, 'Geri yüklenemedi');

  const updateBook = (id, change) => setBooks((list) => list.map((b) => (b.id === id ? { ...b, ...change } : b)));

  const open = async (b) => {
    try {
      await show('Kitap açılıyor…');
      const full = [sample, sampleJa, ...euSamples].find((s) => s.id === b.id) || { ...b, paragraphs: await store.loadBook(b.id) };
      // Eski sürümde kaydedilen sayfa numarasını paragraf konumuna çevir
      if (prefs.pos[b.id] === undefined && prefs.pages[b.id]) {
        const before = paginate(full.paragraphs).slice(0, prefs.pages[b.id]).reduce((n, page) => n + page.length, 0);
        changePrefs({ pos: { ...prefs.pos, [b.id]: before } });
      }
      if (!b.id.startsWith('sample') && (b.status || 'todo') === 'todo') updateBook(b.id, { status: 'reading' });
      setBook(full);
    } catch { Alert.alert('Kitap açılamadı'); }
    setBusy('');
  };

  const remove = (b) => Alert.alert('Kitap silinsin mi?', b.title, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Sil', style: 'destructive', onPress: async () => { await store.deleteBook(b.id); setBooks((x) => x.filter((y) => y.id !== b.id)); } },
  ]);

  const without = (list, entry) => list.filter((x) => !sameWord(x, entry));
  // Bir kelime ya öğreniliyordur ya da biliniyordur
  const toggleSave = (entry) => {
    const exists = saved.some((x) => sameWord(x, entry));
    setSaved((s) => (exists ? without(s, entry) : [newCard(entry), ...s]));
    if (!exists) setKnown((k) => without(k, entry));
  };
  const toggleKnown = (entry) => {
    const exists = known.some((x) => sameWord(x, entry));
    setKnown((k) => (exists ? without(k, entry) : [entry, ...k]));
    if (!exists) setSaved((s) => without(s, entry));
  };
  const answer = (card, knew) => {
    const next = review(card, knew);
    // Bilinemeyen kart sona gider; 30 günü geçen kart "Bildiklerim"e taşınır
    setSaved((s) => (next ? [...without(s, card), next] : without(s, card)));
    if (!next) setKnown((k) => [card, ...without(k, card)]);
  };

  const note = book && selection ? notes.find((n) => n.bookId === book.id && n.p === selection.paragraph && n.sentence === selection.sentence) : null;
  const saveNote = (color, text) => {
    const entry = { id: note?.id || String(Date.now()), bookId: book.id, bookTitle: book.title, p: selection.paragraph, sentence: selection.sentence, color, note: text };
    setNotes((list) => [entry, ...list.filter((n) => n.id !== entry.id)]);
  };
  const removeNote = (id) => setNotes((list) => list.filter((n) => n.id !== id));

  const tabs = [['library', 'Kitaplar', 'book'], ['review', 'Tekrar', 'rotate-ccw'], ['words', 'Kelimeler', 'message-square'], ['notes', 'Notlar', 'edit']];

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
        <StatusBar style={t.night ? 'light' : 'dark'} />
        {!ready ? null : book ? (
          <Reader t={t} prefs={prefs} onPrefs={changePrefs} book={book} saved={saved} known={known} notes={notes} onRemoveNote={removeNote}
            bookmarks={bookmarks[book.id] || []} onBookmarks={(list) => setBookmarks((m) => ({ ...m, [book.id]: list }))}
            position={prefs.pos[book.id] || 0} onPosition={(p) => setPrefs((x) => ({ ...x, pos: { ...x.pos, [book.id]: p } }))}
            onProgress={(progress) => updateBook(book.id, { progress })}
            onWord={setSelection} onBack={() => setBook(null)} />
        ) : discover ? (
          <Discover t={t} onBack={() => setDiscover(false)} onDownload={download} />
        ) : (
          <>
            <View style={{ flex: 1 }}>
              {tab === 'library' ? (
                <Library t={t} prefs={prefs} books={books} samples={[sample, sampleJa, ...euSamples]} onOpen={open} onImport={importBook}
                  onDiscover={() => setDiscover(true)} onSettings={() => setSettings(true)} onDelete={remove} onUpdate={updateBook} />
              ) : tab === 'review' ? (
                <Review t={t} saved={saved} onReview={answer} />
              ) : tab === 'words' ? (
                <Words t={t} saved={saved} known={known} onRemove={(x) => setSaved((s) => without(s, x))} onForget={(x) => setKnown((k) => without(k, x))} />
              ) : (
                <Notes t={t} prefs={prefs} notes={notes} onRemove={removeNote} />
              )}
            </View>
            <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: t.line, backgroundColor: t.card }}>
              {tabs.map(([v, name, icon]) => (
                <Pressable key={v} onPress={() => setTab(v)} accessibilityRole="tab" accessibilityState={{ selected: tab === v }}
                  style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 9 }}>
                  <View style={{ paddingHorizontal: 16, paddingVertical: 4, borderRadius: 14, backgroundColor: tab === v ? t.soft : 'transparent' }}>
                    <Icon name={icon} size={21} color={tab === v ? t.accent : t.sub} />
                    {v === 'review' && dueCount > 0 && (
                      <Text style={{ position: 'absolute', top: -2, right: 0, minWidth: 17, textAlign: 'center', borderRadius: 9, overflow: 'hidden', paddingHorizontal: 4, fontSize: 11, fontWeight: '700', color: t.onAccent, backgroundColor: t.accent }}>{dueCount}</Text>
                    )}
                  </View>
                  <Text style={{ fontSize: 12, color: tab === v ? t.accent : t.sub, fontWeight: tab === v ? '700' : '500' }}>{name}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
        {settings && !book && (
          <Settings t={t} prefs={prefs} onChange={changePrefs} onClose={() => setSettings(false)}>
            <About t={t} onBackup={backup} onRestore={restore} />
          </Settings>
        )}
        {!!busy && <Busy t={t} label={busy} />}
        {pdfJob && <PdfExtractor job={pdfJob} onDone={pdfJob.onDone} onError={pdfJob.onError} />}
        <WordSheet t={t} prefs={prefs} selection={selection} saved={saved} known={known} note={note}
          onToggleSave={toggleSave} onToggleKnown={toggleKnown} onNote={saveNote} onRemoveNote={removeNote} onClose={() => setSelection(null)} />
      </SafeAreaView>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </SafeAreaProvider>
  );
}

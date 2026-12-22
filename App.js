import { useEffect, useState } from 'react';
import { Alert, BackHandler, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as DocumentPicker from 'expo-document-picker';
import * as store from './src/storage';
import { parseEpub, parseText } from './src/parse';
import { sample } from './src/sample';
import { light, dark } from './src/theme';
import { Button } from './src/ui';
import Library from './src/Library';
import Reader from './src/Reader';
import Words from './src/Words';
import WordSheet from './src/WordSheet';
import Review from './src/Review';
import NightFilter, { FILTERS } from './src/NightFilter';
import { isDue, newCard, review } from './src/srs';

export default function App() {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('library');
  const [books, setBooks] = useState([]);
  const [saved, setSaved] = useState([]);
  const [known, setKnown] = useState([]);
  const [prefs, setPrefs] = useState({ size: 19, night: false, pages: {} });
  const [book, setBook] = useState(null);
  const [selection, setSelection] = useState(null);
  const [busy, setBusy] = useState(false);
  const t = prefs.night ? dark : light;
  const filter = prefs.filter || 0;
  const setFilter = (value) => setPrefs((p) => ({ ...p, filter: value }));
  const dueCount = saved.filter((c) => isDue(c)).length;

  useEffect(() => {
    Promise.all([store.load('books', []), store.load('words', []), store.load('prefs', null), store.load('known', [])])
      .then(([b, w, p, k]) => { setBooks(b); setSaved(w); setKnown(k); if (p) setPrefs(p); })
      .catch(() => Alert.alert('Kayıtlar okunamadı'))
      .finally(() => setReady(true));
  }, []);
  useEffect(() => { if (ready) store.save('books', books); }, [ready, books]);
  useEffect(() => { if (ready) store.save('words', saved); }, [ready, saved]);
  useEffect(() => { if (ready) store.save('prefs', prefs); }, [ready, prefs]);
  useEffect(() => { if (ready) store.save('known', known); }, [ready, known]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (book) { setBook(null); return true; }
      if (tab !== 'library') { setTab('library'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [book, tab]);

  const addBook = async (title, paragraphs) => {
    if (!paragraphs.length) throw new Error('Kitapta okunabilir metin yok');
    const id = String(Date.now());
    await store.saveBook(id, paragraphs);
    setBooks((b) => [{ id, title }, ...b]);
  };

  const run = async (job) => {
    setBusy(true);
    try { await job(); }
    catch (e) { Alert.alert('Kitap eklenemedi', e.message); }
    setBusy(false);
  };

  const importBook = () => run(async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ['application/epub+zip', 'text/plain'], copyToCacheDirectory: true });
    if (r.canceled) return;
    const asset = r.assets[0];
    const name = asset.name.replace(/\.(epub|txt)$/i, '');
    if (/\.epub$/i.test(asset.name)) {
      const { title, paragraphs } = await parseEpub(await store.readBytes(asset));
      await addBook(title || name, paragraphs);
    } else if (/\.txt$/i.test(asset.name)) {
      await addBook(name, parseText(await store.readText(asset)));
    } else throw new Error('Yalnızca EPUB ve TXT dosyaları destekleniyor');
  });

  const download = (r) => run(async () => {
    const res = await fetch(r.url);
    if (!res.ok) throw new Error('İndirme başarısız');
    await addBook(r.title, parseText(await res.text()));
    Alert.alert('Eklendi', r.title);
  });

  const open = async (b) => {
    try { setBook(b.id === 'sample' ? sample : { ...b, paragraphs: await store.loadBook(b.id) }); }
    catch { Alert.alert('Kitap açılamadı'); }
  };

  const remove = (b) => Alert.alert('Kitap silinsin mi?', b.title, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Sil', style: 'destructive', onPress: async () => { await store.deleteBook(b.id); setBooks((x) => x.filter((y) => y.id !== b.id)); } },
  ]);

  const without = (list, word) => list.filter((x) => x.word !== word);
  // Bir kelime ya öğreniliyordur ya da biliniyordur
  const toggleSave = (entry) => {
    const exists = saved.some((x) => x.word === entry.word);
    setSaved((s) => (exists ? without(s, entry.word) : [newCard(entry), ...s]));
    if (!exists) setKnown((k) => without(k, entry.word));
  };
  const toggleKnown = (entry) => {
    const exists = known.some((x) => x.word === entry.word);
    setKnown((k) => (exists ? without(k, entry.word) : [entry, ...k]));
    if (!exists) setSaved((s) => without(s, entry.word));
  };
  const answer = (word, knew) => {
    const card = saved.find((x) => x.word === word);
    if (!card) return;
    const next = review(card, knew);
    // Bilinemeyen kart sona gider; 30 günü geçen kart "Bildiklerim"e taşınır
    setSaved((s) => (next ? [...without(s, word), next] : without(s, word)));
    if (!next) setKnown((k) => [card, ...without(k, word)]);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
        <StatusBar style={prefs.night ? 'light' : 'dark'} />
        {!ready ? null : book ? (
          <Reader t={t} book={book} saved={saved} known={known} filter={filter} onFilter={setFilter} onWord={setSelection} onBack={() => setBook(null)}
            size={prefs.size} onSize={(size) => setPrefs((p) => ({ ...p, size }))}
            startPage={prefs.pages[book.id] || 0} onPage={(n) => setPrefs((p) => ({ ...p, pages: { ...p.pages, [book.id]: n } }))} />
        ) : (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 12 }}>
              <Button t={t} small ghost={tab !== 'library'} label="Kitaplar" onPress={() => setTab('library')} />
              <Button t={t} small ghost={tab !== 'review'} label={`Tekrar (${dueCount})`} onPress={() => setTab('review')} />
              <Button t={t} small ghost={tab !== 'words'} label="Kelimeler" onPress={() => setTab('words')} />
              <View style={{ flex: 1 }} />
              <Button t={t} small ghost={!filter} label="👁" onPress={() => setFilter((filter + 1) % FILTERS.length)} />
              <Button t={t} small ghost label={prefs.night ? '☀️' : '🌙'} onPress={() => setPrefs((p) => ({ ...p, night: !p.night }))} />
            </View>
            {tab === 'library' ? (
              <Library t={t} books={[...books, sample]} busy={busy} onOpen={open} onImport={importBook} onDownload={download} onDelete={remove} />
            ) : tab === 'review' ? (
              <Review t={t} saved={saved} onReview={answer} />
            ) : (
              <Words t={t} saved={saved} known={known} onRemove={(w) => setSaved((s) => without(s, w))} onForget={(w) => setKnown((k) => without(k, w))} />
            )}
          </>
        )}
        <WordSheet t={t} selection={selection} saved={saved} known={known} filter={filter}
          onToggleSave={toggleSave} onToggleKnown={toggleKnown} onClose={() => setSelection(null)} />
      </SafeAreaView>
      <NightFilter level={filter} />
    </SafeAreaProvider>
  );
}

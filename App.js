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

export default function App() {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('library');
  const [books, setBooks] = useState([]);
  const [saved, setSaved] = useState([]);
  const [prefs, setPrefs] = useState({ size: 19, night: false, pages: {} });
  const [book, setBook] = useState(null);
  const [selection, setSelection] = useState(null);
  const [busy, setBusy] = useState(false);
  const t = prefs.night ? dark : light;

  useEffect(() => {
    Promise.all([store.load('books', []), store.load('words', []), store.load('prefs', null)])
      .then(([b, w, p]) => { setBooks(b); setSaved(w); if (p) setPrefs(p); })
      .catch(() => Alert.alert('Kayıtlar okunamadı'))
      .finally(() => setReady(true));
  }, []);
  useEffect(() => { if (ready) store.save('books', books); }, [ready, books]);
  useEffect(() => { if (ready) store.save('words', saved); }, [ready, saved]);
  useEffect(() => { if (ready) store.save('prefs', prefs); }, [ready, prefs]);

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

  const toggleSave = (entry) => setSaved((s) =>
    s.some((x) => x.word === entry.word) ? s.filter((x) => x.word !== entry.word) : [entry, ...s]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
        <StatusBar style={prefs.night ? 'light' : 'dark'} />
        {!ready ? null : book ? (
          <Reader t={t} book={book} saved={saved} onWord={setSelection} onBack={() => setBook(null)}
            size={prefs.size} onSize={(size) => setPrefs((p) => ({ ...p, size }))}
            startPage={prefs.pages[book.id] || 0} onPage={(n) => setPrefs((p) => ({ ...p, pages: { ...p.pages, [book.id]: n } }))} />
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 8, padding: 12 }}>
              <Button t={t} small ghost={tab !== 'library'} label="Kitaplar" onPress={() => setTab('library')} />
              <Button t={t} small ghost={tab !== 'words'} label={`Kelimelerim (${saved.length})`} onPress={() => setTab('words')} />
              <View style={{ flex: 1 }} />
              <Button t={t} small ghost label={prefs.night ? '☀️' : '🌙'} onPress={() => setPrefs((p) => ({ ...p, night: !p.night }))} />
            </View>
            {tab === 'library' ? (
              <Library t={t} books={[...books, sample]} busy={busy} onOpen={open} onImport={importBook} onDownload={download} onDelete={remove} />
            ) : (
              <Words t={t} saved={saved} onRemove={(w) => setSaved((s) => s.filter((x) => x.word !== w))} />
            )}
          </>
        )}
        <WordSheet t={t} selection={selection} saved={saved} onToggleSave={toggleSave} onClose={() => setSelection(null)} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

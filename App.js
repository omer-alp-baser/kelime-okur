import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, BackHandler, Linking, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as DocumentPicker from 'expo-document-picker';
import * as store from './src/storage';
import Intro from './src/Intro';
import { listenShared } from './src/incoming';
import { articleOf, isPdf, linkIn, linkName, nextLink, textOf, toBase64 } from './src/article';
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
import { recap } from './src/book';
import Dialog from './src/Dialog';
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
import { day, isDue, newCard, pace, review } from './src/srs';
import { guessTitle, isJunk } from './src/title';
import { addActivity, mergeStats } from './src/stats';
import { askPermission, schedule } from './src/reminder';
import Stats from './src/Stats';
import { findRecording } from './src/librivox';
import { difficulty } from './src/difficulty';
import { difficultyLabel } from './src/unknown';
import { userLevel } from './src/level';
import { WEB } from './src/platform';
import ReportCard from './src/ReportCard';
import { updateWidget } from './src/widget';
import { isJapanese } from './src/ja/segment';
import { detectLanguage } from './src/eu/core';
import { APK_URL, isNewer, latestVersion } from './src/update';
import { needsBackup } from './src/reminders';
import app from './app.json';

const languageOf = (paragraphs) => (isJapanese(paragraphs) ? 'ja' : detectLanguage(paragraphs));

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
  const [stats, setStats] = useState({});
  const [showStats, setShowStats] = useState(false);
  const activity = (change) => setStats((s) => addActivity(s, change));
  const t = THEMES[prefs.theme] || THEMES.light;
  const dueCount = saved.filter((c) => isDue(c)).length;
  const changePrefs = (change) => setPrefs((p) => ({ ...p, ...change }));

  useEffect(() => {
    Promise.all([store.load('books', []), store.load('words', []), store.load('prefs', null), store.load('known', []), store.load('notes', []), store.load('bookmarks', {}), store.load('stats', {})])
      .then(([b, w, p, k, n, m, st]) => { setStats(st); fixTitles(b); setBooks(b); setSaved(w); setKnown(k); setNotes(n); setBookmarks(m); setPrefs(withDefaults(p)); setReady(true); })
      // Okunamayan kayıtların üzerine boş liste yazılmasın diye ready açılmaz
      .catch(() => Alert.alert('Kayıtlar okunamadı', 'Uygulamayı kapatıp tekrar aç.'));
  }, []);
  useEffect(() => { if (ready) store.save('books', books); }, [ready, books]);
  useEffect(() => { if (ready) store.save('words', saved); }, [ready, saved]);
  useEffect(() => { if (ready) store.save('prefs', prefs); }, [ready, prefs]);
  useEffect(() => { if (ready) store.save('known', known); }, [ready, known]);
  useEffect(() => { if (ready) store.save('notes', notes); }, [ready, notes]);
  useEffect(() => { if (ready) store.save('bookmarks', bookmarks); }, [ready, bookmarks]);
  useEffect(() => { if (ready) store.save('stats', stats); }, [ready, stats]);
  // Kartlar ya da saat değişince hatırlatmalar yeniden kurulur
  useEffect(() => { if (ready) schedule(prefs.remind, saved).catch(() => {}); }, [ready, saved, prefs.remind]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (book) { setBook(null); return true; }
      if (discover) { setDiscover(false); return true; }
      if (tab !== 'library') { setTab('library'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [book, tab, discover]);

  // Eski sürümde dosya adıyla kaydedilmiş anlamsız adları düzelt
  const fixTitles = async (list) => {
    for (const b of list.filter((x) => isJunk(x.title))) {
      try {
        const title = guessTitle(await store.loadBook(b.id), b.title);
        if (title !== b.title) updateBook(b.id, { title });
      } catch { /* kitap okunamazsa adı olduğu gibi kalır */ }
    }
  };

  const addBook = async (fileName, raw, meta = '', cover = null, gid = null, tag = '') => {
    const paragraphs = raw.map(tidy).filter(Boolean);
    if (!paragraphs.length) throw new Error('Kitapta okunabilir metin yok (taranmış sayfalar desteklenmez)');
    const id = String(Date.now());
    await store.saveBook(id, paragraphs);
    const title = guessTitle(paragraphs, fileName, meta);
    // Kapak kaydedilemezse kitap yine eklenir
    const image = cover ? await store.saveCover(id, cover.bytes, cover.ext).catch(() => null) : null;
    setBooks((b) => [{ id, title, status: 'todo', lang: languageOf(paragraphs), ...(gid && { gid }), ...(tag && { tag }), ...(image && { cover: image }) }, ...b]);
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

  const fromBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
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
    if (asset) await importAsset(asset);
  });

  const importAsset = async (asset) => {
    await show('Kitap yükleniyor…');
    const type = asset.name.match(/\.(epub|txt|zip|pdf|mobi|azw3|azw|prc)$/i)?.[1].toLowerCase();
    const name = asset.name;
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
      if (WEB) throw new Error('PDF şimdilik yalnızca Android uygulamasında açılıyor. EPUB, MOBI ya da TXT ekleyebilirsin.');
      const { title, paragraphs, cover } = await extractPdf(await store.readBase64(asset));
      return addBook(name, paragraphs, title, cover ? { bytes: fromBase64(cover), ext: 'jpg' } : null);
    }
    if (type) {
      const bytes = await store.readBytes(asset);
      const { title, paragraphs, cover } = type === 'epub' ? await parseEpub(bytes) : parseMobi(bytes);
      return addBook(name, paragraphs, title, cover);
    }
    throw new Error('Desteklenen türler: EPUB, PDF, MOBI, AZW3, TXT, ZIP');
  };

  // Bağlantıdaki PDF ya da web yazısı; ara sayfaysa bir kez daha ilerlenir
  const readLink = async (url, hop = 0) => {
    const bytes = new Uint8Array(await fetchWithTimeout(url, 60000, 'arrayBuffer'));
    if (isPdf(bytes)) {
      if (WEB) throw new Error('PDF şimdilik yalnızca Android uygulamasında açılıyor.');
      if (bytes.length > 40e6) throw new Error('PDF 40 MB’tan büyük. İndirip “Kitap Ekle” ile deneyebilirsin.');
      return { pdf: await extractPdf(toBase64(bytes)) };
    }
    const html = new TextDecoder('utf-8').decode(bytes);
    const article = articleOf(html);
    const next = article.paragraphs.length < 2 && hop < 2 && nextLink(html, url);
    return next ? readLink(next, hop + 1) : article;
  };

  // Paylaşılan metin doğrudan, bağlantı ise sayfadaki yazı ya da PDF alınarak kitap olarak eklenir
  const addShared = (value) => run(async () => {
    await show('Paylaşılan ekleniyor…');
    const link = linkIn(value);
    const found = link ? await readLink(link) : textOf(value);
    let title = found.title;
    if (found.pdf) {
      const { paragraphs, cover } = found.pdf;
      title = linkName(value, link);
      await addBook(title, paragraphs, found.pdf.title, cover ? { bytes: fromBase64(cover), ext: 'jpg' } : null, null, 'Makale');
    } else {
      if (link && found.paragraphs.length < 2) throw new Error('Bu sayfada okunacak yazı bulunamadı. Metni seçip “Paylaş” ile gönderebilirsin.');
      await addBook(title || 'Paylaşılan yazı', found.paragraphs, title, null, null, link ? 'Makale' : '');
    }
    setBook(null); setDiscover(false); setTab('library');
    Alert.alert('Kitaplığa eklendi', title);
  }, 'Paylaşılan eklenemedi');
  const addSharedFile = (asset) => run(async () => {
    await importAsset(asset);
    setBook(null); setDiscover(false); setTab('library');
    Alert.alert('Kitaplığa eklendi', asset.name);
  });
  const shared = useRef({});
  shared.current = { addShared, addSharedFile };
  useEffect(() => (ready ? listenShared((v) => shared.current.addShared(v), (a) => shared.current.addSharedFile(a)) : undefined), [ready]);

  const download = (r) => run(async () => {
    await show('Kitap indiriliyor…');
    const text = await fetchWithTimeout(r.url, 60000);
    // Sesli kayıtların "metni" yalnızca kısa bir lisans yazısıdır
    if (text.length < 4000) throw new Error('Bu kayıtta okunacak metin yok (sesli kayıt olabilir). Listeden başka bir sonucu dene.');
    let cover = null;
    try {
      const image = await fetchWithTimeout(`https://www.gutenberg.org/cache/epub/${r.id}/pg${r.id}.cover.medium.jpg`, 15000, 'arrayBuffer');
      cover = { bytes: new Uint8Array(image), ext: 'jpg' };
    } catch { /* kapağı olmayan kitaba renkli kapak çizilir */ }
    await addBook(r.title, parseText(text), r.title, cover, r.id);
    Alert.alert('Eklendi', r.title);
  });

  const backupData = async () => {
    const full = [];
    for (const b of books) full.push({ ...b, paragraphs: await store.loadBook(b.id) });
    return { app: 'kelime-okur', version: 1, books: full.map(({ cover, audioReady, audioIds, ...b }) => b), words: saved, known, notes, bookmarks, pos: prefs.pos, stats };
  };
  const backup = () => run(async () => {
    setSettings(false);
    await show('Yedek hazırlanıyor…');
    const data = await backupData();
    await shareFile('kelime-okur-yedek.json', JSON.stringify(data), 'application/json');
    changePrefs({ savedAt: Date.now() });
  }, 'Yedek alınamadı');

  const autoBackup = async (folder = prefs.backupDir, force = false) => {
    if (!folder || (!force && day(0, new Date(prefs.backupAt || 0)) === day())) return;
    try {
      store.writeBackup(folder.uri, `kelime-okur-yedek-${day()}.json`, JSON.stringify(await backupData()));
      changePrefs({ backupAt: Date.now(), backupError: false });
    } catch (e) {
      console.log('Otomatik yedek:', String(e?.message || e));
      changePrefs({ backupError: true });
    }
  };
  const latest = useRef(autoBackup);
  latest.current = autoBackup;
  useEffect(() => {
    if (!ready) return undefined;
    latest.current();
    const sub = AppState.addEventListener('change', (s) => { if (s !== 'inactive') latest.current(); });
    return () => sub.remove();
  }, [ready]);
  const [newVersion, setNewVersion] = useState(null);
  useEffect(() => {
    if (!ready || WEB) return;
    latestVersion().then((tag) => { if (tag && isNewer(tag, app.expo.version)) setNewVersion(tag); });
  }, [ready]);
  const notices = [
    newVersion && prefs.skipVersion !== newVersion && {
      icon: 'download-cloud', text: `Yeni sürüm hazır: ${newVersion}`, action: 'İndir',
      onAction: () => Linking.openURL(APK_URL).catch(() => {}), onClose: () => changePrefs({ skipVersion: newVersion }),
    },
    needsBackup(prefs, saved.length, books.length) && {
      icon: 'save', text: 'Kelimelerin yalnızca bu cihazda. Bir yedek al.', action: 'Yedek al',
      onAction: () => backup(), onClose: () => changePrefs({ backupAsked: Date.now() }),
    },
  ].filter(Boolean);
  const chooseFolder = async () => {
    let folder;
    try { folder = await store.pickFolder(); } catch { return; } // vazgeçildi
    changePrefs({ backupDir: folder, backupError: false });
    await autoBackup(folder, true);
  };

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
    setStats((s) => mergeStats(s, data.stats));
    Alert.alert('Yedek yüklendi');
  }, 'Geri yüklenemedi');

  const updateBook = (id, change) => setBooks((list) => list.map((b) => (b.id === id
    ? { ...b, ...change, ...(change.status === 'done' && b.status !== 'done' && { doneAt: day() }) } : b)));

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
      setBook({ ...full });
      // Bugün ilk kez açılıyorsa en son okunan iki cümle hatırlatılır
      const at = prefs.pos[b.id] || 0;
      const last = at > 0 && prefs.opened?.[b.id] !== day() ? recap(full.paragraphs, at) : '';
      changePrefs({ opened: { ...prefs.opened, [b.id]: day() } });
      if (last) Alert.alert('Kaldığın yer', last, [{ text: 'Devam et' }]);
    } catch { Alert.alert('Kitap açılamadı'); }
    setBusy('');
  };

  const remove = (b) => Alert.alert('Kitap silinsin mi?', b.title, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Sil', style: 'destructive', onPress: async () => { await store.deleteBook(b.id); await store.deleteCover(b.cover); await store.deleteAudio(b.id, b.audioIds || []); setBooks((x) => x.filter((y) => y.id !== b.id)); } },
  ]);

  const setCover = async (b, cover) => {
    await store.deleteCover(b.cover);
    updateBook(b.id, { cover });
  };
  const pickCover = (b) => run(async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true });
    if (r.canceled) return;
    const asset = r.assets[0];
    const ext = asset.name.match(/\.(jpe?g|png|webp|gif)$/i)?.[1].toLowerCase() || 'jpg';
    await setCover(b, await store.saveCover(b.id, new Uint8Array(await store.readBytes(asset)), ext));
  }, 'Kapak eklenemedi');

  // Sesli kitabı olan kitaplar arka planda aranır; bağlantı yoksa sonraki açılışta yine denenir
  const searched = useRef(new Set());
  useEffect(() => {
    if (!ready || WEB) return;
    (async () => {
      for (const b of books.filter((x) => x.audio === undefined && !searched.current.has(x.id))) {
        searched.current.add(b.id);
        try {
          const lang = prefs.langs?.[b.id] || b.lang || languageOf(await store.loadBook(b.id));
          updateBook(b.id, { lang });
          updateBook(b.id, { audio: (await findRecording({ title: b.title, gid: b.gid, lang })) || false });
        } catch { /* çevrimdışı */ }
      }
    })();
  }, [ready, books.length]);

  // İnen sesli kitaplar izlenir; indirme uygulama kapalıyken de sürer
  const [downloads, setDownloads] = useState({}); // id -> { percent, done, left, waiting }
  const firstSample = useRef({});
  const pending = books.filter((b) => b.audioIds && !b.audioReady);
  const pendingKey = pending.map((b) => b.audioIds.join()).join(';');
  const removeAudio = async (b) => {
    updateBook(b.id, { audioReady: false, audioIds: null, audioAt: null });
    await store.deleteAudio(b.id, b.audioIds || []);
  };
  useEffect(() => {
    if (!ready || !pendingKey) return;
    let over = false;
    const tick = () => {
      if (over) return;
      const next = {};
      for (const b of pending) {
        const rows = store.audioStatus(b.audioIds);
        const done = rows.filter((r) => r.status === 'ok').length;
        if (rows.length < b.audioIds.length || rows.some((r) => r.status === 'failed')) {
          over = true;
          removeAudio(b);
          Alert.alert('Sesli kitap indirilemedi', `“${b.title}” indirmesi iptal edildi ya da yarıda kaldı. Boş alanı kontrol edip tekrar dene.`);
        } else if (done === rows.length) {
          updateBook(b.id, { audioReady: true, voice: 'book', audioAt: null });
        } else {
          const bytes = rows.reduce((n, r) => n + r.bytes, 0);
          const expected = Math.max(b.audio.seconds * 8000, bytes + 1); // 64 kbps tahmini
          const first = (firstSample.current[b.audioIds[0]] ||= { at: Date.now(), bytes });
          const rate = (bytes - first.bytes) / ((Date.now() - first.at) / 1000);
          next[b.id] = {
            done, percent: Math.min(99, Math.round((bytes / expected) * 100)),
            left: Date.now() - first.at > 5000 && rate > 0 ? (expected - bytes) / rate : 0,
            waiting: !rows.some((r) => r.status === 'running') && rows.some((r) => r.status === 'paused'),
          };
        }
      }
      setDownloads(next);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [ready, pendingKey]);
  const downloadAudio = (b) => {
    try {
      updateBook(b.id, { audioIds: store.startAudio(b.id, b.audio.sections, b.title), audioReady: false });
    } catch {
      Alert.alert('Sesli kitap indirilemedi', 'İndirme başlatılamadı. Telefonun “İndirmeler” uygulamasının açık olduğunu kontrol et.');
    }
  };

  // Zorluk etiketi: kitaplar teker teker, arayüzü bekletmeden hesaplanır
  // Bildiğin kelime sayısı değişen dilin kitapları yeniden ölçülür
  const knownCount = (lang) => known.filter((k) => (k.lang || 'en') === lang).length;
  const unmeasured = books.find((b) => !b.id.startsWith('sample') && (!b.diff || (!b.diff.failed && b.diff.k !== knownCount(b.diff.lang))));
  const measuring = !!unmeasured && !book;
  useEffect(() => {
    if (!ready || !measuring) return;
    const timer = setTimeout(async () => {
      try {
        const paragraphs = await store.loadBook(unmeasured.id);
        const lang = prefs.langs?.[unmeasured.id] || unmeasured.lang || languageOf(paragraphs);
        updateBook(unmeasured.id, { diff: { ...difficulty(paragraphs, lang, known), lang, k: knownCount(lang) } });
      } catch { updateBook(unmeasured.id, { diff: { failed: true } }); }
    }, 1500);
    return () => clearTimeout(timer);
  }, [ready, measuring, unmeasured?.id, known.length]);
  const measure = async (r, lang) => {
    const text = await fetchWithTimeout(r.url, 40000);
    return difficultyLabel(difficulty(parseText(text), lang, known), userLevel(prefs, lang));
  };

  // Ana ekran widget'ı güncel tutulur
  useEffect(() => { if (ready) updateWidget(saved, stats, prefs.goal); }, [ready, saved, stats, prefs.goal]);
  const [showReport, setShowReport] = useState(false);

  const without = (list, entry) => list.filter((x) => !sameWord(x, entry));
  // Bir kelime ya öğreniliyordur ya da biliniyordur
  const toggleSave = (entry) => {
    const exists = saved.some((x) => sameWord(x, entry));
    setSaved((s) => (exists ? without(s, entry) : [newCard({ ...entry, added: day(), ...(book && { from: book.title }) }), ...s]));
    if (!exists) { setKnown((k) => without(k, entry)); activity({ added: 1 }); }
  };
  const toggleKnown = (entry) => {
    const exists = known.some((x) => sameWord(x, entry));
    setKnown((k) => (exists ? without(k, entry) : [entry, ...k]));
    if (!exists) setSaved((s) => without(s, entry));
  };
  const answer = (card, knew) => {
    const next = review(card, knew, undefined, pace(prefs.recall));
    changePrefs({ recall: ((prefs.recall || '') + (knew ? '1' : '0')).slice(-30) });
    activity({ reviews: 1 });
    // Bilinemeyen kart sona gider; 30 günü geçen kart "Bildiklerim"e taşınır
    setSaved((s) => (next ? [...without(s, card), next] : without(s, card)));
    if (!next) setKnown((k) => [card, ...without(k, card)]);
  };

  // Alıştırmada yanılınca kart "zor" sayılır, bilince borcu azalır; tekrar takvimi değişmez
  const lapse = (card, ok) => setSaved((s) => s.map((c) => (sameWord(c, card) ? { ...c, lapses: Math.max(0, (c.lapses || 0) + (ok ? -1 : 1)) } : c)));

  const here = (n) => n.bookId === book.id && n.p === selection.paragraph;
  // Cümlenin çizgisi, yoksa dokunulan kelimeyi kapsayan serbest çizgi
  const note = book && selection ? notes.find((n) => here(n) && n.sentence === selection.sentence)
    || notes.find((n) => here(n) && n.at != null && selection.pos >= n.at && selection.pos < n.at + n.sentence.length) : null;
  // Okuyucudaki menüden gelen çizgi ve notlar
  const keepNote = (mark) => {
    const entry = { ...mark, id: mark.id || String(Date.now()), bookId: book.id, bookTitle: book.title };
    setNotes((list) => [entry, ...list.filter((n) => n.id !== entry.id)]);
  };
  const saveNote = (color, text) => {
    const entry = { id: note?.id || String(Date.now()), bookId: book.id, bookTitle: book.title, p: selection.paragraph, sentence: note?.sentence || selection.sentence, ...(note?.at != null && { at: note.at }), color, note: text, lang: selection.lang || 'en' };
    setNotes((list) => [entry, ...list.filter((n) => n.id !== entry.id)]);
  };
  const removeNote = (id) => setNotes((list) => list.filter((n) => n.id !== id));

  const tabs = [['library', 'Kitaplar', 'book'], ['review', 'Tekrar', 'rotate-ccw'], ['words', 'Kelimeler', 'message-square'], ['notes', 'Notlar', 'edit']];

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
        <StatusBar style={t.night ? 'light' : 'dark'} />
        {!ready ? null : book ? (
          <Reader t={t} prefs={prefs} onPrefs={changePrefs} book={book} saved={saved} known={known} notes={notes} onRemoveNote={removeNote} onSaveNote={keepNote}
            bookmarks={bookmarks[book.id] || []} onBookmarks={(list) => setBookmarks((m) => ({ ...m, [book.id]: list }))}
            position={prefs.pos[book.id] || 0} onPosition={(p) => setPrefs((x) => ({ ...x, pos: { ...x.pos, [book.id]: p } }))}
            onProgress={(progress) => updateBook(book.id, { progress })}
            onBook={(change) => { updateBook(book.id, change); setBook((x) => x && { ...x, ...change }); }}
            onActivity={activity} onAddCard={toggleSave} onKnow={toggleKnown} stats={stats}
            onWord={setSelection} onBack={() => setBook(null)} />
        ) : discover ? (
          <Discover t={t} prefs={prefs} onMeasure={measure} onBack={() => setDiscover(false)} onDownload={download} />
        ) : (
          <>
            <View style={{ flex: 1 }}>
              {tab === 'library' ? (
                <Library t={t} notices={notices} prefs={prefs} books={books} samples={[sample, sampleJa, ...euSamples]} onOpen={open} onImport={importBook} onLink={addShared}
                  onDiscover={() => setDiscover(true)} onSettings={() => setSettings(true)} onDelete={remove} onUpdate={updateBook}
                  stats={stats} onStats={() => setShowStats(true)} onPickCover={pickCover} onRemoveCover={(b) => setCover(b, undefined)}
                  downloads={downloads} onDownloadAudio={downloadAudio} onDeleteAudio={removeAudio} />
              ) : tab === 'review' ? (
                <Review t={t} saved={saved} onReview={answer} data={{ saved, books, prefs }} onActivity={activity} onLapse={lapse} />
              ) : tab === 'words' ? (
                <Words t={t} saved={saved} known={known} onRemove={(x) => setSaved((s) => without(s, x))} onForget={(x) => setKnown((k) => without(k, x))}
                  onLang={(x, lang) => {
                    const change = (list) => list.map((c) => (sameWord(c, x) ? { ...c, wordLang: lang } : c));
                    setSaved(change); setKnown(change);
                  }} />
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
            <About t={t} prefs={prefs} onBackup={backup} onRestore={restore} onFolder={chooseFolder} onStopAuto={() => changePrefs({ backupDir: null })}
              onIntro={() => { setSettings(false); changePrefs({ seenIntro: false }); }} />
          </Settings>
        )}
        {showReport && !book && <ReportCard t={t} prefs={prefs} stats={stats} books={books} onClose={() => setShowReport(false)} />}
        {showStats && !showReport && !book && (
          <Stats t={t} prefs={prefs} stats={stats} books={books} onReport={() => setShowReport(true)} learned={saved.length + known.length} onChange={changePrefs} onClose={() => setShowStats(false)}
            onRemind={async (remind) => {
              if (remind.on && !(await askPermission().catch(() => false))) return false;
              changePrefs({ remind });
              return true;
            }} />
        )}
        {ready && !prefs.seenIntro && !book && <Intro t={t} onDone={(trySample) => { changePrefs({ seenIntro: true }); if (trySample === true) open(sample); }} />}
        {!!busy && <Busy t={t} label={busy} />}
        <Dialog t={t} prefs={prefs} />
        {pdfJob && <PdfExtractor job={pdfJob} onDone={pdfJob.onDone} onError={pdfJob.onError} />}
        <WordSheet t={t} prefs={prefs} selection={selection} saved={saved} known={known} note={note}
          onToggleSave={toggleSave} onToggleKnown={toggleKnown} onNote={saveNote} onRemoveNote={removeNote} onClose={() => setSelection(null)} />
      </SafeAreaView>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </SafeAreaProvider>
  );
}

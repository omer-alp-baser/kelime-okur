import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { searchBooks } from './gutenberg';
import { EU, LANGS } from './lang';
import { Button, Card, Choice, Sheet } from './ui';

export const STATUSES = [['todo', 'Okunacak'], ['reading', 'Okunuyor'], ['done', 'Bitti']];

export default function Library({ t, prefs, books, samples, onOpen, onImport, onDownload, onDelete, onUpdate, onBackup, onRestore, busy }) {
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('en');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [shelf, setShelf] = useState('all');
  const [editing, setEditing] = useState(null);
  const [tag, setTag] = useState('');

  const search = async () => {
    if (!query.trim() || searching) return;
    setSearching(true);
    setResults(null);
    try {
      setResults(await searchBooks(query, language));
    } catch {
      Alert.alert('Arama yapılamadı', 'Kitap sunucusu yanıt vermedi. İnternetini kontrol edip tekrar dene.');
    }
    setSearching(false);
  };

  const tags = [...new Set(books.map((b) => b.tag).filter(Boolean))];
  const shelves = [['all', 'Tümü'], ...STATUSES, ...tags.map((x) => [`#${x}`, x])];
  const visible = books.filter((b) => shelf === 'all' || (shelf[0] === '#' ? b.tag === shelf.slice(1) : (b.status || 'todo') === shelf));
  const edited = books.find((b) => b.id === editing);
  const input = { borderWidth: 1, borderColor: t.line, borderRadius: 10, paddingHorizontal: 12, color: t.text, backgroundColor: t.card };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <View style={{ alignSelf: 'center', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 8 }}>
        <Image source={require('../assets/logo.png')} style={{ width: 96, height: 110 }} resizeMode="contain" accessibilityLabel="Kelime Okur" />
      </View>
      <Text style={{ textAlign: 'center', color: t.sub }}>Yapımcı: Ömer Alp Başer</Text>
      <Button t={t} label="+ Kitap ekle (EPUB, PDF, MOBI, TXT)" onPress={onImport} disabled={!!busy} />
      {!!busy && <View style={{ gap: 4, alignItems: 'center' }}><ActivityIndicator color={t.accent} /><Text style={{ color: t.sub }}>{busy}</Text></View>}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {shelves.map(([v, name]) => <Button key={v} t={t} small ghost={shelf !== v} label={name} onPress={() => setShelf(v)} />)}
      </ScrollView>
      {visible.length === 0 && <Text style={{ color: t.sub }}>Bu rafta kitap yok. Kitabın ⋯ düğmesinden rafını seçebilirsin.</Text>}
      {[...visible, ...(shelf === 'all' ? samples : [])].map((b) => (
        <Pressable key={b.id} onPress={() => onOpen(b)}>
          <Card t={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 17 }}>📖 {b.title}</Text>
              {!b.id.startsWith('sample') && <Text style={{ color: t.sub, fontSize: 13 }}>{STATUSES.find(([v]) => v === (b.status || 'todo'))[1]}{b.tag ? ` · ${b.tag}` : ''}</Text>}
            </View>
            {!b.id.startsWith('sample') && <Button t={t} small ghost label="⋯" onPress={() => { setEditing(b.id); setTag(b.tag || ''); }} />}
          </Card>
        </Pressable>
      ))}

      <Text style={{ color: t.text, fontSize: 18, fontWeight: '700', marginTop: 12 }}>Ücretsiz kitap bul</Text>
      <Text style={{ color: t.sub }}>Project Gutenberg'de telifi dolmuş klasikler (internet gerekir). Kitap veya yazar adını yaz.</Text>
      <Choice t={t} label="Dil" value={language} options={['en', ...EU].map((v) => [v, LANGS[v].name])} onChange={(v) => { setLanguage(v); setResults(null); }} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput value={query} onChangeText={setQuery} onSubmitEditing={search} returnKeyType="search"
          placeholder="Örn. Sherlock Holmes" placeholderTextColor={t.sub} style={[input, { flex: 1 }]} />
        <Button t={t} label="Ara" onPress={search} disabled={searching} />
      </View>
      {searching && <View style={{ alignItems: 'center', gap: 4 }}><ActivityIndicator color={t.accent} /><Text style={{ color: t.sub }}>Aranıyor… (en fazla 40 saniye)</Text></View>}
      {results?.length === 0 && <Text style={{ color: t.sub }}>Sonuç yok.</Text>}
      {results?.map((r) => (
        <Card t={t} key={r.id} style={{ gap: 6 }}>
          <Text style={{ color: t.text, fontSize: 16 }}>{r.title}</Text>
          {!!r.author && <Text style={{ color: t.sub }}>{r.author}</Text>}
          <Button t={t} small ghost label="İndir ve ekle" disabled={!!busy} onPress={() => onDownload(r)} />
        </Card>
      ))}
      <Button t={t} small ghost label="gutenberg.org sitesini aç" onPress={() => Linking.openURL('https://www.gutenberg.org')} />
      <Text style={{ color: t.sub }}>Japonca: Aozora Bunko'dan "テキストファイル" (ZIP) indirip yukarıdaki düğmeyle ekle.</Text>
      <Button t={t} small ghost label="Aozora Bunko sitesini aç (日本語)" onPress={() => Linking.openURL('https://www.aozora.gr.jp/')} />

      <Text style={{ color: t.text, fontSize: 18, fontWeight: '700', marginTop: 12 }}>Yedekle / taşı</Text>
      <Text style={{ color: t.sub }}>Kitaplar, kelimeler, notlar ve kaldığın yer tek dosyaya yazılır. Drive'a kaydedip başka cihazda geri yükleyebilirsin.</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button t={t} small ghost flex={1} label="Yedek al" onPress={onBackup} disabled={!!busy} />
        <Button t={t} small ghost flex={1} label="Geri yükle" onPress={onRestore} disabled={!!busy} />
      </View>
      <Text style={{ color: t.sub, fontSize: 12, marginTop: 8 }}>Sözlük: FreeDict İngilizce-Türkçe (GPL) ve Princeton WordNet. Çevrimiçi çeviri: MyMemory. Seviyeler: CEFR-J Wordlist 1.5 (Y. Tono, TUFS) ve Octanove C1/C2 (CC BY-SA 4.0). PDF: pdf.js (Apache 2.0). Japonca: JMdict (EDRDG) ve Langle verisi (CC BY-SA 4.0), KANJIDIC, JLPT listeleri (J. Sinclair, tanos.co.uk). Almanca, Fransızca, İspanyolca: Langle verisi (Vikisözlük ve diğer kaynaklar, CC BY-SA 4.0); bazı Türkçe anlamlar yapay zekâ ile yazılmıştır.</Text>

      {edited && (
        <Sheet t={t} prefs={prefs} title={edited.title} onClose={() => setEditing(null)}>
          <Choice t={t} label="Raf" value={edited.status || 'todo'} options={STATUSES} onChange={(status) => onUpdate(edited.id, { status })} />
          <Text style={{ color: t.sub }}>Kategori (ör. roman, polisiye)</Text>
          <TextInput value={tag} onChangeText={setTag} placeholder="İsteğe bağlı" placeholderTextColor={t.sub} style={[input, { paddingVertical: 8 }]} />
          <Button t={t} label="Kaydet" onPress={() => { onUpdate(edited.id, { tag: tag.trim() }); setEditing(null); }} />
          <Button t={t} ghost label="Kitabı sil" onPress={() => { setEditing(null); onDelete(edited); }} />
        </Sheet>
      )}
    </ScrollView>
  );
}

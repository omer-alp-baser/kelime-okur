import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button, Card } from './ui';

export default function Library({ t, books, onOpen, onImport, onDownload, onDelete, busy }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);

  const search = async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await fetch('https://gutendex.com/books?languages=en&search=' + encodeURIComponent(query.trim()));
      const json = await res.json();
      setResults(json.results.map((b) => ({
        id: b.id,
        title: b.title,
        author: b.authors.map((a) => a.name).join('; '),
        url: Object.entries(b.formats).find(([type]) => type.startsWith('text/plain'))?.[1],
      })).filter((b) => b.url).slice(0, 15));
    } catch {
      Alert.alert('Arama yapılamadı', 'İnternet bağlantını kontrol edip tekrar dene.');
    }
    setSearching(false);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <View style={{ alignSelf: 'center', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 10 }}>
        <Image source={require('../assets/logo.png')} style={{ width: 130, height: 150 }} resizeMode="contain" accessibilityLabel="Kelime Okur" />
      </View>
      <Text style={{ textAlign: 'center', color: t.sub }}>Yapımcı: Ömer Alp Başer</Text>
      <Button t={t} label="+ Telefondan kitap ekle (EPUB / TXT)" onPress={onImport} disabled={busy} />
      {busy && <ActivityIndicator color={t.accent} />}
      {books.map((b) => (
        <Pressable key={b.id} onPress={() => onOpen(b)}>
          <Card t={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ flex: 1, color: t.text, fontSize: 17 }}>📖 {b.title}</Text>
            {b.id !== 'sample' && <Button t={t} small ghost label="Sil" onPress={() => onDelete(b)} />}
          </Card>
        </Pressable>
      ))}

      <Text style={{ color: t.text, fontSize: 18, fontWeight: '700', marginTop: 12 }}>Ücretsiz kitap bul</Text>
      <Text style={{ color: t.sub }}>Project Gutenberg'de telifi dolmuş klasikler (internet gerekir).</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput value={query} onChangeText={setQuery} onSubmitEditing={search} returnKeyType="search"
          placeholder="Örn. Sherlock Holmes" placeholderTextColor={t.sub}
          style={{ flex: 1, borderWidth: 1, borderColor: t.line, borderRadius: 10, paddingHorizontal: 12, color: t.text, backgroundColor: t.card }} />
        <Button t={t} label="Ara" onPress={search} />
      </View>
      {searching && <ActivityIndicator color={t.accent} />}
      {results?.length === 0 && <Text style={{ color: t.sub }}>Sonuç yok.</Text>}
      {results?.map((r) => (
        <Card t={t} key={r.id} style={{ gap: 6 }}>
          <Text style={{ color: t.text, fontSize: 16 }}>{r.title}</Text>
          <Text style={{ color: t.sub }}>{r.author}</Text>
          <Button t={t} small ghost label="İndir ve ekle" disabled={busy} onPress={() => onDownload(r)} />
        </Card>
      ))}
      <Button t={t} small ghost label="gutenberg.org sitesini aç" onPress={() => Linking.openURL('https://www.gutenberg.org')} />
      <Text style={{ color: t.sub, fontSize: 12, marginTop: 8 }}>Sözlük: FreeDict İngilizce-Türkçe (GPL) ve Princeton WordNet. Çevrimiçi çeviri: MyMemory. Seviyeler: CEFR-J Wordlist 1.5 (Y. Tono, TUFS) ve Octanove C1/C2 (CC BY-SA 4.0).</Text>
    </ScrollView>
  );
}

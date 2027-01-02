import { WEB } from './platform';
import { useState } from 'react';
import { Alert, Linking, ScrollView, Text, TextInput, View } from 'react-native';
import { searchBooks } from './gutenberg';
import { EU, LANGS } from './lang';
import { suggestFor } from './suggest';
import { userLevel } from './level';
import { Button, Card, Choice, IconButton, Label, Loading, SERIF, Title } from './ui';

// Ücretsiz kitap arama ekranı
export default function Discover({ t, prefs, onBack, onDownload, onMeasure }) {
  const [measured, setMeasured] = useState({}); // id -> etiket ya da 'busy'
  const measure = async (r) => {
    setMeasured((m) => ({ ...m, [r.id]: 'busy' }));
    try {
      const label = await onMeasure(r, language);
      setMeasured((m) => ({ ...m, [r.id]: label }));
    } catch {
      setMeasured((m) => ({ ...m, [r.id]: undefined }));
      Alert.alert('Ölçülemedi', 'Kitap metni alınamadı. İnternetini kontrol edip tekrar dene.');
    }
  };
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('en');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);

  const level = userLevel(prefs, language);
  const suggestions = suggestFor(language, level);
  const search = async (wanted = query) => {
    if (!wanted.trim() || searching) return;
    setSearching(true);
    setResults(null);
    try {
      setResults(await searchBooks(wanted, language));
    } catch {
      Alert.alert('Arama yapılamadı', 'Kitap sunucusu yanıt vermedi. İnternetini kontrol edip tekrar dene.');
    }
    setSearching(false);
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: 1, borderColor: t.line }}>
        <IconButton t={t} icon="arrow-left" name="Geri" onPress={onBack} />
        <Title t={t}>Ücretsiz kitap bul</Title>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
        {WEB ? <Text style={{ color: t.sub }}>Web sürümünde kitap doğrudan indirilemiyor. gutenberg.org'dan "EPUB" dosyasını indirip "Kitap Ekle" ile ekle.</Text> : (
          <>
        <Text style={{ color: t.sub }}>Project Gutenberg'de telifi dolmuş klasikler (internet gerekir).</Text>
        <Choice t={t} label="Dil" icon="globe" value={language} options={['en', ...EU].map((v) => [v, LANGS[v].name])} onChange={(v) => { setLanguage(v); setResults(null); }} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput value={query} onChangeText={setQuery} onSubmitEditing={() => search()} returnKeyType="search" placeholder="Örn. Sherlock Holmes" placeholderTextColor={t.sub}
            style={{ flex: 1, minWidth: 0, borderWidth: 1, borderColor: t.line, borderRadius: 24, paddingHorizontal: 16, color: t.text, backgroundColor: t.card }} />
          <Button t={t} icon="search" label="Ara" onPress={() => search()} loading={searching} />
        </View>
        {!results && !searching && (
          <Card t={t} style={{ gap: 8 }}>
            <Label t={t} icon="compass">Seviyene göre ({level})</Label>
            {suggestions.map((s) => (
              <Button key={s.title} t={t} small ghost icon="book" label={`${s.title} · ${s.author}`} onPress={() => { setQuery(s.title); search(s.title); }} />
            ))}
            <Text style={{ color: t.sub, fontSize: 12 }}>Bunlar sadeleştirilmemiş klasikler; başlangıç seviyesinde zor gelebilir. "Zorluğu ölç" ile bakabilirsin. Seviyeni İstatistik ekranından değiştirirsin.</Text>
          </Card>
        )}
        {searching && <Loading t={t} label="Aranıyor… (en fazla 40 saniye)" />}
        {results?.length === 0 && <Text style={{ color: t.sub }}>Sonuç yok.</Text>}
        {results?.map((r) => (
          <Card t={t} key={r.id} style={{ gap: 6 }}>
            <Text style={{ color: t.text, fontSize: 16, fontFamily: SERIF, fontWeight: '600' }}>{r.title}</Text>
            {!!r.author && <Text style={{ color: t.sub }}>{r.author}</Text>}
            {measured[r.id] && measured[r.id] !== 'busy'
              ? <Text style={{ color: t.accent }}>{measured[r.id]}</Text>
              : <Button t={t} small ghost icon="bar-chart" label="Zorluğu ölç" loading={measured[r.id] === 'busy'} onPress={() => measure(r)} />}
            <Button t={t} small ghost icon="download" label="İndir ve ekle" onPress={() => onDownload(r)} />
          </Card>
        ))}
          </>
        )}
        <Button t={t} small ghost icon="external-link" label="gutenberg.org sitesini aç" onPress={() => Linking.openURL('https://www.gutenberg.org')} />
        <Text style={{ color: t.sub }}>Japonca: Aozora Bunko'dan "テキストファイル" (ZIP) indirip "Kitap Ekle" ile ekle.</Text>
        <Button t={t} small ghost icon="external-link" label="Aozora Bunko (日本語)" onPress={() => Linking.openURL('https://www.aozora.gr.jp/')} />
      </ScrollView>
    </View>
  );
}

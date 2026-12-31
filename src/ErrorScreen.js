// Beklenmeyen bir hatada beyaz ekran yerine: yeniden dene, yedek al, hatayı gönder
import { Component } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { shareFile, shareText } from './export';
import * as store from './storage';

async function rescue() {
  const [books, words, known, notes, bookmarks, prefs, stats] = await Promise.all([
    store.load('books', []), store.load('words', []), store.load('known', []), store.load('notes', []),
    store.load('bookmarks', {}), store.load('prefs', null), store.load('stats', {})]);
  const full = [];
  for (const { cover, audioReady, audioIds, ...b } of books) full.push({ ...b, paragraphs: await store.loadBook(b.id) });
  await shareFile('kelime-okur-yedek.json', JSON.stringify({ app: 'kelime-okur', version: 1, books: full, words, known, notes, bookmarks, pos: prefs?.pos, stats }), 'application/json');
}

export default class ErrorScreen extends Component {
  state = { error: null, message: '' };

  static getDerivedStateFromError(error) { return { error, message: '' }; }

  render() {
    const { error, message } = this.state;
    if (!error) return this.props.children;
    const button = (label, onPress, ghost) => (
      <Pressable key={label} accessibilityRole="button" onPress={onPress}
        style={{ borderWidth: 2, borderColor: '#175B46', borderRadius: 14, padding: 14, alignItems: 'center', backgroundColor: ghost ? 'transparent' : '#175B46' }}>
        <Text style={{ color: ghost ? '#175B46' : '#FFFFFF', fontWeight: '700' }}>{label}</Text>
      </Pressable>
    );
    return (
      <ScrollView style={{ backgroundColor: '#F4F3EE' }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 14 }}>
        <Text style={{ fontSize: 22, fontWeight: '700', color: '#1F2723' }}>Bir şeyler ters gitti</Text>
        <Text style={{ color: '#5C6660' }}>Kayıtların silinmedi. Yeniden dene; sorun sürerse önce yedek al.</Text>
        {button('Yeniden dene', () => this.setState({ error: null }))}
        {button('Yedek al', () => rescue().catch(() => this.setState({ message: 'Yedek alınamadı.' })), true)}
        {button('Hata ayrıntısını paylaş', () => Promise.resolve(shareText(`Kelime Okur hatası:\n${String(error?.stack || error).slice(0, 1500)}`)).catch(() => {}), true)}
        {!!message && <Text style={{ color: '#B3372C' }}>{message}</Text>}
      </ScrollView>
    );
  }
}

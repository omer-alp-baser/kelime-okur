import { useState } from 'react';
import { WEB } from './platform';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import AudioModal from './AudioModal';
import Cover from './Cover';
import { SCENES, nextTime, timeName } from './card/styles';
import { matches } from './search';
import { difficultyLabel } from './unknown';
import { userLevel } from './level';
import { streak } from './stats';
import { day } from './srs';
import { Button, Card, Choice, Icon, IconButton, Label, SERIF, SearchBox, Sheet, Title } from './ui';

export const STATUSES = [['todo', 'Okunacak'], ['reading', 'Okunuyor'], ['done', 'Bitti']];

export default function Library({ t, notices = [], prefs, books, samples, onOpen, onImport, onLink, onDiscover, onSettings, onDelete, onUpdate, stats, onStats, onPickCover, onRemoveCover, downloads, onDownloadAudio, onDeleteAudio }) {
  const [shelf, setShelf] = useState('all');
  const [editing, setEditing] = useState(null);
  const [tag, setTag] = useState('');
  const [name, setName] = useState('');
  const [listening, setListening] = useState(null);
  const [designs, setDesigns] = useState(false);
  const [query, setQuery] = useState('');
  const [link, setLink] = useState(null); // null: kapalı
  const addLink = () => {
    const url = link.trim();
    if (!url) return;
    setLink(null);
    // "dosya.pdf https://…" gibi yapıştırılanlar olduğu gibi gider
    onLink(/https?:\/\//i.test(url) ? url : `https://${url}`);
  };
  const audible = books.find((b) => b.id === listening && b.audio);
  const minutes = Math.floor((stats[day()]?.seconds || 0) / 60);

  const tags = [...new Set(books.map((b) => b.tag).filter(Boolean))];
  const shelves = [['all', 'Tümü'], ...STATUSES, ...tags.map((x) => [`#${x}`, x])];
  const found = (b) => matches(query, b.title, b.tag);
  const visible = books.filter((b) => found(b) && (shelf === 'all' || (shelf[0] === '#' ? b.tag === shelf.slice(1) : (b.status || 'todo') === shelf)));
  const examples = shelf === 'all' ? samples.filter(found) : [];
  const edited = books.find((b) => b.id === editing);

  const book = (b) => {
    const own = !b.id.startsWith('sample');
    const percent = Math.round((b.progress || 0) * 100);
    const meta = own ? [b.audioIds && !b.audioReady && `Ses iniyor %${downloads[b.id]?.percent || 0}`, STATUSES.find(([v]) => v === (b.status || 'todo'))[1], b.tag, percent > 0 && `%${percent} okundu`].filter(Boolean).join(' • ') : 'Örnek hikâye';
    return (
      <Pressable key={b.id} onPress={() => onOpen(b)} accessibilityRole="button" accessibilityHint="Kitabı açar">
        <Card t={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Cover book={b} />
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text numberOfLines={2} style={{ flexShrink: 1, color: t.text, fontSize: 17, fontFamily: SERIF, fontWeight: '600' }}>{b.title}</Text>
              {!!b.audio && <IconButton t={t} size={32} icon="headphones" name={`${b.title} sesli kitap`} active={!!b.audioReady} onPress={() => setListening(b.id)} />}
            </View>
            <Text style={{ color: t.sub, fontSize: 13 }}>{meta}</Text>
            {!!b.diff && <Text style={{ color: t.accent, fontSize: 12 }}>{difficultyLabel(b.diff, userLevel(prefs, b.diff.lang || b.lang))}</Text>}
            {percent > 0 && (
              <View style={{ height: 4, borderRadius: 2, backgroundColor: t.line }}>
                <View style={{ height: 4, borderRadius: 2, width: `${percent}%`, backgroundColor: t.accent }} />
              </View>
            )}
          </View>
          {own && <IconButton t={t} icon="more-horizontal" name={`${b.title} seçenekleri`} onPress={() => { setEditing(b.id); setTag(b.tag || ''); setName(b.title); }} />}
        </Card>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line }}>
        <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 11, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
          <Image source={require('../assets/mark.png')} style={{ width: 48, height: 48 }} resizeMode="contain" />
        </View>
        <Title t={t} style={{ flex: 1, fontSize: 21 }}>Kelime Okur</Title>
        <IconButton t={t} icon="bar-chart-2" name="İstatistik" onPress={onStats} />
        <IconButton t={t} icon="search" name="Kitap bul" onPress={onDiscover} />
        <IconButton t={t} text="Aa" name="Görünüm" onPress={onSettings} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {notices.map((n) => (
          <Card key={n.icon} t={t} style={{ gap: 8, borderColor: t.accent }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name={n.icon} size={18} color={t.accent} />
              <Text style={{ flex: 1, color: t.text }}>{n.text}</Text>
              <IconButton t={t} size={32} icon="x" name="Bildirimi kapat" onPress={n.onClose} />
            </View>
            <Button t={t} small label={n.action} onPress={n.onAction} />
          </Card>
        ))}
        <Pressable onPress={onImport} accessibilityRole="button"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: t.accent, borderRadius: 16, padding: 18, opacity: pressed ? 0.85 : 1 })}>
          <Icon name="file-plus" size={26} color={t.onAccent} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.onAccent, fontSize: 18, fontWeight: '700' }}>+ Kitap Ekle</Text>
            <Text style={{ color: t.onAccent, opacity: 0.85, fontSize: 13 }}>{WEB ? 'EPUB, MOBI, TXT' : 'EPUB, PDF, MOBI, TXT'}</Text>
          </View>
          <Icon name="chevron-right" size={22} color={t.onAccent} />
        </Pressable>

        {/* Tarayıcı başka siteleri okutmadığı için web sürümünde yok */}
        {!WEB && <Button t={t} small ghost icon="link" label="Bağlantıdan makale ekle" onPress={() => setLink('')} />}

        <Pressable onPress={onStats} accessibilityRole="button">
          <Card t={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
            <Icon name="target" size={18} color={t.accent} />
            <Text style={{ flex: 1, color: t.text }}>Bugün {minutes} / {prefs.goal} dk · {streak(stats)} gün üst üste</Text>
            <Icon name="chevron-right" size={18} color={t.sub} />
          </Card>
        </Pressable>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {shelves.map(([v, name]) => <Button key={v} t={t} small ghost={shelf !== v} label={name} onPress={() => setShelf(v)} />)}
        </ScrollView>
        <SearchBox t={t} value={query} onChange={setQuery} placeholder="Kitaplarında ara" />
        {!!query && visible.length + examples.length === 0 && <Text style={{ color: t.sub }}>Aramana uyan kitap yok.</Text>}
        {!query && visible.length === 0 && <Text style={{ color: t.sub }}>{books.length ? 'Bu rafta kitap yok. Kitabın üç nokta düğmesinden rafını seçebilirsin.' : `Henüz kitap eklemedin. “Kitap Ekle”ye dokun ${WEB ? 'ya da indirdiğin bir EPUB’u ekle' : 'ya da yukarıdaki aramadan ücretsiz klasik indir'}.`}</Text>}
        {visible.map(book)}
        {examples.length > 0 && <Label t={t}>Örnek hikâyeler</Label>}
        {examples.map(book)}
        <Text style={{ textAlign: 'center', color: t.sub, marginTop: 8 }}>Yapımcı: Ömer Alp Başer</Text>
      </ScrollView>

      {audible && (
        <AudioModal t={t} book={audible} progress={downloads[audible.id]} onDownload={() => onDownloadAudio(audible)}
          onDelete={() => onDeleteAudio(audible)} onVoice={(voice) => onUpdate(audible.id, { voice })} onClose={() => setListening(null)} />
      )}

      {link !== null && (
        <Sheet t={t} prefs={prefs} title="Makale ekle" onClose={() => setLink(null)}>
          <Text style={{ color: t.sub }}>Yazının ya da PDF’in bağlantısını yapıştır. Tarayıcıda "Paylaş → Kelime Okur" demen de yeterli.</Text>
          <TextInput value={link} onChangeText={setLink} onSubmitEditing={addLink} autoFocus autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://…" placeholderTextColor={t.sub}
            style={{ borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, color: t.text }} />
          <Button t={t} icon="download" label="Yazıyı getir" onPress={addLink} disabled={!link.trim()} />
        </Sheet>
      )}

      {edited && (
        <Sheet t={t} prefs={prefs} title={edited.title} onClose={() => setEditing(null)}>
          <Label t={t} icon="edit-2">Kitabın adı</Label>
          <TextInput value={name} onChangeText={setName} style={{ borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, color: t.text }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Cover book={edited} width={60} />
            <View style={{ flex: 1, gap: 8 }}>
              <Button t={t} small ghost icon="image" label="Kapak resmi seç" onPress={() => onPickCover(edited)} />
              <Button t={t} small ghost={!designs} icon="layout" label="Kapak tasarımları" onPress={() => setDesigns(!designs)} />
              {!!edited.cover && <Button t={t} small ghost icon="x" label="Resmi kaldır" onPress={() => onRemoveCover(edited)} />}
            </View>
          </View>
          {designs && (
            <>
              <Text style={{ color: t.sub, fontSize: 12 }}>İpucu: seçili manzaraya tekrar dokunarak gündüz, gün batımı ve gece arasında geçiş yapabilirsin.</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {[[undefined, 'Varsayılan'], ...SCENES].map(([id, label]) => {
                  const chosen = edited.design === id;
                  const time = (chosen && edited.designTime) || 'dusk';
                  return (
                    <Pressable key={label} accessibilityLabel={`Tasarım: ${label}`} style={{ alignItems: 'center', gap: 4, width: 72 }}
                      onPress={() => onUpdate(edited.id, { design: id, designTime: chosen && id ? nextTime(time) : 'dusk' })}>
                      <View style={{ padding: 3, borderRadius: 10, borderWidth: 2, borderColor: chosen ? t.accent : 'transparent' }}>
                        <Cover book={{ ...edited, design: id, designTime: time }} width={60} />
                      </View>
                      <Text numberOfLines={1} style={{ color: t.sub, fontSize: 11 }}>{label}</Text>
                      {chosen && !!id && <Text style={{ color: t.accent, fontSize: 11, fontWeight: '700' }}>{timeName(time)}</Text>}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </>
          )}
          <Choice t={t} label="Raf" icon="bookmark" value={edited.status || 'todo'} options={STATUSES} onChange={(status) => onUpdate(edited.id, { status })} />
          <Label t={t} icon="tag">Kategori (ör. roman, polisiye)</Label>
          <TextInput value={tag} onChangeText={setTag} placeholder="İsteğe bağlı" placeholderTextColor={t.sub}
            style={{ borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, color: t.text }} />
          <Button t={t} icon="check" label="Kaydet" onPress={() => { onUpdate(edited.id, { tag: tag.trim(), title: name.trim() || edited.title }); setEditing(null); }} />
          <Button t={t} ghost icon="trash-2" label="Kitabı sil" onPress={() => { setEditing(null); onDelete(edited); }} />
        </Sheet>
      )}
    </View>
  );
}

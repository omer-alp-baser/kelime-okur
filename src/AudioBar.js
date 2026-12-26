// İndirilen sesli kitabın oynatıcısı; ekran kapalıyken ve kilit ekranından da çalışır
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import Cover from './Cover';
import { setAudioModeAsync, useAudioPlaylist, useAudioPlaylistStatus } from 'expo-audio';
import { clock } from './librivox';
import { audioUri } from './storage';
import { Button, IconButton } from './ui';

const SLEEP = [['Kapalı', 0], ['15 dk', 15], ['30 dk', 30], ['45 dk', 45], ['60 dk', 60], ['Bölüm sonu', 'end']];

export default function AudioBar({ t, book, from, onSave, onRobot }) {
  const { sections } = book.audio;
  const [sources] = useState(() => sections.map((_, i) => ({ uri: audioUri(book.id, i) })));
  const player = useAudioPlaylist({ sources });
  const status = useAudioPlaylistStatus(player);
  const [sleep, setSleep] = useState(0); // 0 | dakika | 'end'
  const [open, setOpen] = useState(false);
  const position = useRef(from);
  const saved = useRef(from.time);
  const timer = useRef({ sleep: 0, until: 0 });
  const started = useRef(false);
  const art = useRef(null);
  const artwork = useRef(null); // kilit ekranındaki kapak resmi

  const about = (index) => ({ title: sections[index].title, artist: book.title, albumTitle: 'Kelime Okur', ...(artwork.current && { artworkUrl: artwork.current }) });
  useEffect(() => {
    let gone = false;
    // Arka planda çalma ve kilit ekranı düğmeleri için
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {}).then(() => {
      if (gone) return;
      player.skipTo(from.index);
      if (from.time > 0) player.seekTo(from.time);
      player.setActiveForLockScreen?.(true, about(from.index), { showSeekForward: true, showSeekBackward: true, seekForwardIntervalSeconds: 15, seekBackwardIntervalSeconds: 15 });
      player.play();
      started.current = true;
      // Kapak çizildikten sonra resmi alınır
      setTimeout(() => captureRef(art, { format: 'png', result: 'tmpfile' }).then((uri) => {
        if (gone) return;
        artwork.current = uri.startsWith('file:') ? uri : `file://${uri}`;
        player.updateLockScreenMetadata?.(about(position.current.index));
      }).catch(() => {}), 800);
    });
    // Arka planda zamanlayıcılar durduğu için her şey oynatıcının bildirimleriyle yapılır
    const listener = player.addListener('playlistStatusUpdate', (s) => {
      if (!started.current) return;
      if (timer.current.until && Date.now() >= timer.current.until) { timer.current = { sleep: 0, until: 0 }; setSleep(0); player.pause(); }
      if (s.currentIndex !== position.current.index) {
        position.current = { index: s.currentIndex, time: s.currentTime };
        saved.current = 0;
        player.updateLockScreenMetadata?.(about(s.currentIndex));
        onSave(position.current);
        if (timer.current.sleep === 'end') { timer.current = { sleep: 0, until: 0 }; setSleep(0); player.pause(); }
        return;
      }
      position.current = { index: s.currentIndex, time: s.currentTime };
      if (Math.abs(s.currentTime - saved.current) > 10) { saved.current = s.currentTime; onSave(position.current); }
    });
    return () => { gone = true; listener.remove(); onSave(position.current); };
  }, []);

  const choose = (value) => {
    timer.current = { sleep: value, until: typeof value === 'number' && value ? Date.now() + value * 60000 : 0 };
    setSleep(value);
    setOpen(false);
  };
  const go = (index) => { timer.current.sleep === 'end' && choose(0); player.skipTo(index); player.play(); };
  // Hız kilit ekranından da değişebildiği için oynatıcıdan okunur
  const rate = Math.round((status.playbackRate || 1) * 100) / 100;
  const speed = (value) => { player.playbackRate = value; };
  const seek = (by) => player.seekTo(Math.max(0, status.currentTime + by));
  const index = status.currentIndex || 0;
  return (
    <View style={{ gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 1, borderColor: t.line }}>
      {/* Kilit ekranı için ekran dışında çizilen kare kapak */}
      <View style={{ position: 'absolute', left: -2000, top: 0 }} pointerEvents="none" importantForAccessibility="no-hide-descendants">
        <View ref={art} collapsable={false} style={{ width: 300, height: 300, alignItems: 'center', justifyContent: 'center', backgroundColor: '#14201C' }}>
          <Cover book={book} width={200} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <IconButton t={t} size={36} icon="skip-back" name="Önceki bölüm" disabled={index === 0} onPress={() => go(index - 1)} />
        <Text numberOfLines={1} style={{ flex: 1, textAlign: 'center', color: t.sub }}>{index + 1}/{sections.length} · {sections[index].title}</Text>
        <IconButton t={t} size={36} icon="skip-forward" name="Sonraki bölüm" disabled={index === sections.length - 1} onPress={() => go(index + 1)} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Button t={t} small ghost label="−15 sn" onPress={() => seek(-15)} />
        <IconButton t={t} size={40} icon={status.playing ? 'pause' : 'play'} name={status.playing ? 'Sesi duraklat' : 'Sesi sürdür'} onPress={() => (status.playing ? player.pause() : player.play())} />
        <Button t={t} small ghost label="+30 sn" onPress={() => seek(30)} />
      </View>
      <Text style={{ textAlign: 'center', color: t.text, fontVariant: ['tabular-nums'] }}>{clock(status.currentTime)} / {clock(status.duration)}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 8 }}>
        <Button t={t} small ghost label={`Hız ${rate}×`} onPress={() => speed({ 1: 1.25, 1.25: 0.8, 0.8: 1 }[rate])} />
        <Button t={t} small ghost={!sleep} icon="moon" label={sleep === 'end' ? 'Bölüm sonu' : sleep ? `${sleep} dk` : 'Uyku'} onPress={() => setOpen(!open)} />
        <Button t={t} small ghost icon="cpu" label="Robot ses" onPress={onRobot} />
      </View>
      {open && (
        <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 6 }}>
          {SLEEP.map(([name, value]) => <Button key={name} t={t} small ghost={sleep !== value} label={name} onPress={() => choose(value)} />)}
        </View>
      )}
    </View>
  );
}

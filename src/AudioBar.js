// İndirilen sesli kitabın oynatıcısı; ekran kapalıyken ve kilit ekranından da çalışır
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import Cover from './Cover';
import { setAudioModeAsync, useAudioPlaylist, useAudioPlaylistStatus } from 'expo-audio';
import { clock } from './librivox';
import { audioUri } from './storage';
import { Button, Icon, IconButton } from './ui';

const SLEEP = [['Kapalı', 0], ['15 dk', 15], ['30 dk', 30], ['45 dk', 45], ['60 dk', 60], ['Bölüm sonu', 'end']];

const REPEATS = { off: 'Tekrar: Kapalı', last: 'Son 15 sn', section: 'Tekrar: Bölüm' };

export default function AudioBar({ t, book, from, onSave, onRobot, onTick, follow, onFollow, onSync, auto, small, onSmall }) {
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
  const [repeat, setRepeat] = useState('off'); // 'off' | 'last' (son 15 sn) | 'section'
  const loop = useRef(null); // tekrar edilen aralık { from, to }
  const tick = useRef(onTick);
  tick.current = onTick;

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
      tick.current?.({ index: s.currentIndex, time: s.currentTime, duration: s.duration });
      if (loop.current && s.currentTime >= loop.current.to) player.seekTo(loop.current.from);
      if (timer.current.until && Date.now() >= timer.current.until) { timer.current = { sleep: 0, until: 0 }; setSleep(0); player.pause(); }
      if (s.currentIndex !== position.current.index) {
        if (loop.current) { loop.current = null; setRepeat('off'); }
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

  const repeatAs = (mode) => {
    const at = status.currentTime;
    loop.current = mode === 'last' ? { from: Math.max(0, at - 15), to: Math.max(2, at) } : null;
    if (loop.current) player.seekTo(loop.current.from);
    player.loop = mode === 'section' ? 'single' : 'none';
    // Bölüm tekrar ederken "bölüm sonunda uyu" hiç gerçekleşmez
    if (mode === 'section' && timer.current.sleep === 'end') choose(0);
    setRepeat(mode);
  };
  const unloop = () => { if (loop.current) { loop.current = null; setRepeat('off'); } };
  const choose = (value) => {
    if (value === 'end' && repeat === 'section') { player.loop = 'none'; setRepeat('off'); }
    timer.current = { sleep: value, until: typeof value === 'number' && value ? Date.now() + value * 60000 : 0 };
    setSleep(value);
    setOpen(false);
  };
  const go = (index) => { unloop(); timer.current.sleep === 'end' && choose(0); player.skipTo(index); player.play(); };
  // Hız kilit ekranından da değişebildiği için oynatıcıdan okunur
  const rate = Math.round((status.playbackRate || 1) * 100) / 100;
  const speed = (value) => { player.playbackRate = value; };
  const seek = (by) => { unloop(); player.seekTo(Math.max(0, status.currentTime + by)); };
  const index = status.currentIndex || 0;
  return (
    <View style={{ gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 1, borderColor: t.line }}>
      {/* Kilit ekranı için ekran dışında çizilen kare kapak */}
      <View style={{ position: 'absolute', left: -2000, top: 0 }} pointerEvents="none" importantForAccessibility="no-hide-descendants">
        <View ref={art} collapsable={false} style={{ width: 300, height: 300, alignItems: 'center', justifyContent: 'center', backgroundColor: '#14201C' }}>
          <Cover book={book} width={200} />
        </View>
      </View>
      {small ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <IconButton t={t} size={36} icon={status.playing ? 'pause' : 'play'} name={status.playing ? 'Sesi duraklat' : 'Sesi sürdür'} onPress={() => (status.playing ? player.pause() : player.play())} />
          <Pressable accessibilityRole="button" accessibilityLabel="Oynatıcıyı büyüt" onPress={() => onSmall(false)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 }}>
            <Text numberOfLines={1} style={{ flex: 1, color: t.sub }}>{index + 1}/{sections.length} · {sections[index].title}</Text>
            <Text style={{ color: t.text, fontVariant: ['tabular-nums'] }}>{clock(status.currentTime)}</Text>
            <Icon name="chevron-up" size={20} color={t.sub} />
          </Pressable>
        </View>
      ) : (<>
      <Pressable accessibilityRole="button" accessibilityLabel="Oynatıcıyı küçült" hitSlop={8} onPress={() => { setOpen(false); onSmall(true); }} style={{ alignSelf: 'stretch', alignItems: 'center' }}>
        <Icon name="chevron-down" size={22} color={t.sub} />
      </Pressable>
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
        <Button t={t} small ghost={repeat === 'off'} icon="repeat" label={REPEATS[repeat]} onPress={() => repeatAs({ off: 'last', last: 'section', section: 'off' }[repeat])} />
        <Button t={t} small ghost={!follow} icon="crosshair" label={follow ? 'Takip açık' : 'Yeri takip et'} onPress={onFollow} />
        <Button t={t} small ghost icon="anchor" label="Buradan eşitle" onPress={onSync} />
        {auto && <Button t={t} small ghost={!auto.on} icon="zap" label={auto.on ? 'Otomatik eşitleme açık' : 'Otomatik eşitle'} onPress={auto.open} />}
        <Button t={t} small ghost icon="cpu" label="Robot ses" onPress={onRobot} />
      </View>
      {!!auto?.text && <Text style={{ textAlign: 'center', color: t.sub, fontSize: 13 }}>{auto.text}</Text>}
      {open && (
        <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 6 }}>
          {SLEEP.map(([name, value]) => <Button key={name} t={t} small ghost={sleep !== value} label={name} onPress={() => choose(value)} />)}
        </View>
      )}
      </>)}
    </View>
  );
}

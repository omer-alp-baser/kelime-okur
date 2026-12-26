// İndirilen sesli kitabın oynatıcısı
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useKeepAwake } from 'expo-keep-awake';
import { clock } from './librivox';
import { audioUri } from './storage';
import { Button, IconButton } from './ui';

function Track({ t, uri, start, rate, onTime, onEnd }) {
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);
  const begun = useRef(false);
  useEffect(() => {
    if (!status.isLoaded || begun.current) return;
    begun.current = true;
    if (start > 0) player.seekTo(start);
    player.setPlaybackRate(rate, 'high');
    player.play();
  }, [status.isLoaded]);
  useEffect(() => { if (begun.current) player.setPlaybackRate(rate, 'high'); }, [rate]);
  useEffect(() => { if (begun.current) onTime(status.currentTime); }, [status.currentTime]);
  useEffect(() => { if (status.didJustFinish) onEnd(); }, [status.didJustFinish]);
  const seek = (by) => player.seekTo(Math.max(0, status.currentTime + by));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      <Button t={t} small ghost label="−15 sn" onPress={() => seek(-15)} />
      <Text style={{ color: t.text, fontVariant: ['tabular-nums'] }}>{clock(status.currentTime)} / {clock(status.duration)}</Text>
      <Button t={t} small ghost label="+30 sn" onPress={() => seek(30)} />
    </View>
  );
}

export default function AudioBar({ t, book, onSave, onRobot }) {
  useKeepAwake(); // ekran kapanınca ses kesilmesin
  const { sections } = book.audio;
  const [at, setAt] = useState(() => ({ index: Math.min(book.audioAt?.index || 0, sections.length - 1), start: book.audioAt?.time || 0 }));
  const [rate, setRate] = useState(1);
  const position = useRef({ index: at.index, time: at.start });
  const saved = useRef(0);
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    return () => onSave(position.current);
  }, []);
  const go = (index) => { position.current = { index, time: 0 }; onSave(position.current); setAt({ index, start: 0 }); };
  const onTime = (time) => {
    position.current = { index: at.index, time };
    if (Math.abs(time - saved.current) > 10) { saved.current = time; onSave(position.current); }
  };
  return (
    <View style={{ gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 1, borderColor: t.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <IconButton t={t} size={36} icon="skip-back" name="Önceki bölüm" disabled={at.index === 0} onPress={() => go(at.index - 1)} />
        <Text numberOfLines={1} style={{ flex: 1, textAlign: 'center', color: t.sub }}>{at.index + 1}/{sections.length} · {sections[at.index].title}</Text>
        <IconButton t={t} size={36} icon="skip-forward" name="Sonraki bölüm" disabled={at.index === sections.length - 1} onPress={() => go(at.index + 1)} />
      </View>
      <Track key={at.index} t={t} uri={audioUri(book.id, at.index)} start={at.start} rate={rate} onTime={onTime}
        onEnd={() => at.index < sections.length - 1 && go(at.index + 1)} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
        {[[0.8, '0.8×'], [1, '1×'], [1.25, '1.25×']].map(([v, name]) => <Button key={v} t={t} small ghost={rate !== v} label={name} onPress={() => setRate(v)} />)}
        <Button t={t} small ghost icon="cpu" label="Robot ses" onPress={onRobot} />
      </View>
    </View>
  );
}

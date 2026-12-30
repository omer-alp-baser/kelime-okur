// Gölgeleme: cümleyi dinle, kendin söyle; telefondaki model ne anladığını yazar
import { useEffect, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import * as Speech from 'expo-speech';
import { downloadModel, listen, modelReady } from './autosync';
import { compare, units } from './exercise';
import { speechOf } from './lang';
import { Button, Card, Loading, SERIF } from './ui';

export default function Shadow({ t, lang, sentence, onDone }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [step, setStep] = useState('ready'); // ready | record | work | result
  const [percent, setPercent] = useState(null);
  const [heard, setHeard] = useState('');
  const [error, setError] = useState('');
  const limit = useRef(null);
  const alive = useRef(true);
  useEffect(() => () => {
    alive.current = false;
    clearTimeout(limit.current);
    Speech.stop();
    setAudioModeAsync({ allowsRecording: false }).catch(() => {});
  }, []);
  const say = (rate) => { Speech.stop(); Speech.speak(sentence, { language: speechOf(lang), rate }); };

  const stop = async () => {
    clearTimeout(limit.current);
    setStep('work');
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      const segments = await listen(recorder.uri, 0, 20, lang);
      if (!alive.current) return;
      setHeard(segments.map((s) => s.text).join(' ').replace(/\[[^\]]*\]|\([^)]*\)/g, '').trim());
      setStep('result');
    } catch {
      if (alive.current) { setError('Kayıt çözülemedi. Bir daha dene.'); setStep('ready'); }
    }
  };
  const record = async () => {
    setError('');
    Speech.stop();
    try {
      const { granted } = await AudioModule.requestRecordingPermissionsAsync();
      if (!granted) { setError('Mikrofon izni yok. Telefon ayarlarından Kelime Okur için mikrofona izin ver.'); return; }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setStep('record');
      limit.current = setTimeout(stop, 20000);
    } catch { setError('Mikrofon açılamadı.'); }
  };
  const download = async () => {
    setError('');
    setPercent(0);
    try { await downloadModel(setPercent); } catch { setError('Model indirilemedi. İnternet bağlantını kontrol et.'); }
    if (alive.current) setPercent(null);
  };

  const words = units(sentence, lang);
  const result = step === 'result' ? compare(words, units(heard, lang)) : null;
  const score = result ? Math.round((result.right / Math.max(1, words.length)) * 100) : 0;
  return (
    <>
      <Card t={t} style={{ gap: 12, alignItems: 'center' }}>
        <Text style={{ color: t.sub, textAlign: 'center' }}>Dinle, sonra aynı cümleyi sen söyle.</Text>
        <Text style={{ color: t.text, fontSize: 20, lineHeight: 30, fontFamily: SERIF, textAlign: 'center' }}>{sentence}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button t={t} small ghost icon="volume-2" label="Dinle" onPress={() => say(1)} />
          <Button t={t} small ghost icon="volume-1" label="Yavaş" onPress={() => say(0.7)} />
        </View>
      </Card>
      {!!error && <Text style={{ color: '#D2463C', textAlign: 'center' }}>{error}</Text>}
      {!modelReady() && Platform.OS !== 'web' ? (
        <>
          <Text style={{ color: t.sub, textAlign: 'center' }}>Konuşmanı tanımak için bir kez yaklaşık 32 MB model iner. Sesin telefondan çıkmaz.</Text>
          <Button t={t} icon="download" label={percent == null ? 'Modeli indir' : `İniyor… %${percent}`} disabled={percent != null} onPress={download} />
        </>
      ) : step === 'record' ? <Button t={t} icon="square" label="Bitirdim" onPress={stop} />
        : step === 'work' ? <Loading t={t} label="Dinliyorum…" />
          : <Button t={t} ghost={step === 'result'} icon="mic" label={step === 'result' ? 'Bir daha söyle' : 'Konuş'} onPress={record} />}
      {result && (
        <Card t={t} style={{ gap: 8, alignItems: 'center' }}>
          <Text style={{ color: t.accent, fontSize: 26, fontWeight: '700' }}>%{score}</Text>
          <Text style={{ fontSize: 18, lineHeight: 28, textAlign: 'center' }}>
            {words.map((w, i) => <Text key={i} style={{ color: result.hit[i] ? t.accent : '#D2463C', textDecorationLine: result.hit[i] ? 'none' : 'underline' }}>{w}{lang === 'ja' ? '' : ' '}</Text>)}
          </Text>
          <Text style={{ color: t.sub, textAlign: 'center' }}>{heard ? `Anlaşılan: ${heard}` : 'Seni duyamadım.'}</Text>
          <Text style={{ color: t.sub, fontSize: 12, textAlign: 'center' }}>Kırmızı kelimeler anlaşılamadı. Bu bir aksan notu değildir.</Text>
        </Card>
      )}
      <Button t={t} icon="arrow-right" label={result ? 'Devam' : 'Bu cümleyi geç'} ghost={!result} disabled={step === 'record' || step === 'work'} onPress={() => onDone(result ? score >= 70 : null)} />
    </>
  );
}

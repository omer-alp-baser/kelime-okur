import { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import * as Speech from 'expo-speech';
import { day, isDue, since } from './srs';
import { speechOf } from './lang';
import { wordLang } from './wordlang';
import { choices, cloze, isRight } from './practice';
import { Button, Card, Choice, Empty, SERIF } from './ui';
import Practice from './Practice';

const MODES = [['card', 'Kart'], ['pick', 'Çoktan seçmeli'], ['listen', 'Dinle yaz'], ['cloze', 'Boşluk doldur']];
// Kart sayısı azken seçenekleri tamamlamak için
const FILLERS = ['deniz', 'anahtar', 'yavaşça', 'cesur', 'hatırlamak', 'pencere', 'sessiz', 'yolculuk'].map((meaning) => ({ meaning, lang: '-' }));
const say = (card) => { Speech.stop(); Speech.speak(card.reading || card.word, { language: speechOf(wordLang(card)) }); };

// Kelimeyi ilk gördüğün cümle, kelime vurgulu
const Sentence = ({ t, card }) => {
  const gap = cloze(card);
  const [before, after] = gap ? gap.text.split('_____') : [card.sentence, ''];
  return (
    <Text style={{ color: t.text, fontSize: 18, lineHeight: 27, textAlign: 'center', fontFamily: SERIF }}>
      {before}{!!gap && <Text style={{ color: t.accent, fontWeight: '700' }}>{gap.answer}</Text>}{after}
    </Text>
  );
};

const VIEWS = [['cards', 'Kart tekrarı'], ['practice', 'Alıştırmalar']];

export default function Review({ t, saved, onReview, data, onActivity, onLapse }) {
  const [view, setView] = useState('cards');
  const [mode, setMode] = useState('card');
  const [shown, setShown] = useState(false);
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null); // oyunlarda cevap: { ok, picked }
  const [turn, setTurn] = useState(0);
  const due = saved.filter((c) => isDue(c));
  // Tekrar günü gelen yoksa oyunlar alıştırma olarak oynanır; tekrar takvimi değişmez
  const practice = due.length === 0 && mode !== 'card';
  const pool = (practice ? saved : due).filter((c) => mode !== 'cloze' || cloze(c));
  const card = pool[practice ? turn % Math.max(1, pool.length) : 0];
  const next = saved.map((c) => c.due).filter((d) => d && d > day()).sort()[0];
  const options = useMemo(() => (card && mode === 'pick' ? choices(card, [...saved, ...FILLERS]) : []), [card?.word, card?.lang, mode, turn]);

  const reset = () => { setShown(false); setInput(''); setResult(null); };
  const answer = (knew) => {
    reset();
    setTurn((n) => n + 1);
    if (!practice) onReview(card, knew);
  };
  const gap = card && mode === 'cloze' ? cloze(card) : null;
  const check = () => input.trim() && setResult({ ok: mode === 'cloze' ? isRight(input, gap.answer, card.word) : isRight(input, card.word, card.form, card.reading) });

  const body = () => {
    if (!card) {
      return (
        <Empty t={t} icon="check-circle" title={saved.length && mode === 'cloze' && (practice || due.length) ? 'Cümlesi olan kart yok' : 'Bugünlük tekrar yok'}>
          {next ? `Sıradaki tekrar: ${next.split('-').reverse().join('.')}. Oyunlarla alıştırma yapabilirsin.` : 'Okurken kelime kaydet; ertesi gün burada kart olarak karşına çıkar.'}
        </Empty>
      );
    }
    return (
      <>
        <Text style={{ color: t.sub }}>{practice ? 'Alıştırma (tekrar takvimini etkilemez)' : `Bugün ${due.length} kart kaldı`}</Text>
        <Card t={t} style={{ gap: 14, minHeight: 200, justifyContent: 'center', alignItems: 'center' }}>
          {(mode === 'card' || mode === 'pick') && <Text style={{ color: t.text, fontSize: 34, fontWeight: '700', fontFamily: SERIF }}>{card.word}</Text>}
          {mode === 'card' && !!card.sentence && <Sentence t={t} card={card} />}
          {mode === 'card' && !!(card.from || card.added) && <Text style={{ color: t.sub, fontSize: 12, textAlign: 'center' }}>{[card.from, since(card.added)].filter(Boolean).join(' · ')}</Text>}
          {mode === 'card' && shown && !!card.reading && <Text style={{ color: t.text, fontSize: 22 }}>{card.reading}</Text>}
          {mode === 'card' && shown && <Text style={{ color: t.accent, fontSize: 20, textAlign: 'center' }}>{card.meaning}</Text>}
          {mode === 'listen' && <Text style={{ color: t.sub, textAlign: 'center' }}>Dinle ve duyduğun kelimeyi yaz.</Text>}
          {mode === 'cloze' && <Text style={{ color: t.text, fontSize: 19, lineHeight: 28, textAlign: 'center', fontFamily: SERIF }}>{gap.text}</Text>}
          {mode === 'cloze' && <Text style={{ color: t.accent, textAlign: 'center' }}>{card.meaning}</Text>}
          {mode !== 'cloze' && <Button t={t} small ghost icon="volume-2" label="Dinle" onPress={() => say(card)} />}
        </Card>

        {mode === 'card' && (shown ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button t={t} ghost flex={1} icon="x" label="Bilemedim" onPress={() => answer(false)} />
            <Button t={t} flex={1} icon="check" label="Bildim" onPress={() => answer(true)} />
          </View>
        ) : <Button t={t} icon="eye" label="Anlamı göster" onPress={() => setShown(true)} />)}

        {mode === 'pick' && options.map((o) => (
          <Button key={o} t={t} ghost={!(result && o === card.meaning)} label={o} icon={result && o === card.meaning ? 'check' : result?.picked === o ? 'x' : undefined}
            onPress={() => !result && setResult({ ok: o === card.meaning, picked: o })} />
        ))}

        {(mode === 'listen' || mode === 'cloze') && !result && (
          <>
            <TextInput value={input} onChangeText={setInput} onSubmitEditing={check} autoCapitalize="none" autoCorrect={false} placeholder="Cevabını yaz" placeholderTextColor={t.sub}
              style={{ borderWidth: 1, borderColor: t.line, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 10, color: t.text, backgroundColor: t.card, fontSize: 18 }} />
            <Button t={t} icon="check" label="Kontrol et" onPress={check} />
          </>
        )}

        {mode !== 'card' && result && (
          <>
            <Card t={t} style={{ gap: 4, alignItems: 'center', borderColor: result.ok ? t.accent : '#B3261E' }}>
              <Text style={{ color: result.ok ? t.accent : '#D2463C', fontSize: 18, fontWeight: '700' }}>{result.ok ? 'Doğru' : 'Yanlış'}</Text>
              <Text style={{ color: t.text, fontSize: 17, textAlign: 'center' }}>{gap?.answer || card.word}{card.reading ? `【${card.reading}】` : ''}: {card.meaning}</Text>
            </Card>
            <Button t={t} icon="arrow-right" label="Devam" onPress={() => answer(result.ok)} />
          </>
        )}
      </>
    );
  };

  const header = <Choice t={t} value={view} options={VIEWS} onChange={(v) => { setView(v); reset(); }} />;
  if (view === 'practice') return <Practice t={t} data={data} header={header} onActivity={onActivity} onLapse={onLapse} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
      {header}
      {saved.length > 0 && <Choice t={t} value={mode} options={MODES} onChange={(v) => { setMode(v); reset(); }} />}
      {body()}
    </ScrollView>
  );
}

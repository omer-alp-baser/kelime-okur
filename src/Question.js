// Tek bir alıştırma sorusu. onDone(true | false | null): null puana katılmaz.
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import * as Speech from 'expo-speech';
import { compare, sameOrder, units } from './exercise';
import { speechOf } from './lang';
import { isRight } from './practice';
import Shadow from './Shadow';
import { Button, Card, SERIF } from './ui';

const BAD = '#D2463C';

function Verdict({ t, ok, children, onNext }) {
  return (
    <>
      <Card t={t} style={{ gap: 4, alignItems: 'center', borderColor: ok ? t.accent : BAD }}>
        <Text style={{ color: ok ? t.accent : BAD, fontSize: 18, fontWeight: '700' }}>{ok ? 'Doğru' : 'Yanlış'}</Text>
        {!!children && <Text style={{ color: t.text, fontSize: 17, textAlign: 'center' }}>{children}</Text>}
      </Card>
      <Button t={t} icon="arrow-right" label="Devam" onPress={onNext} />
    </>
  );
}

const Input = ({ t, value, onChange, onSubmit, placeholder, multiline }) => (
  <TextInput value={value} onChangeText={onChange} onSubmitEditing={onSubmit} submitBehavior="blurAndSubmit" autoCapitalize="none" autoCorrect={false} multiline={multiline} placeholder={placeholder} placeholderTextColor={t.sub}
    style={{ borderWidth: 1, borderColor: t.line, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10, color: t.text, backgroundColor: t.card, fontSize: 18 }} />
);

const Chip = ({ t, text, onPress, dim }) => (
  <Pressable onPress={onPress} disabled={dim} accessibilityRole="button"
    style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14, borderWidth: 1, borderColor: t.line, backgroundColor: t.card, opacity: dim ? 0.25 : 1 }}>
    <Text style={{ color: t.text, fontSize: 17 }}>{text}</Text>
  </Pressable>
);

function Choose({ t, title, sub, options, answer, note, onDone, row }) {
  const [picked, setPicked] = useState(null);
  return (
    <>
      <Card t={t} style={{ gap: 8, alignItems: 'center', paddingVertical: 24 }}>
        <Text style={{ color: t.text, fontSize: 32, fontWeight: '700', fontFamily: SERIF, textAlign: 'center' }}>{title}</Text>
        {!!sub && <Text style={{ color: t.sub, textAlign: 'center' }}>{sub}</Text>}
      </Card>
      <View style={{ flexDirection: row ? 'row' : 'column', gap: 10 }}>
        {options.map((o) => (
          <Button key={o} t={t} flex={row ? 1 : undefined} ghost={!(picked && o === answer)} label={o} icon={picked && o === answer ? 'check' : picked === o ? 'x' : undefined} onPress={() => !picked && setPicked(o)} />
        ))}
      </View>
      {picked && <Verdict t={t} ok={picked === answer} onNext={() => onDone(picked === answer)}>{note}</Verdict>}
    </>
  );
}

function Verb({ t, q, onDone }) {
  const [input, setInput] = useState('');
  const [ok, setOk] = useState(null);
  const check = () => input.trim() && setOk(isRight(input, ...q.answers));
  return (
    <>
      <Card t={t} style={{ gap: 8, alignItems: 'center', paddingVertical: 24 }}>
        <Text style={{ color: t.text, fontSize: 32, fontWeight: '700', fontFamily: SERIF }}>{q.word}</Text>
        <Text style={{ color: t.sub }}>{q.meaning}</Text>
        <Text style={{ color: t.accent, fontWeight: '700' }}>{q.label}</Text>
      </Card>
      {ok == null ? (
        <>
          <Input t={t} value={input} onChange={setInput} onSubmit={check} placeholder="Fiilin bu biçimini yaz" />
          <Button t={t} icon="check" label="Kontrol et" onPress={check} />
        </>
      ) : <Verdict t={t} ok={ok} onNext={() => onDone(ok)}>{q.word} → {q.answers.join(' / ')}</Verdict>}
    </>
  );
}

function Build({ t, lang, q, onDone }) {
  const [order, setOrder] = useState([]);
  const [ok, setOk] = useState(null);
  const used = new Set(order.map((c) => c.id));
  return (
    <>
      <Text style={{ color: t.sub, textAlign: 'center' }}>Kelimelere sırayla dokunup cümleyi kur.</Text>
      <Card t={t} style={{ minHeight: 110, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start', gap: 8 }}>
        {order.map((c) => <Chip key={c.id} t={t} text={c.text} onPress={() => ok == null && setOrder(order.filter((x) => x !== c))} />)}
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {q.chips.map((c) => <Chip key={c.id} t={t} text={c.text} dim={used.has(c.id)} onPress={() => ok == null && setOrder([...order, c])} />)}
      </View>
      {ok == null
        ? <Button t={t} icon="check" label="Kontrol et" disabled={order.length !== q.chips.length} onPress={() => setOk(sameOrder(order, q.words))} />
        : <Verdict t={t} ok={ok} onNext={() => onDone(ok)}>{q.sentence}</Verdict>}
    </>
  );
}

function Dictation({ t, lang, q, onDone }) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);
  const say = (rate = 1) => { Speech.stop(); Speech.speak(q.sentence, { language: speechOf(lang), rate }); };
  useEffect(() => { say(); return () => { Speech.stop(); }; }, []);
  const words = units(q.sentence, lang);
  const check = () => input.trim() && setResult(compare(words, units(input, lang)));
  return (
    <>
      <Card t={t} style={{ gap: 10, alignItems: 'center', paddingVertical: 20 }}>
        <Text style={{ color: t.sub, textAlign: 'center' }}>Dinlediğin cümlenin tamamını yaz.</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button t={t} small icon="volume-2" label="Dinle" onPress={() => say(1)} />
          <Button t={t} small ghost icon="volume-1" label="Yavaş" onPress={() => say(0.6)} />
        </View>
      </Card>
      {!result ? (
        <>
          <Input t={t} multiline value={input} onChange={setInput} onSubmit={check} placeholder="Duyduğunu yaz" />
          <Button t={t} icon="check" label="Kontrol et" onPress={check} />
        </>
      ) : (
        <>
          <Card t={t} style={{ gap: 8 }}>
            <Text style={{ fontSize: 19, lineHeight: 30, textAlign: 'center', fontFamily: SERIF }}>
              {words.map((w, i) => <Text key={i} style={{ color: result.hit[i] ? t.accent : BAD, textDecorationLine: result.hit[i] ? 'none' : 'underline' }}>{w}{lang === 'ja' ? '' : ' '}</Text>)}
            </Text>
            <Text style={{ color: t.sub, textAlign: 'center' }}>{q.sentence}</Text>
          </Card>
          <Verdict t={t} ok={result.ok} onNext={() => onDone(result.ok)}>{result.right} / {words.length} kelime</Verdict>
        </>
      )}
    </>
  );
}

function Match({ t, q, onDone }) {
  const [left, setLeft] = useState(null);
  const [done, setDone] = useState([]);
  const [mistakes, setMistakes] = useState(0);
  const [wrong, setWrong] = useState(null);
  const started = useRef(Date.now());
  const seconds = useRef(0);
  const finished = done.length === q.pairs.length;
  const tapRight = (i) => {
    if (left == null) return;
    if (i === left) {
      const next = [...done, i];
      if (next.length === q.pairs.length) seconds.current = Math.round((Date.now() - started.current) / 1000);
      setDone(next);
      setWrong(null);
      setLeft(null);
    } else { setMistakes(mistakes + 1); setWrong(i); }
  };
  const cell = (key, text, on, matched, bad, onPress) => (
    <Pressable key={key} onPress={onPress} disabled={matched} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={{ minHeight: 58, justifyContent: 'center', padding: 8, borderRadius: 14, borderWidth: on ? 2 : 1, borderColor: bad ? BAD : on ? t.accent : t.line, backgroundColor: matched ? t.soft : t.card, opacity: matched ? 0.45 : 1 }}>
      <Text numberOfLines={3} style={{ color: t.text, fontSize: 15, textAlign: 'center' }}>{text}</Text>
    </Pressable>
  );
  return (
    <>
      <Text style={{ color: t.sub, textAlign: 'center' }}>Bir kelimeye, sonra anlamına dokun. Hata: {mistakes}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1, gap: 10 }}>{q.pairs.map((p, i) => cell(p.word, p.word, left === i, done.includes(i), false, () => { setLeft(i); setWrong(null); }))}</View>
        <View style={{ flex: 1, gap: 10 }}>{q.right.map((i) => cell(q.pairs[i].meaning, q.pairs[i].meaning, false, done.includes(i), wrong === i, () => tapRight(i)))}</View>
      </View>
      {finished && <Verdict t={t} ok={mistakes === 0} onNext={() => onDone(mistakes === 0)}>{seconds.current} saniye · {mistakes} hata</Verdict>}
    </>
  );
}

export default function Question({ t, lang, q, onDone }) {
  if (q.type === 'shadow') return <Shadow t={t} lang={lang} sentence={q.sentence} onDone={onDone} />;
  if (q.type === 'build') return <Build t={t} lang={lang} q={q} onDone={onDone} />;
  if (q.type === 'dictation') return <Dictation t={t} lang={lang} q={q} onDone={onDone} />;
  if (q.type === 'match') return <Match t={t} q={q} onDone={onDone} />;
  if (q.type === 'verb') return <Verb t={t} q={q} onDone={onDone} />;
  if (q.type === 'gender') return <Choose t={t} row title={q.word} sub={q.meaning} options={q.options} answer={q.answer} note={`${q.answer} ${q.word}`} onDone={onDone} />;
  return <Choose t={t} title={q.card.word} sub={q.card.reading} options={q.options} answer={q.card.meaning} note={q.card.sentence} onDone={onDone} />;
}

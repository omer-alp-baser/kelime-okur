import { useMemo, useState } from 'react';
import { Text } from 'react-native';
import { LANGS } from './lang';
import { makeTest, testResult, TEST_LEVELS } from './leveltest';
import { testPool } from './testwords';
import { Button, Sheet, SERIF } from './ui';

export default function LevelTest({ t, prefs, lang, onDone, onClose }) {
  const questions = useMemo(() => makeTest(testPool(lang)), [lang]);
  const [right, setRight] = useState([]);
  const result = testResult(questions, right);
  const q = questions[right.length];
  return (
    <Sheet t={t} prefs={prefs} title={`${LANGS[lang].name} seviye testi`} onClose={onClose}>
      {result ? (
        <>
          <Text style={{ color: t.accent, fontSize: 40, fontWeight: '700', textAlign: 'center' }}>{lang === 'ja' ? `N${5 - TEST_LEVELS.indexOf(result)}` : result}</Text>
          <Text style={{ color: t.sub, textAlign: 'center' }}>Tahmini kelime seviyen. Dil bilgisi ve konuşmayı ölçmez.</Text>
          <Button t={t} icon="check" label="Bu seviyeyi kullan" onPress={() => onDone(result)} />
        </>
      ) : (
        <>
          <Text style={{ color: t.sub, textAlign: 'center' }}>Soru {right.length + 1} · Emin değilsen tahmin etme.</Text>
          <Text style={{ color: t.text, fontSize: 30, fontWeight: '700', fontFamily: SERIF, textAlign: 'center' }}>{q.word}</Text>
          {q.options.map((o) => <Button key={`${right.length} ${o}`} t={t} ghost label={o} onPress={() => setRight([...right, o === q.meaning])} />)}
          <Button t={t} small ghost icon="help-circle" label="Bilmiyorum" onPress={() => setRight([...right, false])} />
        </>
      )}
    </Sheet>
  );
}

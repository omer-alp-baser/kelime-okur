import { WEB } from './platform';
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, Text, View } from 'react-native';
import { hardCards } from './exercise';
import { cardsOf, hasArticles, hasGrammar, loadSentences, makeRound } from './exercisedata';
import { LANGS } from './lang';
import { wordLang } from './wordlang';
import Question from './Question';
import { Button, Card, Choice, Icon, IconButton, Loading, Title } from './ui';

const KINDS = [
  ['daily', 'shuffle', 'Günlük karışık tur', '10 soru, yaklaşık 5 dakika'],
  ['shadow', 'mic', 'Gölgeleme', 'Dinle ve sesli tekrar et'],
  ['dictation', 'edit-3', 'Cümle dikte', 'Duyduğun cümleyi yaz'],
  ['build', 'layers', 'Cümle kurma', 'Karışık kelimeleri diz'],
  ['match', 'link', 'Eşleştirme', 'Kelime ve anlam, süreli'],
  ['gender', 'tag', 'Artikel', 'Kelimenin tanımlığını seç'],
  ['verb', 'repeat', 'Fiil çekimi', 'Sık düzensiz fiiller'],
  ['hard', 'alert-circle', 'Zor kelimelerim', 'Yanıldığın kelimeler'],
];

export default function Practice({ t, data, onActivity, onLapse, header }) {
  const { saved, prefs } = data;
  // En son kelime kaydettiğin dille açılır
  const [lang, setLang] = useState(() => (saved.length ? wordLang(saved[saved.length - 1]) : 'en'));
  const [list, setList] = useState(null); // bu dildeki alıştırma cümleleri
  const [round, setRound] = useState(null); // { title, questions, at, right, total }

  useEffect(() => {
    let current = true;
    setList(null);
    loadSentences(lang, data).then((x) => { if (current) setList(x); });
    return () => { current = false; };
  }, [lang]);
  useEffect(() => {
    if (!round) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setRound(null); return true; });
    return () => sub.remove();
  }, [!!round]);

  const start = (kind, title) => setRound({ kind, title, questions: makeRound(kind, lang, { saved, prefs, list }), at: 0, right: 0, total: 0, id: Date.now() });
  const done = (ok) => {
    const q = round.questions[round.at];
    if (ok != null) {
      onActivity({ reviews: 1 });
      if (q.card) onLapse(q.card, ok);
    }
    setRound({ ...round, at: round.at + 1, right: round.right + (ok ? 1 : 0), total: round.total + (ok == null ? 0 : 1) });
  };

  if (round) {
    const q = round.questions[round.at];
    return (
      <ScrollView key={`${round.id}-${round.at}`} contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton t={t} size={36} icon="x" name="Turu bitir" onPress={() => setRound(null)} />
          <Title t={t} style={{ flex: 1 }}>{round.title}</Title>
          {!!q && <Text style={{ color: t.sub }}>{round.at + 1} / {round.questions.length}</Text>}
        </View>
        {q ? <Question t={t} lang={lang} q={q} onDone={done} /> : (
          <>
            <Card t={t} style={{ gap: 8, alignItems: 'center', paddingVertical: 28 }}>
              <Icon name={round.questions.length ? 'award' : 'info'} size={34} color={t.accent} />
              <Text style={{ color: t.text, fontSize: 20, fontWeight: '700', textAlign: 'center' }}>
                {!round.questions.length ? (round.kind === 'hard' ? 'Henüz zor kelimen yok' : 'Bu alıştırma için yeterli malzeme yok') : round.total ? `${round.right} / ${round.total} doğru` : 'Tur bitti'}
              </Text>
              {!round.questions.length && <Text style={{ color: t.sub, textAlign: 'center' }}>{round.kind === 'hard' ? 'Tekrarda ya da alıştırmada yanıldığın kayıtlı kelimeler burada toplanır.' : 'Bu dilde kelime kaydet veya kitap ekle.'}</Text>}
            </Card>
            {round.questions.length > 0 && <Button t={t} icon="rotate-ccw" label="Yeni tur" onPress={() => start(round.kind, round.title)} />}
            <Button t={t} ghost icon="arrow-left" label="Alıştırmalara dön" onPress={() => setRound(null)} />
          </>
        )}
      </ScrollView>
    );
  }

  const hard = hardCards(cardsOf(saved, lang)).length;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      {header}
      <Choice t={t} value={lang} options={Object.entries(LANGS).map(([code, x]) => [code, x.name])} onChange={setLang} />
      {!list ? <Loading t={t} label="Hazırlanıyor…" /> : KINDS.filter(([k]) => (k !== 'shadow' || !WEB) && (k !== 'gender' || hasArticles(lang)) && (k !== 'verb' || hasGrammar(lang))).map(([kind, icon, title, sub]) => (
        <Pressable key={kind} onPress={() => start(kind, title)} accessibilityRole="button">
          <Card t={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={icon} size={20} color={t.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>{title}</Text>
              <Text style={{ color: t.sub, fontSize: 13 }}>{kind === 'hard' && hard ? `${hard} kelime seni bekliyor` : sub}</Text>
            </View>
            <Icon name="chevron-right" size={20} color={t.sub} />
          </Card>
        </Pressable>
      ))}
    </ScrollView>
  );
}

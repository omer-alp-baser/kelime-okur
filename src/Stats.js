import { useState } from 'react';
import { WEB } from './platform';
import { Alert, Modal, ScrollView, Text, View, Platform } from 'react-native';
import { pinWidget } from './widget';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import NightFilter from './NightFilter';
import { EMPTY_DAY, history, isActive, monthDays, totals, week } from './stats';
import { badges } from './badges';
import { story } from './story';
import StoryCard from './StoryCard';
import { MONTHS, monthKey } from './report';
import { day } from './srs';
import { LANGS } from './lang';
import { userLevel } from './level';
import LevelTest from './LevelTest';
import Wheel from './Wheel';
import { Button, Card, Choice, Icon, IconButton, Label, Sheet, Title } from './ui';

const GOALS = [5, 10, 20, 30, 60];
const HOURS = [9, 13, 19];
const range = (n, step = 1) => Array.from({ length: n }, (_, i) => i * step);
const two = (n) => String(n).padStart(2, '0');
const duration = (m) => [m >= 60 && `${Math.floor(m / 60)} sa`, (m % 60 || m < 60) && `${m % 60} dk`].filter(Boolean).join(' ');

const DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

export default function Stats({ t, prefs, stats, books, learned, onReport, onChange, onRemind, onClose }) {
  const insets = useSafeAreaInsets();
  const today = { ...EMPTY_DAY, ...stats[day()] };
  const minutes = Math.floor(today.seconds / 60);
  const goal = prefs.goal;
  const days = week(stats);
  const all = totals(stats);
  const top = Math.max(goal * 60, ...days.map((d) => d.seconds));
  const number = (value, label) => (
    <Card t={t} style={{ flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 6 }}>
      <Text style={{ color: t.accent, fontSize: 26, fontWeight: '700' }}>{value}</Text>
      <Text style={{ color: t.sub, fontSize: 12, textAlign: 'center' }}>{label}</Text>
    </Card>
  );
  const [lang, setLang] = useState('en');
  const [testing, setTesting] = useState(false);
  const setLevel = (level) => onChange({ levels: { ...prefs.levels, [lang]: level } });
  const [picker, setPicker] = useState(null); // { kind: 'time' | 'goal', hour, minute }
  const at = { hour: 19, minute: 0, ...prefs.remind };
  const run = history(stats);
  const [month, setMonth] = useState(0); // 0: bu ay, -1: geçen ay…
  const shown = monthKey(month);
  const earned = badges(stats, books, learned);
  const [sharing, setSharing] = useState(false);
  const lines = story(stats, books, learned, prefs.recall);
  const preset = at.minute === 0 && HOURS.includes(at.hour);
  const custom = !GOALS.includes(goal);
  const set = (change) => setPicker((p) => ({ ...p, ...change }));
  const confirm = () => {
    const { kind, hour, minute } = picker;
    setPicker(null);
    if (kind === 'time') remind({ hour, minute });
    else onChange({ goal: Math.max(5, hour * 60 + minute) });
  };
  const remind = async (change) => {
    const value = { on: false, hour: 19, minute: 0, ...prefs.remind, ...change };
    if (!(await onRemind(value))) Alert.alert('Bildirim izni yok', 'Telefon ayarlarından Kelime Okur için bildirimlere izin ver.');
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: 1, borderColor: t.line }}>
          <IconButton t={t} icon="arrow-left" name="Geri" onPress={onClose} />
          <Title t={t}>İstatistik ve hedef</Title>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: insets.bottom + 24 }}>
          <Card t={t} style={{ gap: 8 }}>
            <Label t={t} icon="target">Bugünkü okuma: {minutes} / {goal} dakika</Label>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: t.line }}>
              <View style={{ height: 10, borderRadius: 5, opacity: today.seconds ? 1 : 0, width: `${Math.min(100, (today.seconds / (goal * 60)) * 100)}%`, backgroundColor: t.accent }} />
            </View>
          </Card>
          <Button t={t} icon="award" label="Aylık ve yıllık karne" onPress={onReport} />
          {Platform.OS === 'android' && <Button t={t} ghost icon="layout" label="Widget'ı ana ekrana ekle" onPress={() => { if (!pinWidget()) Alert.alert('Widget', 'Ana ekranda boş bir yere basılı tutup Widget\'lar listesinden Kelime Okur\'u seç.'); }} />}
          {lines.length > 0 && (
            <Card t={t} style={{ gap: 8 }}>
              <Label t={t} icon="map">İlerleme hikâyen</Label>
              {lines.map(([icon, text]) => (
                <View key={icon} style={{ flexDirection: 'row', gap: 10 }}>
                  <Icon name={icon} size={16} color={t.accent} />
                  <Text style={{ flex: 1, color: t.text }}>{text}</Text>
                </View>
              ))}
              {!WEB && <Button t={t} small ghost icon="share-2" label="Hikâyemi paylaş" onPress={() => setSharing(true)} />}
            </Card>
          )}
          <Card t={t} style={{ gap: 10 }}>
            <Choice t={t} label="Kelime seviyen (kitap zorluğu için)" icon="trending-up" value={lang} options={Object.entries(LANGS).map(([code, x]) => [code, x.name])} onChange={setLang} />
            <Choice t={t} label={`${LANGS[lang].name} seviyesi`} icon="bar-chart" value={userLevel(prefs, lang)}
              options={['A1', 'A2', 'B1', 'B2', 'C1'].map((v, i) => [v, lang === 'ja' ? `N${5 - i}` : v])} onChange={setLevel} />
            <Button t={t} ghost icon="check-square" label="Seviyemi ölç" onPress={() => setTesting(true)} />
          </Card>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {number(run.streak, 'Gün üst üste')}
            {number(today.added, 'Bugün eklenen kelime')}
            {number(today.reviews, 'Bugünkü tekrar')}
          </View>
          <Card t={t} style={{ gap: 4 }}>
            <Label t={t} icon="shield">Seri dondurma hakkı: {run.freezes} / 2</Label>
            <Text style={{ color: t.sub, fontSize: 12 }}>Her 7 çalışma günü bir hak kazandırır. Bir gün kaçırırsan hak kendiliğinden kullanılır, serin bozulmaz.</Text>
          </Card>
          <Card t={t} style={{ gap: 10 }}>
            <Label t={t} icon="bar-chart-2">Son 7 gün (dakika)</Label>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 130 }}>
              {days.map((d) => (
                <View key={d.date} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                  <Text style={{ color: t.sub, fontSize: 11 }}>{Math.floor(d.seconds / 60)}</Text>
                  <View style={{ alignSelf: 'stretch', height: Math.max(3, (d.seconds / top) * 90), borderRadius: 4, backgroundColor: d.seconds >= goal * 60 ? t.accent : t.soft }} />
                  <Text style={{ color: t.sub, fontSize: 11 }}>{DAYS[new Date(`${d.date}T12:00:00`).getDay()]}</Text>
                </View>
              ))}
            </View>
          </Card>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {number(Math.floor(all.seconds / 60), 'Toplam dakika')}
            {number(learned, 'Öğrenilen ve bilinen kelime')}
            {number(all.reviews, 'Toplam tekrar')}
          </View>
          <Choice t={t} label="Günlük hedef" icon="target" value={custom ? '+' : goal}
            options={[[5, '5'], [10, '10'], [20, '20'], [30, '30'], [60, '1 saat'], ['+', custom ? `+ ${duration(goal)}` : '+']]}
            onChange={(v) => (v === '+' ? setPicker({ kind: 'goal', hour: Math.floor(goal / 60), minute: (Math.round(goal / 5) * 5) % 60 }) : onChange({ goal: v }))} />
          {!WEB && (
            <>
          <Choice t={t} label="Günlük hatırlatma" icon="bell" value={!!prefs.remind?.on} options={[[false, 'Kapalı'], [true, 'Açık']]} onChange={(on) => remind({ on })} />
          {!!prefs.remind?.on && (
            <>
              <Choice t={t} label="Saat" icon="clock" value={preset ? at.hour : 'own'}
                options={[[9, '09:00'], [13, '13:00'], [19, '19:00'], ['own', preset ? 'Kendin seç' : `${two(at.hour)}:${two(at.minute)}`]]}
                onChange={(v) => (v === 'own' ? setPicker({ kind: 'time', hour: at.hour, minute: at.minute }) : remind({ hour: v, minute: 0 }))} />
              <Text style={{ color: t.sub }}>Her gün bu saatte, bekleyen kartın varsa bildirim gelir. Telefon pil tasarrufu için birkaç dakika geciktirebilir.</Text>
            </>
          )}
            </>
          )}
          <Card t={t} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <IconButton t={t} size={32} icon="chevron-left" name="Önceki ay" onPress={() => setMonth(month - 1)} />
              <View style={{ flex: 1, alignItems: 'center' }}><Label t={t} icon="calendar">{MONTHS[Number(shown.slice(5)) - 1]} {shown.slice(0, 4)}</Label></View>
              <IconButton t={t} size={32} icon="chevron-right" name="Sonraki ay" disabled={month === 0} onPress={() => setMonth(month + 1)} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((d) => <Text key={d} style={{ width: `${100 / 7}%`, textAlign: 'center', color: t.sub, fontSize: 11 }}>{d}</Text>)}
              {monthDays(month).map((key, i) => {
                const done = key && stats[key]?.seconds >= goal * 60;
                const some = key && !done && isActive(stats[key]);
                const frozen = key && run.frozen.includes(key);
                return (
                  <View key={key || `x${i}`} style={{ width: `${100 / 7}%`, padding: 2 }}>
                    <View style={{ height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: key === day() || frozen ? 1.5 : 0, borderStyle: frozen ? 'dashed' : 'solid', borderColor: t.accent, backgroundColor: done ? t.accent : some ? t.soft : 'transparent' }}>
                      {!!key && <Text style={{ color: done ? t.onAccent : t.text, fontSize: 12 }}>{Number(key.slice(8))}</Text>}
                    </View>
                  </View>
                );
              })}
            </View>
            <Text style={{ color: t.sub, fontSize: 12 }}>Koyu: hedef tamam · Soluk: çalışıldı · Kesikli çerçeve: seri donduruldu</Text>
          </Card>
          <Card t={t} style={{ gap: 8 }}>
            <Label t={t} icon="award">Rozetler ({earned.filter((b) => b.earned).length} / {earned.length})</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {earned.map((b) => (
                <View key={b.id} style={{ width: '33.33%', alignItems: 'center', gap: 3, paddingVertical: 8, opacity: b.earned ? 1 : 0.45 }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: b.earned ? t.accent : t.soft }}>
                    <Icon name={b.icon} size={20} color={b.earned ? t.onAccent : t.sub} />
                  </View>
                  <Text style={{ color: t.text, fontSize: 12, textAlign: 'center' }}>{b.name}</Text>
                  <Text style={{ color: t.sub, fontSize: 11 }}>{b.earned ? 'Kazanıldı' : b.progress}</Text>
                </View>
              ))}
            </View>
          </Card>
        </ScrollView>
        {sharing && <StoryCard t={t} prefs={prefs} lines={lines} onClose={() => setSharing(false)} />}
        {testing && <LevelTest t={t} prefs={prefs} lang={lang} onClose={() => setTesting(false)} onDone={(level) => { setLevel(level); setTesting(false); }} />}
        {picker && (
          <Sheet t={t} prefs={prefs} title={picker.kind === 'time' ? 'Hatırlatma saati' : 'Günlük hedefin'} onClose={() => setPicker(null)}>
            <Wheel t={t} columns={picker.kind === 'time' ? [
              { name: 'saat', pad: true, values: range(24), value: picker.hour, onChange: (hour) => set({ hour }) },
              { name: 'dakika', pad: true, values: range(60), value: picker.minute, onChange: (minute) => set({ minute }) },
            ] : [
              { name: 'saat', values: range(9), value: picker.hour, onChange: (hour) => set({ hour }) },
              { name: 'dakika', pad: true, values: range(12, 5), value: picker.minute, onChange: (minute) => set({ minute }) },
            ]} />
            <Button t={t} icon="check" label="Tamam" onPress={confirm} />
          </Sheet>
        )}
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </Modal>
  );
}

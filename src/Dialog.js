// Uygulamanın bildirim ve onay penceresi
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { connect } from './alert';
import NightFilter from './NightFilter';
import { Button, Icon, SERIF } from './ui';

// Başlıktan simge: silme sorusu, kaldığın yer, başarı, sorun ya da bilgi
const iconFor = (title) => (/silinsin/i.test(title) ? 'trash-2' : /Kaldığın/.test(title) ? 'bookmark'
  : /eklendi|yüklendi|kaydedildi/i.test(title) ? 'check'
    : /madı|medi|yok/i.test(title) ? 'alert-circle' : 'info');

export default function Dialog({ t, prefs }) {
  const [queue, setQueue] = useState([]);
  useEffect(() => connect((item) => setQueue((q) => [...q, item])), []);
  const current = queue[0];
  if (!current) return null;

  const { title, message } = current;
  const buttons = current.buttons?.length ? current.buttons : [{ text: 'Tamam' }];
  const cancel = buttons.find((b) => b.style === 'cancel');
  const press = (b) => { setQueue((q) => q.slice(1)); b?.onPress?.(); };
  const ordered = [...buttons.filter((b) => b !== cancel), ...(cancel ? [cancel] : [])];

  return (
    <Modal transparent animationType="fade" onRequestClose={() => press(cancel)}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28 }}>
        <Pressable accessibilityLabel="Kapat" onPress={() => press(cancel)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' }} />
        <View accessibilityViewIsModal accessibilityLiveRegion="polite"
          style={{ width: '100%', maxWidth: 360, maxHeight: '80%', backgroundColor: t.card, borderRadius: 24, borderWidth: 1, borderColor: t.line, padding: 22, gap: 12 }}>
          <View style={{ alignSelf: 'center', width: 60, height: 60, borderRadius: 30, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={iconFor(title || '')} size={28} color={t.accent} />
          </View>
          <Text accessibilityRole="header" style={{ color: t.text, fontFamily: SERIF, fontSize: 20, fontWeight: '700', textAlign: 'center' }}>{title}</Text>
          {!!message && (
            <ScrollView style={{ flexGrow: 0 }}>
              <Text style={{ color: t.sub, fontSize: 15, lineHeight: 22, textAlign: 'center' }}>{message}</Text>
            </ScrollView>
          )}
          <View style={{ gap: 8, marginTop: 6 }}>
            {ordered.map((b) => <Button key={b.text} t={t} ghost={b === cancel} label={b.text} onPress={() => press(b)} />)}
          </View>
        </View>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </Modal>
  );
}

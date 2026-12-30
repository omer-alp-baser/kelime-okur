// Altını çizme ve not pencereleri
import { useRef, useState } from 'react';
import { Modal, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { translateOnline } from './dict';
import NightFilter from './NightFilter';
import { HIGHLIGHTS, highlightColor } from './theme';
import { Button, IconButton, Loading, Title } from './ui';

export const Dots = ({ t, selected, onPick }) => (
  <View style={{ flexDirection: 'row', gap: 12 }}>
    {Object.keys(HIGHLIGHTS).map((color) => (
      <Pressable key={color} accessibilityRole="button" accessibilityLabel={`${color} renk`} onPress={() => onPick(color)}
        style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: highlightColor(t, color), borderWidth: selected === color ? 3 : 1, borderColor: selected === color ? t.text : t.line }} />
    ))}
  </View>
);

const backdrop = { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.45)' };

// Not penceresi ekranın üst yarısında durur; klavye açılınca yazılan görünür
export function NoteCard({ t, prefs, quote, note, color, onSave, onDelete, onClose }) {
  const insets = useSafeAreaInsets();
  const input = useRef(null);
  const [text, setText] = useState(note || '');
  const [picked, setPicked] = useState(color || 'sari');
  // Geri tuşu ya da boşluğa dokunma yazılanı kaybettirmez
  const leave = () => (text.trim() !== (note || '') ? onSave(picked, text.trim()) : onClose());
  return (
    <Modal transparent animationType="fade" onRequestClose={leave} onShow={() => setTimeout(() => input.current?.focus(), 150)}>
      <Pressable accessibilityLabel="Kapat" onPress={leave} style={backdrop} />
      <View pointerEvents="box-none" style={{ paddingTop: insets.top + 12, paddingHorizontal: 20 }}>
        <View style={{ backgroundColor: t.card, borderRadius: 24, padding: 18, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Title t={t} style={{ flex: 1 }}>Not</Title>
            <IconButton t={t} size={36} icon="x" name="Vazgeç" onPress={onClose} />
          </View>
          <Text numberOfLines={2} style={{ color: t.text, fontStyle: 'italic', backgroundColor: highlightColor(t, picked) }}>{quote}</Text>
          <TextInput ref={input} value={text} onChangeText={setText} multiline placeholder="Notunu yaz" placeholderTextColor={t.sub} accessibilityLabel="Notunu yaz"
            style={{ borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 12, minHeight: 64, maxHeight: 110, textAlignVertical: 'top', color: t.text, fontSize: 16 }} />
          <Dots t={t} selected={picked} onPick={setPicked} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {!!onDelete && <Button t={t} ghost flex={1} icon="trash-2" label="Çizgiyi sil" onPress={onDelete} />}
            <Button t={t} flex={1} icon="check" label="Kaydet" onPress={() => onSave(picked, text.trim())} />
          </View>
        </View>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </Modal>
  );
}

// Sürükleyerek seçimden sonra parmağın yanında açılan menü
export function MarkMenu({ t, prefs, quote, lang, y, onColor, onNote, onClose }) {
  const { height } = useWindowDimensions();
  const [translation, setTranslation] = useState(null); // null | '' (bekliyor) | metin
  const translate = async () => {
    setTranslation('');
    try { setTranslation(await translateOnline(quote, lang)); }
    catch { setTranslation('Çeviri alınamadı. İnternet bağlantını kontrol et.'); }
  };
  const place = y > height / 2 ? { bottom: height - y + 48 } : { top: y + 40 };
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Kapat" onPress={onClose} style={{ ...backdrop, backgroundColor: 'transparent' }} />
      <View style={{ position: 'absolute', left: 24, right: 24, ...place, backgroundColor: t.card, borderRadius: 22, borderWidth: 1, borderColor: t.line, padding: 16, gap: 12, elevation: 8 }}>
        <View style={{ alignItems: 'center' }}><Dots t={t} onPick={onColor} /></View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button t={t} small ghost flex={1} icon="edit-3" label="Not ekle" onPress={onNote} />
          <Button t={t} small ghost flex={1} icon="globe" label="Çevir" onPress={translate} />
        </View>
        {translation === '' && <Loading t={t} label="Çevriliyor…" />}
        {!!translation && <Text style={{ color: t.text, fontSize: 16 }}>{translation}</Text>}
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </Modal>
  );
}

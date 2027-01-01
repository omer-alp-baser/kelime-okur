// Bölüm bitince o bölümde kaydedilen en çok 3 kelime: hatırla, dokun, kontrol et (tekrar takvimini etkilemez)
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Button, SERIF, Sheet } from './ui';

export default function MiniTour({ t, prefs, words, onClose }) {
  const [open, setOpen] = useState({});
  return (
    <Sheet t={t} prefs={prefs} title="Bölüm bitti" onClose={onClose}>
      <Text style={{ color: t.sub, fontSize: 15 }}>Bu bölümde kaydettiğin kelimeler. Anlamını hatırla, sonra dokunup kontrol et.</Text>
      {words.map((c) => (
        <Pressable key={c.word} accessibilityRole="button" onPress={() => setOpen({ ...open, [c.word]: true })}
          style={{ borderWidth: 1, borderColor: t.line, borderRadius: 16, padding: 14, gap: 4, alignItems: 'center' }}>
          <Text style={{ color: t.text, fontSize: 22, fontWeight: '700', fontFamily: SERIF }}>{c.word}</Text>
          <Text style={{ color: open[c.word] ? t.accent : t.sub, fontSize: 15, textAlign: 'center' }}>{open[c.word] ? c.meaning : 'Anlamı göster'}</Text>
        </Pressable>
      ))}
      <Button t={t} label="Okumaya devam" onPress={onClose} />
    </Sheet>
  );
}

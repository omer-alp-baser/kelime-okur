// Sesli kitabı indirme ve silme penceresi
import { Modal, Pressable, Text, View } from 'react-native';
import { clock, megabytes } from './librivox';
import { Button, Icon, IconButton } from './ui';

export default function AudioModal({ t, book, download, onDownload, onCancel, onDelete, onVoice, onClose }) {
  const loading = download?.id === book.id;
  const { sections, seconds } = book.audio;
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Kapat" onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.45)' }} />
      <View pointerEvents="box-none" style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: t.card, borderRadius: 24, padding: 22, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="headphones" size={22} color={t.accent} />
            </View>
            <Text numberOfLines={2} style={{ flex: 1, color: t.text, fontSize: 17, fontWeight: '700' }}>{book.title}</Text>
            <IconButton t={t} size={36} icon="x" name="Vazgeç" onPress={onClose} />
          </View>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 23 }}>
            {book.audioReady ? 'Sesli kitap indirildi. Okuma ekranındaki ▶ düğmesi artık bu kaydı çalar.'
              : 'Bu kitabın sesli kitap hali mevcuttur. İndirmeniz halinde okuma kalitesi artacaktır. Yüklemek istiyor musunuz?'}
          </Text>
          <Text style={{ color: t.sub, fontSize: 13 }}>LibriVox · {sections.length} bölüm · {clock(seconds)} · yaklaşık {megabytes(seconds)} MB</Text>
          {loading ? (
            <>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: t.line }}>
                <View style={{ height: 8, borderRadius: 4, width: `${(download.done / download.total) * 100}%`, backgroundColor: t.accent }} />
              </View>
              <Text style={{ color: t.sub }}>İndiriliyor: {download.done}/{download.total} bölüm. Pencereyi kapatabilirsin.</Text>
              <Button t={t} ghost label="İndirmeyi iptal et" onPress={onCancel} />
            </>
          ) : book.audioReady ? (
            <>
              <Button t={t} ghost icon="cpu" label={book.voice === 'tts' ? 'Sesli kitabı kullan' : 'Robot sese dön'} onPress={() => onVoice(book.voice === 'tts' ? 'book' : 'tts')} />
              <Button t={t} ghost icon="trash-2" label="Kaydı sil" onPress={onDelete} />
            </>
          ) : (
            <Button t={t} icon="download" label="Yükle" disabled={!!download} onPress={onDownload} />
          )}
        </View>
      </View>
    </Modal>
  );
}

// "Galeriye kaydedildi" bildirimi
import { Image, Modal, Text, View } from 'react-native';
import { Button, Icon } from '../ui';

export default function SavedNotice({ t, uri, info, ratio, onShare, onClose }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 28, backgroundColor: 'rgba(0,0,0,0.55)' }}>
        <View style={{ backgroundColor: t.card, borderRadius: 28, padding: 22, gap: 14, alignItems: 'center' }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={34} color={t.accent} />
          </View>
          <Text style={{ color: t.text, fontSize: 21, fontWeight: '700' }}>Galeriye kaydedildi</Text>
          <Image source={{ uri }} style={{ height: 180, width: 180 / ratio, borderRadius: 10, borderWidth: 1, borderColor: t.line }} />
          <Text style={{ color: t.sub, fontSize: 13 }}>{info}</Text>
          <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
            <Button t={t} ghost flex={1} icon="share-2" label="Paylaş" onPress={onShare} />
            <Button t={t} flex={1} label="Tamam" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

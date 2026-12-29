// Otomatik eşitleme penceresi: model indirme, açma kapama ve durum
import { Modal, Pressable, Text, View } from 'react-native';
import NightFilter from './NightFilter';
import { Button, Icon, IconButton } from './ui';

export default function AutoSyncModal({ t, prefs, ready, on, percent, status, onDownload, onToggle, onNow, onClose }) {
  const loading = percent !== null;
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Kapat" onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.45)' }} />
      <View pointerEvents="box-none" style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: t.card, borderRadius: 24, padding: 22, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="zap" size={22} color={t.accent} />
            </View>
            <Text style={{ flex: 1, color: t.text, fontSize: 17, fontWeight: '700' }}>Otomatik eşitleme</Text>
            <IconButton t={t} size={36} icon="x" name="Vazgeç" onPress={onClose} />
          </View>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 23 }}>Telefon kaydın kısa bir parçasını dinler, duyduklarını kitabında arar ve takibi oradan yürütür.</Text>
          {[['wifi-off', 'İndirdikten sonra internet gerekmez'], ['lock', 'Ses telefondan dışarı çıkmaz'], ['anchor', 'Elle yaptığın eşitleme önceliklidir']].map(([icon, label]) => (
            <View key={icon} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name={icon} size={16} color={t.accent} />
              <Text style={{ flex: 1, color: t.sub }}>{label}</Text>
            </View>
          ))}
          {loading ? (
            <>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: t.line }}>
                <View style={{ height: 8, borderRadius: 4, width: `${percent}%`, backgroundColor: t.accent }} />
              </View>
              <Text style={{ color: t.sub }}>Model indiriliyor %{percent}</Text>
            </>
          ) : (
            <>
              {!!status && <Text style={{ color: t.text, fontWeight: '600', textAlign: 'center' }}>{status}</Text>}
              {!ready ? <Button t={t} icon="download" label="Modeli indir (32 MB)" onPress={onDownload} />
                : on ? (
                  <>
                    <Button t={t} icon="zap" label="Şimdi dinle ve eşitle" onPress={onNow} />
                    <Button t={t} ghost icon="power" label="Otomatik eşitlemeyi kapat" onPress={onToggle} />
                  </>
                ) : <Button t={t} icon="zap" label="Otomatik eşitlemeyi aç" onPress={onToggle} />}
            </>
          )}
        </View>
      </View>
      <NightFilter level={prefs.filter} dim={prefs.dim} />
    </Modal>
  );
}

// Ses dosyasının bir parçasını konuşma tanımanın istediği biçime (16 kHz, tek kanal WAV) çevirir
import { requireNativeModule } from 'expo';

export default requireNativeModule('KelimeAudioDecode');

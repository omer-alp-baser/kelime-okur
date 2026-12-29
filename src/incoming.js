// Başka uygulamalardan "Paylaş" ile gelenler
import { AppState } from 'react-native';
import * as Sharing from 'expo-sharing';

const EXT = { 'application/epub+zip': 'epub', 'application/pdf': 'pdf', 'application/x-mobipocket-ebook': 'mobi', 'application/vnd.amazon.ebook': 'azw3', 'application/zip': 'zip', 'text/plain': 'txt' };

async function read(onText, onFile) {
  const payloads = Sharing.getSharedPayloads();
  if (!payloads?.length) return;
  const [first] = payloads;
  if (first.shareType === 'text' || first.shareType === 'url') {
    Sharing.clearSharedPayloads();
    if (first.value?.trim()) await onText(first.value.trim());
    return;
  }
  const [file] = await Sharing.getResolvedSharedPayloadsAsync();
  if (file?.contentUri) {
    let name = file.originalName || 'Paylaşılan';
    const ext = EXT[file.contentMimeType || file.mimeType];
    if (ext && !/\.[a-z0-9]{2,5}$/i.test(name)) name += `.${ext}`;
    await onFile({ uri: file.contentUri, name });
  }
  // Önbellekteki kopya okunduktan sonra silinir
  Sharing.clearSharedPayloads();
}

export function listenShared(onText, onFile) {
  let busy = false;
  const check = async () => {
    if (busy) return;
    busy = true;
    try { await read(onText, onFile); }
    catch (e) { console.log('Paylaşılan okunamadı:', String(e?.message || e)); }
    busy = false;
  };
  check();
  const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
  return () => sub.remove();
}

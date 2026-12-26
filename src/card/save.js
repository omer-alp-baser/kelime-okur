import { Asset, requestPermissionsAsync } from 'expo-media-library';

// Görseli galeriye kaydeder; izin verilmezse false döner
export async function saveImage(uri) {
  if (!(await requestPermissionsAsync(true)).granted) return false;
  await Asset.create(uri.startsWith('file:') ? uri : `file://${uri}`);
  return true;
}

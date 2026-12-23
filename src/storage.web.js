// Tarayıcı önizlemesi için
import AsyncStorage from '@react-native-async-storage/async-storage';

export async function load(key, fallback) {
  const v = await AsyncStorage.getItem(key);
  return v ? JSON.parse(v) : fallback;
}
export const save = (key, value) => AsyncStorage.setItem(key, JSON.stringify(value));
export const saveBook = (id, p) => save(`book-${id}`, p);
export const loadBook = (id) => load(`book-${id}`, []);
export const deleteBook = (id) => AsyncStorage.removeItem(`book-${id}`);
export const readText = (asset) => asset.file.text();
export const readBytes = (asset) => asset.file.arrayBuffer();
export const readBase64 = async (asset) => btoa(String.fromCharCode(...new Uint8Array(await asset.file.arrayBuffer())));

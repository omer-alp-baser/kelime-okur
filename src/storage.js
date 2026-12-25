import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';

export async function load(key, fallback) {
  const v = await AsyncStorage.getItem(key);
  return v ? JSON.parse(v) : fallback;
}
export const save = (key, value) => AsyncStorage.setItem(key, JSON.stringify(value));

// Kitap metinleri büyük olduğu için dosyada tutulur
const bookFile = (id) => new File(Paths.document, `book-${id}.json`);
export async function saveBook(id, paragraphs) {
  const f = bookFile(id);
  if (!f.exists) f.create();
  f.write(JSON.stringify(paragraphs));
}
export const loadBook = async (id) => JSON.parse(await bookFile(id).text());
export async function deleteBook(id) {
  const f = bookFile(id);
  if (f.exists) f.delete();
}

// Kapak resimleri de dosyada tutulur; kitap kaydında yalnızca dosya adı durur
export async function saveCover(id, bytes, ext) {
  const name = `cover-${id}-${Date.now()}.${ext}`;
  const f = new File(Paths.document, name);
  f.create();
  f.write(bytes);
  return name;
}
export const coverUri = (name) => new File(Paths.document, name).uri;
export async function deleteCover(name) {
  if (!name) return;
  const f = new File(Paths.document, name);
  if (f.exists) f.delete();
}

export const readText = (asset) => new File(asset.uri).text();
export const readBytes = async (asset) => new File(asset.uri).arrayBuffer();
export const readBase64 = async (asset) => new File(asset.uri).base64();

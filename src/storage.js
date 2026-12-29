import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import Downloader from '../modules/downloader';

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

// Sesli kitap bölümleri Android'in indirme yöneticisiyle iner
const chapter = (id, index) => `audio-${id}/${index}.mp3`;
const oldDir = (id) => new Directory(Paths.document, `audio-${id}`); // v2.4'te indirilenler
export const startAudio = (id, sections, title) =>
  sections.map((s, i) => Downloader.enqueue(s.url, chapter(id, i), `${title} · ${i + 1}/${sections.length}`, 'Sesli kitap indiriliyor'));
export const audioStatus = (ids) => Downloader.query(ids);
export function audioUri(id, index) {
  const old = new File(oldDir(id), `${index}.mp3`);
  return old.exists ? old.uri : Downloader.uri(chapter(id, index));
}
export async function deleteAudio(id, ids = []) {
  Downloader.remove(ids);
  Downloader.deleteDir(`audio-${id}`);
  if (oldDir(id).exists) oldDir(id).delete();
}

// Otomatik yedek: kullanıcının seçtiği klasöre günde bir dosya yazılır, son üçü saklanır
export async function pickFolder() {
  const dir = await Directory.pickDirectoryAsync();
  return { uri: dir.uri, name: decodeURIComponent(dir.uri).split(/[/:]/).filter(Boolean).pop() };
}
export function writeBackup(uri, name, text) {
  const dir = new Directory(uri);
  const mine = () => dir.list().filter((f) => /^kelime-okur-yedek-\d{4}-\d\d-\d\d.*\.json$/.test(f.name));
  mine().filter((f) => f.name === name).forEach((f) => f.delete());
  dir.createFile(name, 'application/json').write(text);
  mine().sort((a, b) => (a.name < b.name ? 1 : -1)).slice(3).forEach((f) => f.delete());
}

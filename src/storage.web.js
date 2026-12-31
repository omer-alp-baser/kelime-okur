// Web sürümü: her şey tarayıcının IndexedDB deposunda (localStorage birkaç kitapta dolar)
let opening = null;
const open = () => (opening ||= new Promise((resolve, reject) => {
  const req = indexedDB.open('kelime-okur', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('kv');
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => { opening = null; reject(req.error); };
}));
const run = async (mode, job) => {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', mode);
    const req = job(tx.objectStore('kv'));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
};

export async function load(key, fallback) {
  const v = await run('readonly', (s) => s.get(key));
  return v ? JSON.parse(v) : fallback;
}
export const save = (key, value) => run('readwrite', (s) => s.put(JSON.stringify(value), key));
export const saveBook = (id, p) => save(`book-${id}`, p);
export const loadBook = (id) => load(`book-${id}`, []);
export const deleteBook = (id) => run('readwrite', (s) => s.delete(`book-${id}`));

// btoa büyük dosyada parça parça çalışmalı
const base64 = (bytes) => {
  const u = new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
};
export const saveCover = async (id, bytes, ext) => `data:image/${ext};base64,${base64(bytes)}`;
export const coverUri = (name) => name;
export const deleteCover = async () => {};
export const readText = (asset) => asset.file.text();
export const readBytes = (asset) => asset.file.arrayBuffer();
export const readBase64 = async (asset) => base64(await asset.file.arrayBuffer());
export const startAudio = () => [];
export const audioStatus = () => [];
export const audioUri = () => '';
export const deleteAudio = async () => {};
export const pickFolder = async () => { throw new Error('tarayıcıda klasör yedeği yok'); };
export const writeBackup = () => {};

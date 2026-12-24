import { wordKey } from './lang';
// Yedek birleştirme: hiçbir kayıt silinmez, eksikler eklenir
const union = (mine, theirs, key) => {
  const have = new Set(mine.map(key));
  return [...mine, ...(theirs || []).filter((x) => !have.has(key(x)))];
};

export function mergeBackup(current, backup) {
  if (backup?.app !== 'kelime-okur') throw new Error('Bu dosya bir Kelime Okur yedeği değil');
  const words = union(current.words, backup.words, wordKey);
  const have = new Set(words.map(wordKey));
  const bookmarks = { ...current.bookmarks };
  for (const [id, list] of Object.entries(backup.bookmarks || {})) bookmarks[id] = [...new Set([...(bookmarks[id] || []), ...list])];
  return {
    books: union(current.books, (backup.books || []).map(({ paragraphs, ...b }) => b), (x) => x.id),
    words,
    known: union(current.known, (backup.known || []).filter((x) => !have.has(wordKey(x))), wordKey),
    notes: union(current.notes, backup.notes, (x) => x.id),
    bookmarks,
    // Kalınan yer yedekteki cihazdan alınır
    pos: { ...current.pos, ...(backup.pos || {}) },
  };
}

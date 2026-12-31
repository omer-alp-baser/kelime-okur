// Web sürümü: paylaşmak yerine dosya indirilir
const grouped = (notes) => Object.values(notes.reduce((all, n) => { (all[n.bookTitle] ||= []).push(n); return all; }, {}));
export const notesText = (notes) => grouped(notes).map((list) =>
  `${list[0].bookTitle}\n\n` + list.map((n) => `“${n.sentence}”${n.note ? `\nNot: ${n.note}` : ''}`).join('\n\n')).join('\n\n———\n\n');

export async function shareFile(name, content, mimeType) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export const shareNotes = (notes) => shareFile('kelime-okur-notlar.txt', notesText(notes), 'text/plain');
export const shareImage = async () => { throw new Error('web sürümünde yok'); };
export const shareText = async (message) => {
  if (navigator.share) await navigator.share({ text: message }).catch(() => {});
  else await navigator.clipboard?.writeText(message);
};

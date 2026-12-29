// Notları metin, PDF veya görsel olarak paylaşır
import { Share } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

const grouped = (notes) => Object.values(notes.reduce((all, n) => { (all[n.bookTitle] ||= []).push(n); return all; }, {}));
export const notesText = (notes) => grouped(notes).map((list) =>
  `${list[0].bookTitle}\n\n` + list.map((n) => `“${n.sentence}”${n.note ? `\nNot: ${n.note}` : ''}`).join('\n\n')).join('\n\n———\n\n');

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function shareFile(name, content, mimeType) {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
}

export async function shareNotes(notes, kind) {
  if (kind === 'txt') return shareFile('kelime-okur-notlar.txt', notesText(notes), 'text/plain');
  const html = '<meta charset="utf-8"><body style="font-family:serif;padding:24px">' + grouped(notes).map((list) =>
    `<h2>${escape(list[0].bookTitle)}</h2>` + list.map((n) => `<blockquote>“${escape(n.sentence)}”</blockquote>${n.note ? `<p><b>Not:</b> ${escape(n.note)}</p>` : ''}`).join('')).join('') + '</body>';
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
}

export const shareImage = (uri) => Sharing.shareAsync(uri, { mimeType: 'image/png' });
export const shareText = (message) => Share.share({ message });

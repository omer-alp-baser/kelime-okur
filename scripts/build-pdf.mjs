// pdf.js'i ve ayıklama kodunu uygulamaya gömülecek tek bir HTML metnine çevirir
import { readFileSync, writeFileSync } from 'node:fs';

const script = (s) => `<script>${s.replace(/<\/script/gi, '<\\/script')}</script>`;
const lib = 'node_modules/pdfjs-dist/legacy/build/';
const main = `
var chunks = [];
function send(m) { window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
async function run() {
  try {
    var bin = atob(chunks.join('')); chunks = [];
    var data = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
    var doc = await pdfjsLib.getDocument({ data: data, isEvalSupported: false }).promise;
    var pages = [];
    for (var n = 1; n <= doc.numPages; n++) {
      var content = await (await doc.getPage(n)).getTextContent();
      var lines = [], line = null;
      content.items.forEach(function (item) {
        var y = item.transform[5];
        if (!line || Math.abs(line.y - y) > 2) { line = { y: y, text: '' }; lines.push(line); }
        line.text += item.str;
      });
      pages.push(lines.filter(function (l) { return l.text.trim(); }));
      if (n % 10 === 0) send({ progress: n + ' / ' + doc.numPages });
    }
    var info = await doc.getMetadata().catch(function () { return {}; });
    send({ title: (info.info && info.info.Title) || '', paragraphs: pdfParagraphs(pages) });
  } catch (e) {
    send({ error: e && e.name === 'PasswordException' ? 'Bu PDF parola korumalı' : 'PDF okunamadı' });
  }
}
send({ ready: true });
`;
const html = '<!DOCTYPE html><meta charset="utf-8">' + [
  readFileSync(lib + 'pdf.min.js', 'utf8'),
  readFileSync(lib + 'pdf.worker.min.js', 'utf8'),
  readFileSync('src/pdf/extract.js', 'utf8'),
  main,
].map(script).join('');
writeFileSync('src/pdf/html.js', '// otomatik üretildi: node scripts/build-pdf.mjs (pdf.js, Apache 2.0)\nexport default ' + JSON.stringify(html) + ';\n');
console.log(html.length);

import { readFileSync, mkdtempSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert';
import JSZip from 'jszip';

const dir = mkdtempSync(path.join(tmpdir(), 'k-'));
copyFileSync('src/lemma.js', dir + '/lemma.mjs');
for (const m of ['phrases', 'level', 'srs']) writeFileSync(`${dir}/${m}.mjs`, readFileSync(`src/${m}.js`, 'utf8').replace("'./lemma'", "'./lemma.mjs'"));
writeFileSync(dir + '/parse.mjs', readFileSync('src/parse.js', 'utf8').replace("'jszip'", `'${pathToFileURL(path.resolve('node_modules/jszip/lib/index.js'))}'`));
const { findEntries } = await import(pathToFileURL(dir + '/lemma.mjs'));
const { parseEpub, parseText } = await import(pathToFileURL(dir + '/parse.mjs'));

const forms = JSON.parse(readFileSync('assets/dict/forms.json'));
const cache = {};
const get = (w) => {
  const b = /^[a-z]/.test(w) ? w[0] : '_';
  cache[b] ??= JSON.parse(readFileSync(`assets/dict/${b}.json`));
  return Object.hasOwn(cache[b], w) ? cache[b][w] : undefined;
};
for (const w of ['went', 'running', 'stories', 'hesitated', "didn't", 'cracked', 'breathtaking', 'the', 'thing', 'need', 'leaves', 'bigger', 'slowly', 'constructor']) {
  const r = findEntries(w, get, forms);
  console.log(w.padEnd(13), r.map((e) => `${e.word}: ${e.tr.slice(0, 3).join(', ') || e.en[0]?.[1]}`).join(' | '));
}
const sampleText = readFileSync('src/sample.js', 'utf8');
const words = [...new Set(sampleText.slice(sampleText.indexOf('paragraphs')).match(/[A-Za-z]+(?:'[a-z]+)?/g))].filter((w) => w !== 'paragraphs');
const missing = words.filter((w) => !findEntries(w, get, forms).some((e) => e.tr.length));
console.log(`örnek metin: ${words.length} kelime, Türkçesi olmayan: ${missing.join(', ')}`);

const z = new JSZip();
z.file('META-INF/container.xml', '<container><rootfiles><rootfile full-path="OEBPS/c.opf"/></rootfiles></container>');
z.file('OEBPS/c.opf', '<package><metadata><dc:title>Deneme</dc:title></metadata><manifest><item id="a" href="t/1.xhtml"/></manifest><spine><itemref idref="a"/></spine></package>');
z.file('OEBPS/t/1.xhtml', '<html><head><title>x</title></head><body><h1>One</h1><p>It&#8217;s a <i>fine</i>\nday &amp; night.</p></body></html>');
const book = await parseEpub(await z.generateAsync({ type: 'uint8array' }));
assert.deepStrictEqual(book, { title: 'Deneme', paragraphs: ['One', 'It’s a fine day & night.'] });
assert.deepStrictEqual(parseText('junk\n*** START OF THE BOOK ***\nA b\nc.\n\nD.\n\nE.\n*** END OF THE BOOK ***\nx'), ['A b c.', 'D.', 'E.']);
console.log('ayrıştırıcı testleri geçti');

const { findPhrases } = await import(pathToFileURL(dir + '/phrases.mjs'));
const { analyzeBook, levelOf } = await import(pathToFileURL(dir + '/level.mjs'));
const { newCard, review, isDue } = await import(pathToFileURL(dir + '/srs.mjs'));
const phrases = JSON.parse(readFileSync('assets/dict/phrases.json'));
const cefr = JSON.parse(readFileSync('assets/dict/cefr.json'));
const at = (s, w) => findPhrases(s, s.indexOf(w), phrases, forms).map((p) => p.word);
assert(at('The plane took off at noon.', 'off').includes('take off'));
assert(at('He took it off and sat.', 'took').includes('take off'));
assert(at('Please turn the light on.', 'on').includes('turn on'));
assert(at('I cannot walk, let alone run.', 'alone').includes('let alone'));
assert(at('She is looking forward to it.', 'forward').includes('look forward to'));
assert(!at('He put the book on the table.', 'put').includes('put on'));
assert(!at('I gave, up there, a speech.', 'gave').includes('give up'));
assert.deepStrictEqual(at('A constructor.', 'constructor'), []);
assert.strictEqual(levelOf('went', cefr, forms), 'A1');
assert.strictEqual(levelOf('constructor', cefr, forms) === undefined, false);
const now = new Date(2026, 11, 31);
let card = newCard({ word: 'x' }, now);
assert.strictEqual(card.due, '2027-01-01');
assert(!isDue(card, '2026-12-31') && isDue(card, '2027-01-01') && isDue({ word: 'old' }));
const days = [];
for (let c = card; (c = review(c, true, now)); ) days.push(c.due);
assert.deepStrictEqual(days, ['2027-01-03', '2027-01-07', '2027-01-14', '2027-01-30']);
assert.strictEqual(review({ box: 3 }, false, now).box, 0);
const paragraphs = eval(sampleText.slice(sampleText.indexOf('paragraphs: ') + 12, sampleText.lastIndexOf(']') + 1));
console.log('örnek hikâye analizi', JSON.stringify(analyzeBook(paragraphs, cefr, forms)));
console.log('kalıp, seviye ve tekrar testleri geçti');

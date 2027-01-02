import { readFileSync, mkdtempSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert';
import JSZip from 'jszip';

const dir = mkdtempSync(path.join(tmpdir(), 'k-'));
copyFileSync('src/lemma.js', dir + '/lemma.mjs');
for (const m of ['phrases', 'level', 'srs']) writeFileSync(`${dir}/${m}.mjs`, readFileSync(`src/${m}.js`, 'utf8').replace("'./lemma'", "'./lemma.mjs'"));
writeFileSync(dir + '/package.json', '{}');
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
assert.deepStrictEqual(book, { title: 'Deneme', paragraphs: ['One', 'It’s a fine day & night.'], cover: null });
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
const { pace, since } = await import(pathToFileURL(dir + '/srs.mjs'));
assert.strictEqual(pace(''), 1);
assert.strictEqual(pace('1'.repeat(20)), 1.3);
assert.strictEqual(pace('10'.repeat(10)), 0.7);
assert.strictEqual(pace('1111111100'.repeat(2)), 1);
assert.strictEqual(review({ box: 1 }, true, now, 1.3).due, '2027-01-09');
assert.strictEqual(review({ box: 1, lapses: 4 }, true, now).due, '2027-01-04');
assert.strictEqual(since('2026-12-28', '2026-12-31'), '3 gün önce');
writeFileSync(dir + '/book.mjs', readFileSync('src/book.js', 'utf8'));
const { recap } = await import(pathToFileURL(dir + '/book.mjs'));
const storyLines = ['Chapter 1', 'One. Two.', 'Three. Four. Five.'];
assert.strictEqual(recap(storyLines, 2.0013), 'Three. Four.');
assert.strictEqual(recap(storyLines, 2), 'One. Two.');
assert.strictEqual(recap(storyLines, 0), '');
console.log('kalıp, seviye ve tekrar testleri geçti');

for (const m of ['book', 'gutenberg']) copyFileSync(`src/${m}.js`, `${dir}/${m}.mjs`);
copyFileSync('src/lang.js', dir + '/lang.mjs');
writeFileSync(dir + '/backup.mjs', readFileSync('src/backup.js', 'utf8').replace("'./lang'", "'./lang.mjs'"));
writeFileSync(dir + '/mobi.mjs', readFileSync('src/mobi.js', 'utf8').replace("'./parse'", "'./parse.mjs'"));
const { layoutPages, pageOf, positionOf, searchBook, chapters } = await import(pathToFileURL(dir + '/book.mjs'));
const { mergeBackup } = await import(pathToFileURL(dir + '/backup.mjs'));
const { parseOpds, searchBooks } = await import(pathToFileURL(dir + '/gutenberg.mjs'));
const { parseMobi, palmDocDecompress } = await import(pathToFileURL(dir + '/mobi.mjs'));

const long = ['CHAPTER I', 'One two three. '.repeat(100).trim(), 'End here.'];
const pages = layoutPages(long, 300);
assert(pages.length > 4 && pages.every((p) => p.reduce((n, x) => n + x.text.length, 0) <= 320));
assert.strictEqual(pages.flat().filter((x) => x.i === 1).map((x) => x.text).join(' '), long[1]);
assert.strictEqual(pageOf(pages, 2), pages.length - 1);
// Her sayfanın konumu yine o sayfaya döner; dizilim değişse de metin korunur
pages.forEach((p, n) => assert.strictEqual(pageOf(pages, positionOf(p[0].i, p[0].from)), n));
const wide = layoutPages(long, 700);
const middle = pages[3][0];
assert(wide[pageOf(wide, positionOf(middle.i, middle.from))].some((x) => x.i === middle.i && x.from <= middle.from && middle.from < x.from + x.text.length + 1));
assert.deepStrictEqual(searchBook(long, 'END').map((r) => r.i), [2]);
assert.deepStrictEqual(chapters([...long, 'Part of me wanted to go.']).map((c) => c.i), [0]);

// İçindekiler sayfasındaki başlıklar listeye girmez
const body = 'He walked along the street and thought about it for a long while. '.repeat(10);
const titles = (p) => chapters(p).map((c) => `${c.i}:${c.text}`);
const toc = ['Contents', 'PART I', 'CHAPTER I', 'CHAPTER II', 'PART II', 'CHAPTER I', 'CHAPTER II'];
const text = ['PART I', 'CHAPTER I', body, 'CHAPTER II', body, 'PART II', 'CHAPTER I', body, 'CHAPTER II', body];
const real = (from) => ['PART I', 'CHAPTER I', 'CHAPTER II', 'PART II', 'CHAPTER I', 'CHAPTER II']
  .map((t, n) => `${from + [0, 1, 3, 5, 6, 8][n]}:${t}`);
assert.deepStrictEqual(titles([...toc, body, ...text]), real(toc.length + 1)); // arada önsöz var
assert.deepStrictEqual(titles([...toc, ...text]), real(toc.length)); // içindekiler metne bitişik
assert.deepStrictEqual(titles(['CHAPTER I. Down', 'CHAPTER II. Pool', 'CHAPTER I.', 'Down', body, 'CHAPTER II.', body]), ['2:CHAPTER I.', '5:CHAPTER II.']);
assert.deepStrictEqual(titles(['第一章', '第二章', body, '第一章', body, '第二章', body]), ['3:第一章', '5:第二章']);

const empty = { books: [], words: [{ word: 'a' }], known: [], notes: [], bookmarks: { x: [1] }, pos: {} };
const merged = mergeBackup(empty, { app: 'kelime-okur', books: [{ id: '1', title: 'T', paragraphs: ['p'] }], words: [{ word: 'a' }, { word: 'b' }], known: [{ word: 'a' }], notes: [{ id: 'n' }], bookmarks: { x: [1, 2] }, pos: { 1: 3 } });
assert.deepStrictEqual(merged.books, [{ id: '1', title: 'T' }]);
assert.deepStrictEqual([merged.words.length, merged.known.length, merged.bookmarks.x, merged.pos], [2, 0, [1, 2], { 1: 3 }]);
assert.throws(() => mergeBackup(empty, {}));

const opds = '<feed><entry><id>https://www.gutenberg.org/ebooks/search.opds/?x</id><title>Sort</title></entry><entry><updated>x</updated><id>https://www.gutenberg.org/ebooks/521.opds</id><title>Robinson Crusoe &amp; more</title><content type="text">Daniel Defoe</content></entry></feed>';
assert.deepStrictEqual(parseOpds(opds), [{ id: 521, title: 'Robinson Crusoe & more', author: 'Daniel Defoe', url: 'https://www.gutenberg.org/ebooks/521.txt.utf-8' }]);
globalThis.fetch = async (url) => url.includes('opds') ? Promise.reject(new Error('x')) : { ok: true, json: async () => ({ results: [{ id: 1, title: 'B', authors: [{ name: 'A' }] }] }) };
assert.strictEqual((await searchBooks('b'))[0].author, 'A');

// PalmDoc: "abcabc " + boşluk kodlaması
assert.strictEqual(String.fromCharCode(...palmDocDecompress(Uint8Array.from([97, 98, 99, 0x80, 0x18, 0xe1]))), 'abcabc a');
const html = Buffer.from('<html><body><p>Hello mobi world.</p><p>Second &amp; last.</p></body></html>');
const head = Buffer.alloc(16 + 232 + 4);
head.writeUInt16BE(1, 0); head.writeUInt16BE(1, 8); head.write('MOBI', 16); head.writeUInt32BE(232, 20); head.writeUInt32BE(65001, 28);
head.writeUInt32BE(248, 84); head.writeUInt32BE(4, 88); head.write('Test', 248);
const pdb = Buffer.alloc(78 + 16);
pdb.write('BOOKMOBI', 60); pdb.writeUInt16BE(2, 76); pdb.writeUInt32BE(94, 78); pdb.writeUInt32BE(94 + head.length, 86);
assert.deepStrictEqual(parseMobi(Buffer.concat([pdb, head, html])), { title: 'Test', paragraphs: ['Hello mobi world.', 'Second & last.'], cover: null });
console.log('sayfalama, yedek, arama ve MOBI testleri geçti');

for (const m of ['deinflect', 'segment']) writeFileSync(`${dir}/ja-${m}.mjs`, readFileSync(`src/ja/${m}.js`, 'utf8').replace("'./deinflect'", "'./ja-deinflect.mjs'"));
writeFileSync(dir + '/ja-text.mjs', readFileSync('src/ja/text.js', 'utf8').replace("'encoding-japanese'", `'${pathToFileURL(path.resolve('node_modules/encoding-japanese/src/index.js'))}'`));
const { makeSegmenter, isJapanese, analyzeJapanese } = await import(pathToFileURL(dir + '/ja-segment.mjs'));
const { decodeJapanese, cleanAozora, tidy } = await import(pathToFileURL(dir + '/ja-text.mjs'));
const shards = Array.from({ length: 48 }, (_, i) => JSON.parse(readFileSync(`assets/ja/${i}.json`)));
const part = (k) => (w) => { const d = shards[w.charCodeAt(0) % 48][k]; return Object.hasOwn(d, w) ? d[w] : undefined; };
const segment = makeSegmenter(part('h'), part('a'));
const bases = (s) => segment(s).filter((x) => x.word).map((x) => x.base);
assert.deepStrictEqual(bases('私は毎朝パンを食べます。'), ['私', 'は', '毎朝', 'パン', 'を', '食べる']);
assert(bases('彼女は本を読んでいる。').includes('読む'));
assert(bases('映画を見に行きました。').includes('行く'));
assert(bases('食べさせられた。').includes('食べる'));
assert(bases('行きたくなかった。').includes('行く'));
assert.strictEqual(segment('猫、犬。').map((x) => x.text).join(''), '猫、犬。');
assert(isJapanese(['これは本です。']) && !isJapanese(['A book.']));
assert.strictEqual(tidy('これは 本　です。 OK go'), 'これは本です。 OK go');
assert.strictEqual(cleanAozora('吾輩《わがはい》は｜猫［＃「猫」に傍点］').trim(), '吾輩は猫');
assert.strictEqual(decodeJapanese(Uint8Array.from([0x82, 0xb1, 0x82, 0xea, 0x82, 0xcd, 0x96, 0x7b])), 'これは本');
assert.strictEqual(decodeJapanese(new TextEncoder().encode('これは本')), null);
const { htmlToParagraphs } = await import(pathToFileURL(dir + '/parse.mjs'));
assert.deepStrictEqual(htmlToParagraphs('<body><p><ruby>漢字<rp>(</rp><rt>かんじ</rt><rp>)</rp></ruby>です。</p></body>'), ['漢字です。']);
console.log('Japonca analizi', JSON.stringify(analyzeJapanese(['私は毎週図書館へ行って、好きな本を読みます。'], segment, part('h'))));
console.log('Japonca testleri geçti');

// Almanca, Fransızca, İspanyolca
copyFileSync('src/eu/core.js', dir + '/eu.mjs');
copyFileSync('src/eu/samples.js', dir + '/eusamples.mjs');
const { makeEu, analyzeEu, detectLanguage, splitWords } = await import(pathToFileURL(dir + '/eu.mjs'));
const { euSamples } = await import(pathToFileURL(dir + '/eusamples.mjs'));
const euOf = (l) => makeEu((k, n) => JSON.parse(readFileSync(`assets/eu/${l}/${k}${n}.json`)), l);
const de = euOf('de'), fr = euOf('fr'), es = euOf('es'), it = euOf('it'), pt = euOf('pt');
for (const s of euSamples) assert.strictEqual(detectLanguage(s.paragraphs), s.id.slice(-2));
assert.strictEqual(detectLanguage(paragraphs), 'en');
const has = (d, w, base, tr) => assert(d.lookup(w).some((e) => e.word === base && e.tr.includes(tr)), `${w} -> ${base}: ${tr}`);
has(de, 'ging', 'gehen', 'gitmek'); has(de, 'Häuser', 'haus', 'ev'); has(de, 'Brief', 'brief', 'mektup');
has(fr, 'allons', 'aller', 'gitmek'); has(fr, 'maison', 'maison', 'ev');
has(es, 'vive', 'vivir', 'yaşamak'); has(es, 'casa', 'casa', 'ev');
has(it, 'andato', 'andare', 'gitmek'); has(it, 'casa', 'casa', 'ev'); has(it, 'finestra', 'finestra', 'pencere');
has(pt, 'foi', 'ir', 'gitmek'); has(pt, 'casa', 'casa', 'ev'); has(pt, 'janela', 'janela', 'pencere');
// Kök daha seyrekse kelimenin kendisi önde
assert.strictEqual(es.lookup('casa')[0].word, 'casa');
assert.strictEqual(it.lookup('libro')[0].word, 'libro');
assert.strictEqual(es.lookup('fuimos')[0].word, 'ir');
assert.deepStrictEqual(splitWords("L'uomo dell’acqua", 'it').filter((x) => x.word).map((x) => x.text), ['uomo', 'acqua']);
copyFileSync('src/verbs.js', dir + '/newverbs.mjs');
const { VERBS: newVerbs } = await import(pathToFileURL(dir + '/newverbs.mjs'));
for (const l of ['it', 'pt']) assert(newVerbs[l].length >= 30 && newVerbs[l].every((r) => r.length === 4 && r.every(Boolean)), l);
const wake = 'Anna steht jeden Morgen um sieben Uhr auf.';
assert(de.phrases(wake, wake.indexOf('steht')).some((p) => p.word === 'aufstehen'));
assert.deepStrictEqual(splitWords("L'homme d’ici", 'fr').filter((x) => x.word).map((x) => x.text), ['homme', 'ici']);
assert.strictEqual(splitWords("L'homme d’ici", 'fr').map((x) => x.text).join(''), "L'homme d’ici");
for (const s of euSamples) console.log(s.id, analyzeEu(s.paragraphs, euOf(s.id.slice(-2)).rankOf, s.id.slice(-2)).level);
assert.deepStrictEqual(chapters(['Erstes Kapitel', body, 'Zweites Kapitel', body]).map((c) => c.i), [0, 2]);
assert.deepStrictEqual(chapters(['Chapitre I', 'Chapitre II', body, 'Chapitre I', body, 'Chapitre II', body]).map((c) => c.i), [3, 5]);
console.log('Almanca, Fransızca, İspanyolca, İtalyanca, Portekizce testleri geçti');

// Kitap adı, istatistik, oyunlar
for (const m of ['title', 'srs']) copyFileSync(`src/${m}.js`, `${dir}/${m}.mjs`);
for (const m of ['stats', 'practice']) writeFileSync(`${dir}/${m}.mjs`, readFileSync(`src/${m}.js`, 'utf8').replace("'./srs'", "'./srs.mjs'"));
const { guessTitle, isJunk } = await import(pathToFileURL(dir + '/title.mjs'));
const { addActivity, streak } = await import(pathToFileURL(dir + '/stats.mjs'));
const { pickWords, cloze, choices, isRight } = await import(pathToFileURL(dir + '/practice.mjs'));
const yellow = ['THE KING IN YELLOW', 'BY ROBERT W. CHAMBERS', 'Original publication date: 1895'];
assert.strictEqual(guessTitle(yellow, 'The%20King%20in%20Yellow.pdf'), 'The King in Yellow');
assert.strictEqual(guessTitle(yellow, 'The%20King%20in%20Yellow%20-%20Robert%20Chambers.pdf'), 'The King in Yellow');
assert.strictEqual(guessTitle(['走れメロス', '太宰治', 'メロスは激怒した。'], '50724_ruby_39849.zip'), '走れメロス');
assert.strictEqual(guessTitle(yellow, 'x.pdf', 'Real Title'), 'Real Title');
assert.strictEqual(guessTitle(['Some text here that is the first line'], 'My Summer Notes.txt'), 'My Summer Notes');
assert(isJunk('50724_ruby_39849') && isJunk('The%20King') && !isJunk('1984 by Orwell') && !isJunk('走れメロス'));
const noon = new Date(2026, 0, 10);
let st = addActivity({}, { seconds: 90 }, new Date(2026, 0, 9));
assert.strictEqual(streak(st, noon), 1);
st = addActivity(st, { added: 1 }, noon);
assert.strictEqual(streak(st, noon), 2);
assert.strictEqual(streak(st, new Date(2026, 0, 12)), 0);
const picked = pickWords(['the lantern and Clara', 'a lantern near Clara', 'the'], (p) => p.split(' ').map((text) => ({ text })),
  (w) => ({ word: w, meaning: 'm', hard: w.length > 3 }), new Set());
assert.deepStrictEqual(picked.map((x) => x.word), ['lantern', 'near']);
assert.deepStrictEqual(cloze({ word: 'fond', sentence: 'Never fond of it.' }), { text: 'Never _____ of it.', answer: 'fond' });
assert.strictEqual(cloze({ word: 'art', sentence: 'The start.' }), null);
assert.strictEqual(choices({ word: 'a', meaning: '1' }, [{ meaning: '1' }, { meaning: '2' }, { meaning: '3' }]).length, 3);
assert(isRight(' Fond. ', 'fond') && !isRight('', undefined));
console.log('Ad, istatistik ve oyun testleri geçti');

// Sesli kitap eşleştirme
copyFileSync('src/librivox.js', `${dir}/librivox.mjs`);
const { pickRecording, apiUrl } = await import(pathToFileURL(dir + '/librivox.mjs'));
const rec = (id, title, language, src) => ({ id, title, language, url_text_source: src, sections: [{ title: 'Ch 1', listen_url: 'http://x/1.mp3', playtime: '60' }] });
const list = { books: [rec('1', 'The Time Machine', 'German', ''), rec('2', 'The Time Machine (version 2)', 'English', 'http://www.gutenberg.org/ebooks/350'), rec('3', 'Zeitmaschine', 'English', 'https://www.gutenberg.org/etext/35')] };
assert.strictEqual(pickRecording(list, { title: 'The Time Machine', gid: 35, lang: 'en' }).id, '3');
assert.strictEqual(pickRecording(list, { title: 'The Time Machine: An Invention', lang: 'en' }).id, '2');
assert.strictEqual(pickRecording(list, { title: 'Dracula', lang: 'en' }), null);
assert.strictEqual(pickRecording(list, { title: 'The Time Machine', lang: 'de' }).sections[0].url, 'https://x/1.mp3');
assert(apiUrl('The Time Machine').includes('title=%5ETime%20Machine&'));
console.log('Sesli kitap testleri geçti');

// Ses dili yalnızca dil kodu olmalı
copyFileSync('src/lang.js', `${dir}/lang-speech.mjs`);
const { speechOf } = await import(pathToFileURL(dir + '/lang-speech.mjs'));
for (const l of ['en', 'ja', 'de', 'fr', 'es']) assert.strictEqual(speechOf(l), l);
assert.strictEqual(speechOf(undefined), 'en');
console.log('Ses dili testleri geçti');

// v3.0: bölüm eşleştirme, karne, zorluk etiketi, widget
copyFileSync('src/book.js', `${dir}/book-m.mjs`);
writeFileSync(`${dir}/match.mjs`, readFileSync('src/match.js', 'utf8').replace("'./book'", "'./book-m.mjs'"));
const { matchSection } = await import(pathToFileURL(dir + '/match.mjs'));
const secs = (titles) => titles.map((title) => ({ title, seconds: 100 }));
const story = ['THE MASK', 'x'.repeat(500), 'THE YELLOW SIGN', 'y'.repeat(500)];
assert.deepStrictEqual(matchSection(secs(['01 - The Mask', '02 - The Yellow Sign']), [], story, 3), { index: 1, exact: true });
const ch = ['Chapter II', 'z'.repeat(400)];
assert.strictEqual(matchSection(secs(['Chapter 1', 'Chapter 2', 'Chapter 3']), [{ i: 0, text: 'Chapter II' }], ch, 1).index, 1);
assert.strictEqual(matchSection(secs(['Chapters 1-2', 'Chapters 3-4']), [{ i: 0, text: 'Chapter 3' }], ['Chapter 3', 'z'], 1).index, 1);
assert.deepStrictEqual(matchSection(secs(['Part 0', 'Part 1']), [], ['a'.repeat(100), 'b'.repeat(100), 'c'.repeat(100), 'd'.repeat(100)], 3), { index: 1, exact: false });
copyFileSync('src/unknown.js', `${dir}/unknown.mjs`);
const { difficultyLabel } = await import(pathToFileURL(dir + '/unknown.mjs'));
assert.strictEqual(difficultyLabel({ level: 'B1', share: [60, 20, 12, 3, 1, 1, 3] }, 'B1'), 'B1 · bilmediğin kelime ~%8');
assert.strictEqual(difficultyLabel({}, 'B1'), '');
copyFileSync('src/report.js', `${dir}/report.mjs`);
const { monthReport, monthKey } = await import(pathToFileURL(dir + '/report.mjs'));
assert.strictEqual(monthKey(-1, new Date(2026, 0, 15)), '2025-12');
const rep = monthReport({ '2026-12-01': { seconds: 3600, added: 5, reviews: 2 }, '2026-11-30': { seconds: 60, added: 1, reviews: 0 } }, [{ title: 'A', status: 'done', doneAt: '2026-12-02' }, { title: 'B', status: 'done' }], '2026-12');
assert.deepStrictEqual([rep.title, rep.minutes, rep.words, rep.days, rep.books.length], ['Aralık 2026', 60, 5, 1, 1]);
console.log('v3.0 testleri geçti');

// v4.7: seviye testi ve dil başına seviye
copyFileSync('src/leveltest.js', `${dir}/leveltest.mjs`);
const { makeTest, testResult } = await import(pathToFileURL(dir + '/leveltest.mjs'));
const pool = Object.fromEntries(['A1', 'A2', 'B1', 'B2', 'C1'].map((l) => [l, Array.from({ length: 8 }, (_, i) => ({ word: l + i, meaning: l + 'm' + i }))]));
const qs = makeTest(pool);
assert.strictEqual(qs.length, 25);
assert(qs.every((q) => q.options.length === 4 && q.options.includes(q.meaning) && new Set(q.options).size === 4));
const yes = (n) => Array(n).fill(true);
assert.strictEqual(testResult(qs, yes(25)), 'C1');
assert.strictEqual(testResult(qs, [false, false]), 'A1');
assert.strictEqual(testResult(qs, [...yes(10), false, false]), 'A2');
assert.strictEqual(testResult(qs, [...yes(4), false, ...yes(3)]), null);
const { userLevel } = await import(pathToFileURL(dir + '/level.mjs'));
assert.deepStrictEqual([userLevel({ level: 'B1', levels: { de: 'A2' } }, 'de'), userLevel({ level: 'B1', levels: { de: 'A2' } }, 'fr')], ['A2', 'B1']);
const some = analyzeEu(['haus haus xyz'], (w) => (w === 'haus' ? 9000 : 0), 'de', (w) => w === 'haus');
assert.deepStrictEqual([some.percent.C1 > 0, some.mine.C1, some.mine.A1 > 0], [true, 0, true]);
console.log('v4.7 testleri geçti');

// v5.0: alıştırmalar
for (const m of ['exercise', 'practice', 'verbs']) writeFileSync(`${dir}/${m}-5.mjs`, readFileSync(`src/${m}.js`, 'utf8').replace("'./practice'", "'./practice-5.mjs'"));
const ex = await import(pathToFileURL(dir + '/exercise-5.mjs'));
assert.deepStrictEqual(ex.latinWords("L'été, don't stop-now!"), ["L'été", "don't", 'stop-now']);
assert.deepStrictEqual(ex.compare(['I', 'am', 'here'], ['i', 'am', 'here']), { hit: [true, true, true], right: 3, ok: true });
assert.deepStrictEqual(ex.compare(['a', 'b', 'c', 'd'], ['a', 'x', 'c']).hit, [true, false, true, false]);
assert.strictEqual(ex.compare(['a'], ['a', 'b']).ok, false);
assert.strictEqual(ex.units('猫です。', 'ja').length, 3);
assert.deepStrictEqual(ex.usable(['“The cat sat down.”', 'Too short.', 'The cat sat down.'], 'en'), ['The cat sat down.']);
assert(!ex.sameOrder(ex.scramble(['a', 'b', 'c']), ['a', 'b', 'c']));
assert.deepStrictEqual(ex.hardCards([{ w: 1 }, { w: 2, lapses: 1 }, { w: 3, lapses: 3 }]).map((c) => c.w), [3, 2]);
assert.deepStrictEqual(ex.mix([[1, 2, 3], [], ['a']], 3), [1, 'a', 2]);
const { VERBS } = await import(pathToFileURL(dir + '/verbs-5.mjs'));
assert(Object.values(VERBS).every((l) => l.length >= 30 && l.every((r) => r.length === 4 && r.every(Boolean))), 'fiil satırı bozuk');
const { review: rv } = await import(pathToFileURL(dir + '/srs.mjs'));
assert.strictEqual(rv({ box: 2, lapses: 1 }, false).lapses, 2);
console.log('v5.0 testleri geçti');

// v4.0: seri dondurma, takvim, arama, süre tahmini, adlar, sesi takip, paylaşım
for (const m of ['search', 'pace', 'names', 'article', 'badges']) {
  writeFileSync(`${dir}/${m}-4.mjs`, readFileSync(`src/${m}.js`, 'utf8').replace("'./stats'", "'./stats.mjs'"));
}
const v4 = async (m) => import(pathToFileURL(`${dir}/${m}-4.mjs`));
const { history, monthDays } = await import(pathToFileURL(dir + '/stats.mjs'));
const read = (days) => Object.fromEntries(days.map((d) => [`2026-01-${String(d).padStart(2, '0')}`, { seconds: 90, added: 0, reviews: 0 }]));
let h = history(read([1, 2, 3, 4, 5, 6, 7, 9]), new Date(2026, 0, 9));
assert.deepStrictEqual([h.streak, h.freezes, h.frozen], [8, 0, ['2026-01-08']]);
h = history(read([1, 2, 3, 4, 5, 6, 7]), new Date(2026, 0, 11));
assert.strictEqual(h.streak, 0);
assert.strictEqual(h.best, 7);
assert.strictEqual(monthDays(0, new Date(2026, 11, 15)).filter(Boolean).length, 31);
assert.strictEqual(monthDays(0, new Date(2026, 11, 15)).indexOf('2026-12-01'), 1);
const { matches } = await v4('search');
assert(matches('isik', 'IŞIK') && matches('miser', 'Les Misérables') && matches('', 'x') && !matches('z', 'abc'));
const { badges } = await v4('badges');
assert(badges(read([1, 2, 3]), [{ status: 'done' }], 12, new Date(2026, 0, 3)).filter((b) => b.earned).map((b) => b.id).join() === 'book1,word10,streak3');
const { minutesLeft, daysLeft } = await v4('pace');
assert.strictEqual(minutesLeft(['x'.repeat(825), 'y'.repeat(825)], 0), 2);
assert.strictEqual(daysLeft(100, [], 10), 10);
const { findNames } = await v4('names');
const tale = ['Yesterday Clara walked to London. The rain fell on Clara as she spoke with Mr. Gray.', 'In London the people knew Clara well, and old Mr. Gray lived in London too. The end.'];
const found = findNames(tale);
assert.deepStrictEqual(found.people.map((x) => x.name), ['Clara', 'Gray']);
assert.deepStrictEqual(found.places.map((x) => x.name), ['London']);
const { articleOf, textOf } = await v4('article');
assert.deepStrictEqual(articleOf('<title>T</title><nav><p>menu menu menu menu menu menu menu</p></nav><article><p>Hello &amp; welcome to this <b>long</b> article text.</p></article>'), { title: 'T', paragraphs: ['Hello & welcome to this long article text.'] });
assert.strictEqual(textOf('One\n\nTwo').paragraphs.length, 2);
const { sectionRange, followPosition } = await import(pathToFileURL(dir + '/match.mjs'));
const paras = ['a'.repeat(100), 'b'.repeat(100), 'c'.repeat(100), 'd'.repeat(100)];
const two = [{ title: 'x', seconds: 100 }, { title: 'y', seconds: 100 }];
assert.deepStrictEqual(sectionRange(two, [], paras, 1), [2, 4]);
assert.deepStrictEqual(sectionRange(two, [{ i: 1 }, { i: 3 }], paras, 0), [1, 3]);
assert.strictEqual(followPosition([0, 4], paras, 60, 100).p, 2);
console.log('v4.0 testleri geçti');

const { wordLang } = await import(pathToFileURL((writeFileSync(`${dir}/wordlang.mjs`, readFileSync('src/wordlang.js', 'utf8')), `${dir}/wordlang.mjs`)));
assert.strictEqual(wordLang({ word: 'monsieur', lang: 'en', meaning: '(çoğ.) messieurs (Fr.) bay' }), 'fr');
assert.strictEqual(wordLang({ word: 'rue', lang: 'en', sentence: 'OF THE FIELDS RUE BARRÉE THE' }), 'fr');
assert.strictEqual(wordLang({ word: 'rue', lang: 'en', sentence: 'You will rue the day.' }), 'en');
assert.strictEqual(wordLang({ word: 'vague', lang: 'en', meaning: 'muğlak' }), 'en');
assert.strictEqual(wordLang({ word: 'monsieur', lang: 'en', wordLang: 'en' }), 'en');
assert.strictEqual(wordLang({ word: 'Haus', lang: 'de' }), 'de');
console.log('Kelime dili testleri geçti');

const { anchorPosition, addAnchor } = await import(pathToFileURL(dir + '/match.mjs'));
const hundred = ['a'.repeat(1000), 'b'.repeat(1000), 'c'.repeat(1000)];
assert.deepStrictEqual(anchorPosition([{ time: 30, p: 1, char: 0 }], hundred, 10, 15), { p: 1, char: 0 });
assert.deepStrictEqual(anchorPosition([{ time: 30, p: 1, char: 0 }], hundred, 40, 15), { p: 1, char: 150 });
assert.deepStrictEqual(anchorPosition([{ time: 0, p: 0, char: 0 }, { time: 100, p: 2, char: 0 }], hundred, 50, 15), { p: 1, char: 0 });
assert.deepStrictEqual(addAnchor([{ time: 10, p: 2, char: 0 }], { time: 60, p: 1, char: 5 }), [{ time: 60, p: 1, char: 5 }]);
console.log('Eşitleme testleri geçti');

const { addAuto, syncWindow } = await import(pathToFileURL(dir + '/match.mjs'));
const { align, bookIndex, heardWords } = await import(pathToFileURL((writeFileSync(`${dir}/align.mjs`, readFileSync('src/align.js', 'utf8')), `${dir}/align.mjs`)));
const printed = bookIndex([
  'Preface to this edition, written many years later by a patient editor who had never met the author.',
  'The old lighthouse keeper climbed the narrow stairs every evening and lit the great lamp before the fishing boats came home.',
  'His daughter waited by the window, counting the sails one by one until the last of them had passed the black rocks.',
]);
// Giriş konuşması ve tanıma hataları ("keeper" yerine "keep or") eşleşmeyi bozmamalı
const spoken = [
  { t0: 0, t1: 1000, text: ' This is a free recording. All free recordings are in the public domain.' },
  { t0: 1000, t1: 2500, text: ' The old lighthouse keep or climbed the narrow stairs every evening and lit the great lamp' },
  { t0: 2500, t1: 4500, text: ' before the fishing boats came home. His daughter waited by the window counting the sails one by one' },
];
const places = align(printed, heardWords(spoken, 0));
assert.strictEqual(places.length, 2);
assert.strictEqual(places[0].p, 1);
assert.ok(places[0].time >= 10 && places[0].time < 20);
assert.strictEqual(places[1].p, 2);
assert.deepStrictEqual(align(printed, heardWords(spoken.slice(0, 1), 0)), []);
assert.strictEqual(addAuto([{ time: 50, p: 2, char: 0 }], { time: 70, p: 1, char: 0 }).length, 1);
assert.strictEqual(addAuto([{ time: 50, p: 1, char: 0 }], { time: 200, p: 2, char: 0 })[1].auto, true);
assert.deepStrictEqual(syncWindow(undefined, 10), [0, 60]);
assert.deepStrictEqual(syncWindow([{ time: 25 }], 100), null);
assert.deepStrictEqual(syncWindow([{ time: 25 }], 300), [308, 30]);
console.log('Otomatik eşitleme testleri geçti');

const { markRange, wordBounds } = await import(pathToFileURL((writeFileSync(`${dir}/marks.mjs`, readFileSync('src/marks.js', 'utf8')), `${dir}/marks.mjs`)));
const piece = { text: 'the sea and the sky', from: 100 };
assert.deepStrictEqual(markRange({ sentence: 'the', at: 112 }, piece), [12, 15]);
assert.deepStrictEqual(markRange({ sentence: 'the' }, piece), [0, 3]);
assert.deepStrictEqual(markRange({ sentence: 'old the sea', at: 96 }, piece), [0, 7]);
assert.strictEqual(markRange({ sentence: 'moon', at: 100 }, piece), null);
assert.deepStrictEqual(wordBounds('the sea, and', 5), [4, 7]);
assert.deepStrictEqual(wordBounds('the sea, and', 8), [4, 7]);
assert.deepStrictEqual(wordBounds("don't go", 2), [0, 5]);
console.log('Çizim testleri geçti');

// Sürüm karşılaştırma ve yedek hatırlatması
for (const m of ['update', 'reminders']) writeFileSync(`${dir}/${m}.mjs`, readFileSync(`src/${m}.js`, 'utf8'));
const { isNewer } = await import(pathToFileURL(dir + '/update.mjs'));
const { needsBackup } = await import(pathToFileURL(dir + '/reminders.mjs'));
assert.ok(isNewer('v5.10', '5.9') && isNewer('v6.0', '5.9'));
assert.ok(!isNewer('v5.1', '5.1') && !isNewer('v5.0', '5.1') && !isNewer(null, '5.1'));
assert.ok(needsBackup({}, 12, 0) && !needsBackup({}, 3, 1) && !needsBackup({ backupDir: {} }, 12, 0));
assert.ok(!needsBackup({ savedAt: Date.now() }, 12, 0) && needsBackup({ backupAsked: Date.now() - 15 * 86400000 }, 12, 0));
console.log('Sürüm ve yedek hatırlatma testleri geçti');

const { meaningText } = await import(pathToFileURL(dir + '/lemma.mjs'));
const first = (w) => meaningText(findEntries(w, get, forms)[0]);
assert.match(first('drawer'), /^göz, çekmece/);
assert.match(first('fierce'), /^sert/);
assert.match(first('book'), /^kitap/);
assert.ok(first('the').length > 0);
assert.strictEqual(meaningText({ tr: [], en: [['n', 'a thing']] }), 'a thing');
console.log('kısa anlam testleri geçti:', ['drawer', 'went', 'run', 'light', 'found', 'leaves', 'thing'].map((w) => `${w} → ${first(w)}`).join(' | '));

// v6.0: makale bağlantısı, öneriler, ilerleme hikâyesi
for (const [m, from] of [['article6', 'article'], ['suggest6', 'suggest']]) writeFileSync(`${dir}/${m}.mjs`, readFileSync(`src/${from}.js`, 'utf8'));
const a6 = await import(pathToFileURL(`${dir}/article6.mjs`));
assert.strictEqual(a6.linkIn('Great story https://example.com/a?b=1'), 'https://example.com/a?b=1');
assert.strictEqual(a6.linkIn('x'.repeat(300) + ' https://example.com'), null);
assert.strictEqual(a6.linkIn('no link here'), null);
assert.strictEqual(a6.articleOf('<meta property="og:title" content="It\'s here"><title>T</title><main><p>A paragraph long enough to be kept in.</p><p>A paragraph long enough to be kept in.</p></main>').title, "It's here");
const { suggestFor } = await import(pathToFileURL(`${dir}/suggest6.mjs`));
for (const lang of ['en', 'de', 'fr', 'es', 'it', 'pt']) for (const level of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) assert.ok(suggestFor(lang, level).length, lang + level);
writeFileSync(`${dir}/story6.mjs`, readFileSync('src/story.js', 'utf8').replace("'./stats'", "'./stats.mjs'").replace("'./srs'", "'./srs.mjs'").replace("'./report'", "'./report6.mjs'"));
writeFileSync(`${dir}/report6.mjs`, "export const MONTHS = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];");
const { story: tell } = await import(pathToFileURL(`${dir}/story6.mjs`));
assert.deepStrictEqual(tell({}, [], 0), []);
const told = tell({ '2026-11-20': { seconds: 600, added: 1, reviews: 0 }, '2026-12-30': { seconds: 1200, added: 0, reviews: 3 } }, [{ status: 'done' }], 12, '', new Date(2027, 0, 2));
assert.strictEqual(told[0][1], 'Yolculuğun 20 Kasım 2026 günü başladı.');
assert.ok(told.some(([, x]) => x.includes('10 dakika daha fazla')));
assert.strictEqual(new Set(told.map((x) => x[0])).size, told.length);

// v6.1: PDF bağlantıları
assert.ok(a6.isPdf(new TextEncoder().encode('%PDF-1.7')));
assert.ok(!a6.isPdf(new TextEncoder().encode('<html>')));
assert.strictEqual(a6.toBase64(new Uint8Array(70000)), Buffer.alloc(70000).toString('base64'));
assert.strictEqual(a6.linkName('10.17064-x.pdf https://share.google/abc', 'https://share.google/abc'), '10.17064-x.pdf');
assert.strictEqual(a6.linkName('https://a.org/b/Uzun%20yaz%C4%B1.pdf?x=1', 'https://a.org/b/Uzun%20yaz%C4%B1.pdf?x=1'), 'Uzun yazı.pdf');
assert.strictEqual(a6.nextLink('<meta http-equiv="refresh" content="0; url=/d.pdf">', 'https://a.org/x'), 'https://a.org/d.pdf');
assert.strictEqual(a6.nextLink('<meta name="citation_pdf_url" content="https://b.org/m.pdf">', 'https://a.org'), 'https://b.org/m.pdf');
assert.strictEqual(a6.nextLink('<p>x</p>', 'https://a.org'), null);
console.log('PDF bağlantı testleri geçti');

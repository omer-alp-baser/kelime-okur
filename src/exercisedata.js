// Alıştırma malzemesi: kendi kartların, kitaplarının cümleleri ve sözlükler
import shards from '../assets/eu';
import { sentences } from './book';
import { eu } from './eu';
import { euSamples } from './eu/samples';
import { segmentJa } from './ja';
import { sampleJa } from './ja/sample';
import { EU } from './lang';
import { userLevel } from './level';
import { compare, latinWords, mix, scramble, hardCards, units, usable } from './exercise';
import { choices, shuffle } from './practice';
import { sample } from './sample';
import { loadBook } from './storage';
import { testPool } from './testwords';
import { TEST_LEVELS } from './leveltest';
import { FORMS, VERBS } from './verbs';
import { wordLang } from './wordlang';

export const cardsOf = (cards, lang) => cards.filter((c) => wordLang(c) === lang);
export const wordsOf = (sentence, lang) => (lang === 'ja' ? segmentJa(sentence).filter((x) => x.word).map((x) => x.text) : latinWords(sentence));

const sampleOf = (lang) => (lang === 'en' ? sample : lang === 'ja' ? sampleJa : euSamples.find((s) => s.id === `sample-${lang}`));

// Önce kartlarının cümleleri, sonra kitaplarında kaldığın yerin çevresi; yetmezse örnek hikâye
export async function loadSentences(lang, { saved, books, prefs }) {
  const own = cardsOf(saved, lang).map((c) => c.sentence);
  const mine = books.filter((b) => !b.id.startsWith('sample') && (prefs.langs?.[b.id] || b.lang || b.diff?.lang || 'en') === lang).slice(0, 3);
  for (const b of mine) {
    try {
      const paragraphs = await loadBook(b.id);
      const at = Math.max(0, Math.floor(prefs.pos[b.id] || 0) - 20);
      for (const p of paragraphs.slice(at, at + 60)) own.push(...sentences(p));
    } catch { /* okunamayan kitap atlanır */ }
  }
  const found = usable(own, lang);
  return found.length >= 12 ? found : usable([...own, ...(sampleOf(lang)?.paragraphs || []).flatMap(sentences)], lang, 20);
}

// Kartlar azsa seviyene uygun sözlük kelimeleriyle tamamlanır
function wordPairs(lang, saved, prefs, count) {
  const cards = shuffle(cardsOf(saved, lang)).filter((c) => c.meaning).map((c) => ({ word: c.word, meaning: c.meaning.split(/[;\n]/)[0].slice(0, 40), card: c }));
  const pool = testPool(lang);
  const top = TEST_LEVELS.indexOf(userLevel(prefs, lang));
  const extra = shuffle(TEST_LEVELS.slice(0, top + 1).flatMap((l) => pool[l] || []));
  const out = [];
  for (const x of [...cards, ...extra]) {
    if (!out.some((o) => o.word === x.word || o.meaning === x.meaning)) out.push(x);
    if (out.length === count) break;
  }
  return out;
}

const ARTICLES = { de: { m: 'der', f: 'die', n: 'das' }, fr: { m: 'un', f: 'une' }, es: { m: 'el', f: 'la' }, it: { m: 'eril (il, lo)', f: 'dişil (la)' }, pt: { m: 'o', f: 'a' } };

function genderQuestions(lang, saved, count) {
  const articles = ARTICLES[lang];
  const nouns = [];
  const add = (word, gender, meaning, card) => {
    if (!articles[gender] || !meaning || word.includes(' ') || nouns.some((n) => n.word === word)) return;
    nouns.push({ type: 'gender', word: lang === 'de' ? word[0].toUpperCase() + word.slice(1) : word, answer: articles[gender], options: Object.values(articles), meaning, card });
  };
  for (const c of shuffle(cardsOf(saved, lang))) {
    const e = eu(lang).entry(c.word.toLowerCase());
    if (e?.meanings.some((m) => m.pos === 'isim')) add(e.word, e.gender, c.meaning, c);
  }
  for (const n of shuffle(shards[lang].h.map((_, i) => i)).slice(0, 3)) {
    for (const [word, [meanings, , rank, gender]] of shuffle(Object.entries(shards[lang].h[n]()))) {
      if (nouns.length >= count * 2) break;
      if (rank && rank <= 3000 && meanings[0]?.[0] === 'isim') add(word, gender, meanings[0][1], null);
    }
  }
  // Kartlarındaki adlar önce gelir
  return nouns.slice(0, count);
}

function verbQuestions(lang, count) {
  return shuffle(VERBS[lang] || []).slice(0, count).map(([word, meaning, a, b], i) => ({ type: 'verb', word, meaning, label: FORMS[lang][i % 2], answers: (i % 2 ? b : a).split('/') }));
}

const pickQuestions = (cards, all) => cards.map((card) => ({ type: 'pick', card, options: choices(card, [...all, ...['deniz', 'anahtar', 'yavaşça', 'cesur', 'pencere', 'sessiz'].map((meaning) => ({ meaning, lang: '-' }))]) }));

function buildQuestions(list, lang, count) {
  return shuffle(list).map((sentence) => ({ type: 'build', sentence, words: wordsOf(sentence, lang) }))
    .filter((q) => q.words.length >= 3 && q.words.length <= 14).slice(0, count).map((q) => ({ ...q, chips: scramble(q.words) }));
}
const dictation = (list, count) => shuffle(list).slice(0, count).map((sentence) => ({ type: 'dictation', sentence }));
const matches = (lang, saved, prefs, boards) => {
  const all = wordPairs(lang, saved, prefs, boards * 5);
  return Array.from({ length: boards }, (_, i) => all.slice(i * 5, i * 5 + 5)).filter((p) => p.length >= 3)
    .map((pairs) => ({ type: 'match', pairs, right: shuffle(pairs.map((_, i) => i)) }));
};

export const hasGrammar = (lang) => !!VERBS[lang];
export const hasArticles = (lang) => EU.includes(lang);

export function makeRound(kind, lang, { saved, prefs, list }) {
  if (kind === 'shadow') return shuffle(list).slice(0, 5).map((sentence) => ({ type: 'shadow', sentence }));
  if (kind === 'dictation') return dictation(list, 5);
  if (kind === 'build') return buildQuestions(list, lang, 6);
  if (kind === 'match') return matches(lang, saved, prefs, 3);
  if (kind === 'gender') return genderQuestions(lang, saved, 10);
  if (kind === 'verb') return verbQuestions(lang, 8);
  if (kind === 'hard') return pickQuestions(hardCards(cardsOf(saved, lang)).slice(0, 10), saved);
  // Günlük karışık tur
  const own = cardsOf(saved, lang);
  const picks = [...new Set([...hardCards(own), ...shuffle(own)])].slice(0, 4);
  return mix([
    pickQuestions(picks, saved),
    buildQuestions(list, lang, 3),
    hasArticles(lang) ? genderQuestions(lang, saved, 2) : [],
    matches(lang, saved, prefs, 1),
    hasGrammar(lang) ? verbQuestions(lang, 2) : [],
    dictation(list, 2),
  ]);
}

export { compare, units };

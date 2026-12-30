// Japonca sözlüğü uygulamaya bağlar
import { kanji, shards } from '../../assets/ja';
import { lookup } from '../dict';
import common from './common';
import kanjiTr from './kanji-tr';
import { analyzeJapanese, kanjiIn, makeSegmenter, PARTICLES } from './segment';

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const get = (part) => (w) => {
  if (!w) return undefined;
  const data = shards[w.charCodeAt(0) % shards.length]()[part];
  return has(data, w) ? data[w] : undefined;
};
const head = get('h');
const alias = get('a');
const split = makeSegmenter(head, alias);

const cache = new Map();
export function segmentJa(text) {
  let tokens = cache.get(text);
  if (!tokens) {
    tokens = split(text);
    if (cache.size > 300) cache.clear();
    cache.set(text, tokens);
  }
  return tokens;
}

export const levelForJa = (word) => { const n = head(word)?.[4]; return n ? `N${n}` : null; };
export const analyzeJa = (paragraphs, known) => analyzeJapanese(paragraphs, split, head, undefined, known);

// İngilizce anlamdan yaklaşık Türkçe karşılık
export function approxTurkish(gloss) {
  const word = gloss.replace(/\([^)]*\)/g, '').split(/[;,]/)[0].trim().replace(/^(to be|to|a|an|the) /i, '');
  if (!/^[A-Za-z-]+$/.test(word)) return '';
  const entry = lookup(word)[0];
  return entry?.word === word.toLowerCase() ? entry.tr.slice(0, 2).join(', ') : '';
}

const entryOf = (w) => {
  const e = head(w);
  if (!e) return null;
  const meanings = e[2].map(([pos, text]) => ({ pos, text }));
  const tr = common[w] || [...new Set(meanings.slice(0, 2).map((m) => approxTurkish(m.text)).filter(Boolean))].join('; ');
  return { word: w, reading: e[0], meanings, tr, exactTr: !!common[w], level: e[4] ? `N${e[4]}` : null };
};

// base: metindeki kelimenin sözlük biçimi; surface: metinde göründüğü hâli
export function lookupJa(surface, base) {
  let words = [base || surface, ...(alias(surface) || []), ...(head(surface) ? [surface] : [])];
  if (!base) {
    const tokens = split(surface).filter((t) => t.word);
    if (tokens.length === 1) words.push(tokens[0].base);
  }
  words = [...new Set(words.flatMap((w) => (head(w) ? [w] : alias(w) || [])))];
  // Ekler için yalnızca ekin kendisi gösterilir (は için "はあ" değil)
  if (PARTICLES.has(surface) && head(surface)) words = [surface];
  const entries = words.slice(0, 3).map(entryOf).filter(Boolean);
  const table = kanji();
  const characters = kanjiIn(entries[0]?.word || surface, table).concat(kanjiIn(surface, table));
  const seen = new Set();
  return {
    entries,
    kanji: characters.filter((k) => !seen.has(k.c) && seen.add(k.c)).map((k) => ({ ...k, tr: kanjiTr[k.c] || '' })),
  };
}

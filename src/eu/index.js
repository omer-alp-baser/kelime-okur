// Almanca, Fransızca, İspanyolca verisini uygulamaya bağlar
import shards from '../../assets/eu';
import { analyzeEu, levelOfRank, makeEu } from './core';

const made = {};
export const eu = (lang) => (made[lang] ||= makeEu((kind, n) => shards[lang][kind][n](), lang));
export const levelForEu = (lang, word) => levelOfRank(eu(lang).rankOf(word));
export const analyzeBookEu = (lang, paragraphs) => analyzeEu(paragraphs, eu(lang).rankOf, lang);

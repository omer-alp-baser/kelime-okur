// Bir kelimenin sözlükte aranacak biçimlerini üretir: "running" -> "run", "went" -> "go"
const vowel = (s) => /[aeiouy]/.test(s);

export function normalize(word) {
  return word.toLowerCase().replace(/’/g, "'").replace(/^[^a-zà-ÿ]+|[^a-zà-ÿ]+$/g, '');
}

export function stripContraction(w) {
  const special = { "can't": 'can', "won't": 'will', "shan't": 'shall' };
  if (Object.prototype.hasOwnProperty.call(special, w)) return special[w];
  return w.replace(/(n't|'s|'re|'ve|'ll|'d|'m|')$/, '');
}

export function suffixStems(w) {
  const out = [];
  const add = (s) => { if (s.length >= 2 && vowel(s) && !out.includes(s)) out.push(s); };
  const cut = (n, tail = '') => add(w.slice(0, -n) + tail);
  const doubled = (n) => { const s = w.slice(0, -n); if (/([b-df-hj-np-tv-z])\1$/.test(s)) add(s.slice(0, -1)); };
  if (w.length <= 3) return out;
  if (w.endsWith('ies')) cut(3, 'y');
  if (w.endsWith('es')) cut(2);
  if (w.endsWith('s') && !w.endsWith('ss')) cut(1);
  if (w.endsWith('ied')) cut(3, 'y');
  if (w.endsWith('ed')) { doubled(2); cut(1); cut(2); }
  if (w.endsWith('ying')) cut(4, 'ie');
  if (w.endsWith('ing')) { doubled(3); cut(3, 'e'); cut(3); }
  if (w.endsWith('ier')) cut(3, 'y');
  if (w.endsWith('iest')) cut(4, 'y');
  if (w.endsWith('er')) { doubled(2); cut(2); cut(1); }
  if (w.endsWith('est')) { doubled(3); cut(3); cut(2); }
  if (w.endsWith('ily')) cut(3, 'y');
  if (w.endsWith('ly')) cut(2);
  return out;
}

// Kaydedilen ve alıştırmalarda sorulan kısa anlam
export const meaningText = (e) => (e?.short ? e.short.slice(0, 2).map((s) => s[1]).join('; ') : e?.tr.slice(0, 3).join(', ') || e?.en[0]?.[1] || '');

// get(word) -> [turkce[], ingilizce[], [tür, kısa anlam][]?] | undefined
export function findEntries(raw, get, forms) {
  const surface = normalize(raw);
  const w = stripContraction(surface);
  const found = [];
  const add = (x) => {
    if (found.length >= 3 || found.some((f) => f.word === x)) return false;
    const e = get(x);
    if (!e) return false;
    found.push({ word: x, tr: e[0], en: e[1], short: e[2] });
    return true;
  };
  add(w);
  const irregular = Object.prototype.hasOwnProperty.call(forms, w);
  if (irregular) add(forms[w]);
  const hasTr = found[0]?.word === w && found[0].tr.length > 0;
  const plural = (s) => w === s + 's' || w === s + 'es';
  for (const s of suffixStems(w)) {
    // Düzensiz biçimlerde yalnızca ikinci okuma (leaves -> leave)
    if (irregular && !plural(s)) continue;
    // Kelimenin kendisi sözlükteyse yalnızca -s kökü ya da -ed/-ing fiil kökü eklenir
    const verb = /(ed|ing)$/.test(w) && get(s)?.[1].some((x) => x[0] === 'fiil');
    if (hasTr && !plural(s) && !verb) continue;
    if (add(s)) break;
  }
  if (!found.length && w.includes('-')) w.split('-').forEach(add);
  // Türkçesi olanlar öne
  return found.sort((a, b) => !!(b.tr.length || b.short) - !!(a.tr.length || a.short));
}

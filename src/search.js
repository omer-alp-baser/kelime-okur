// Liste içi arama: büyük-küçük harf, aksan ve Türkçe i/ı farkı gözetilmez
export const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i');
export function matches(query, ...fields) {
  const q = fold(query).trim();
  return !q || fields.some((f) => fold(f).includes(q));
}

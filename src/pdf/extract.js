// PDF sayfa satırlarını paragraflara birleştirir. WebView içinde de çalışır.
function pdfParagraphs(pages) {
  var out = [], current = '';
  function flush() { var p = current.replace(/\s+/g, ' ').trim(); if (p) out.push(p); current = ''; }
  pages.forEach(function (lines) {
    var gaps = [];
    for (var i = 1; i < lines.length; i++) { var g = lines[i - 1].y - lines[i].y; if (g > 0) gaps.push(g); }
    gaps.sort(function (a, b) { return a - b; });
    var usual = gaps[Math.floor(gaps.length / 2)] || 0;
    var widest = Math.max.apply(null, lines.map(function (l) { return l.text.length; }).concat(0));
    lines.forEach(function (line, i) {
      var text = line.text.trim();
      // Tek başına sayfa numarası
      if (!text || (/^\d{1,4}$/.test(text) && (i === 0 || i === lines.length - 1))) return;
      var prev = lines[i - 1];
      if (current && prev && usual && prev.y - line.y > usual * 1.4) flush();
      if (/[A-Za-z]-$/.test(current) && /^[a-z]/.test(text)) current = current.slice(0, -1) + text;
      else current += (current ? ' ' : '') + text;
      if (/[.!?:]["”’']?$/.test(text) && text.length < widest * 0.75) flush();
    });
    if (/[.!?]["”’']?\s*$/.test(current)) flush();
  });
  flush();
  return out;
}

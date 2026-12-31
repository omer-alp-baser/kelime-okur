// Kaydırınca bölümleri belirginleştirir
const ogeler = document.querySelectorAll('.gel');
if ('IntersectionObserver' in window) {
  const g = new IntersectionObserver((k) => k.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('gorundu'); g.unobserve(e.target); } }), { threshold: 0.12 });
  ogeler.forEach((o) => g.observe(o));
} else ogeler.forEach((o) => o.classList.add('gorundu'));
// İndirme düğmesine güncel sürümü ve boyutu yazar
fetch('https://api.github.com/repos/omer-alp-baser/kelime-okur/releases/latest')
  .then((r) => (r.ok ? r.json() : null))
  .then((s) => {
    const apk = s?.assets?.find((a) => a.name === 'kelime-okur.apk');
    if (apk) document.getElementById('surum').textContent = `${s.tag_name} · ${Math.round(apk.size / 1e6)} MB`;
  })
  .catch(() => {});

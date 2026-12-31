// Yeni sürüm denetimi: GitHub'daki son yayına bakar; kişisel hiçbir şey gönderilmez
export const APK_URL = 'https://github.com/omer-alp-baser/kelime-okur/releases/latest/download/kelime-okur.apk';

const parts = (v) => String(v || '').replace(/^v/, '').split('.').map(Number);
export const isNewer = (tag, current) => {
  const a = parts(tag), b = parts(current);
  for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  return false;
};

export async function latestVersion() {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 10000);
  try {
    const r = await fetch('https://api.github.com/repos/omer-alp-baser/kelime-okur/releases/latest', { signal: stop.signal });
    return r.ok ? (await r.json()).tag_name : null;
  } catch {
    return null; // internet yoksa sessizce geç
  } finally {
    clearTimeout(timer);
  }
}

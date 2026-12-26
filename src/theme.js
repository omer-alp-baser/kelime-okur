export const light = { bg: '#F5F4EE', card: '#F9F8F3', text: '#1E2623', sub: '#6B716D', accent: '#17604A', onAccent: '#FFFFFF', line: '#D9D8CF', soft: '#DCE8E1', mark: '#FFE9A8', night: false };
export const sepia = { bg: '#F4ECD8', card: '#FBF4E2', text: '#4B3B28', sub: '#8A765B', accent: '#8B5A2B', onAccent: '#FFFFFF', line: '#DCCDAE', soft: '#EBDDBF', mark: '#EFD58F', night: false };
export const dark = { bg: '#14161A', card: '#1F2228', text: '#E6E3DC', sub: '#9C978C', accent: '#5DCAA5', onAccent: '#0B1F18', line: '#32363E', soft: '#24423A', mark: '#5A4A12', night: true };
export const THEMES = { light, sepia, dark };
export const HIGHLIGHTS = { sari: ['#FFE066', '#6B5900'], yesil: ['#B7EBA5', '#2F5A22'], mavi: ['#B3DDFF', '#1F4A6E'], pembe: ['#FFC2D9', '#6E2A45'] };
export const highlightColor = (t, color) => (HIGHLIGHTS[color] || HIGHLIGHTS.sari)[t.night ? 1 : 0];

export const FONTS = { serif: 'serif', sans: 'sans-serif', mono: 'monospace' };
export const defaultPrefs = { theme: 'light', font: 'sans', size: 19, line: 1.65, margin: 20, align: 'left', mode: 'page', dim: 0, filter: 0, goal: 10, level: 'B1', remind: { on: false, hour: 19 }, pos: {}, langs: {}, pages: {} };
// Eski sürümün ayarlarını da kabul eder
export const withDefaults = (p) => ({ ...defaultPrefs, ...p, theme: p?.theme || (p?.night ? 'dark' : 'light') });

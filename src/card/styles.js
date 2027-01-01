// Alıntı kartı biçimleri, renkleri ve dile göre manzaralar
export const STYLES = [['classic', 'Klasik'], ['glass', 'Cam'], ['postit', 'Post-it'], ['book', 'Defter'], ['scene', 'Manzara']];

export const SCENES = [['fuji', 'Sakura ve Fuji'], ['rose', 'Gül bahçesi'], ['alps', 'Alpler'], ['lavender', 'Lavanta'], ['sea', 'Akdeniz'], ['paris', 'Eyfel'], ['mills', 'Yel değirmenleri'], ['london', 'Eski Londra'], ['cappadocia', 'Kapadokya']];
export const sceneFor = (lang) => ({ ja: 'fuji', en: 'rose', de: 'alps', fr: 'lavender', es: 'sea', it: 'mills', pt: 'sea' }[lang] || 'rose');

// [ad, zemin, yazı]
export const COLORS = {
  classic: [['Krem', '#F4ECD8', '#4B3B28'], ['Beyaz', '#FFFFFF', '#222222'], ['Nane', '#DFF0E6', '#173F32'], ['Pembe', '#F9E1E4', '#5B2A35'], ['Lacivert', '#1F2A44', '#F2EFE6'], ['Zümrüt', '#17604A', '#F6F3E8']],
  postit: [['Sarı', '#FFE66D', '#3A3318'], ['Pembe', '#FFB3C7', '#4A1F2C'], ['Yeşil', '#C3EE9B', '#26401A'], ['Mavi', '#A9DCFF', '#14324A'], ['Turuncu', '#FFC078', '#4A2A0C']],
  book: [['Fildişi', '#FBF5E6', '#1E2A4A'], ['Eski kâğıt', '#EBD9B0', '#3B2412'], ['Beyaz', '#FDFDFB', '#111827'], ['Gece', '#2A2E37', '#EDE6D3']],
  glass: [['Siyah', '#000000', '#FFFFFF'], ['Lacivert', '#0B1B3A', '#FFFFFF'], ['Bordo', '#3B0D18', '#FFFFFF'], ['Orman', '#0E2A1F', '#FFFFFF']],
  scene: [['Gündüz', 'day', '#2A2A33'], ['Gün batımı', 'dusk', '#3A1F2B'], ['Gece', 'night', '#FFFFFF']],
};

// Seçili manzaraya her dokunuşta sıradaki zamana geçilir: gündüz → gün batımı → gece
export const timeName = (time) => COLORS.scene.find((x) => x[1] === time)[0];
export const nextTime = (time) => COLORS.scene[(COLORS.scene.findIndex((x) => x[1] === time) + 1) % COLORS.scene.length][1];

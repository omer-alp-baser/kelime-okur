import Widget from '../modules/widget';
import { widgetData } from './widgetData';

export const updateWidget = (saved, stats, goal) => {
  try { Widget.update(JSON.stringify(widgetData(saved, stats, goal))); } catch { /* widget yoksa önemli değil */ }
};

// Telefon destekliyorsa "ana ekrana ekle" penceresini açar
export const pinWidget = () => {
  try { return Widget.pin(); } catch { return false; }
};

import Widget from '../modules/widget';
import { widgetData } from './widgetData';

export const updateWidget = (saved, stats) => {
  try { Widget.update(JSON.stringify(widgetData(saved, stats))); } catch { /* widget yoksa önemli değil */ }
};

import { StyleSheet, View } from 'react-native';

export const FILTERS = [['Kapalı', 0], ['Az', 0.1], ['Orta', 0.18], ['Çok', 0.28]];

// Ekranın üstüne sıcak bir katman koyar; dokunmaları engellemez
export default function NightFilter({ level }) {
  const alpha = FILTERS[level]?.[1];
  if (!alpha) return null;
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(255,130,0,${alpha})`, pointerEvents: 'none' }]} />;
}

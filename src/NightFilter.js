import { StyleSheet, View } from 'react-native';

export const FILTERS = [['Kapalı', 0], ['Az', 0.1], ['Orta', 0.18], ['Çok', 0.28]];

const layer = (color) => <View style={[StyleSheet.absoluteFill, { backgroundColor: color, pointerEvents: 'none' }]} />;

// Sıcak renk ve karartma katmanları; dokunmaları engellemez
export default function NightFilter({ level, dim }) {
  const alpha = FILTERS[level]?.[1];
  return (
    <>
      {!!alpha && layer(`rgba(255,130,0,${alpha})`)}
      {!!dim && layer(`rgba(0,0,0,${dim})`)}
    </>
  );
}

import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { coverUri } from './storage';
import { SERIF } from './ui';

const COLORS = ['#17604A', '#7A4B2A', '#2F4A6B', '#6B3450', '#4F5D2F', '#8B5A2B', '#3D3A5C', '#1F5C66'];
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);

// Kitap kapağı; resim yoksa adı yazılı renkli kapak çizilir
export default function Cover({ book, width = 54 }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => { setBroken(false); }, [book.cover]);
  const size = { width, height: Math.round(width * 1.45), borderRadius: 6 };
  if (book.cover && !broken) return <Image source={{ uri: coverUri(book.cover) }} style={size} resizeMode="cover" onError={() => setBroken(true)} />;
  return (
    <View style={[size, { backgroundColor: COLORS[hash(book.title) % COLORS.length], padding: 4, justifyContent: 'center', borderLeftWidth: 4, borderLeftColor: 'rgba(0,0,0,0.25)' }]}>
      <Text numberOfLines={4} style={{ color: '#FFFFFF', fontFamily: SERIF, fontSize: Math.max(8, width / 6.5), textAlign: 'center', fontWeight: '700' }}>{book.title}</Text>
    </View>
  );
}

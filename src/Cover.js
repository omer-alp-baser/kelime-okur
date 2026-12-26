import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import Art from './card/Art';
import { sceneFor } from './card/styles';
import { isJapaneseChar } from './ja/segment';
import { coverUri } from './storage';
import { SERIF } from './ui';

// Kitap kapağı; resim yoksa alıntı kartlarındaki manzara (kitabın notlarında seçilen ya da diline göre) üstüne ad yazılır
export default function Cover({ book, width = 60 }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => { setBroken(false); }, [book.cover]);
  const size = { width, height: Math.round(width * 1.45), borderRadius: 6 };
  if (book.cover && !broken) return <Image source={{ uri: coverUri(book.cover) }} style={size} resizeMode="cover" onError={() => setBroken(true)} />;
  const lang = [...book.title].some(isJapaneseChar) ? 'ja' : book.lang;
  return (
    <View style={[size, { overflow: 'hidden' }]}>
      <Art style="cover" scene={book.scene || sceneFor(lang)} time={book.sceneTime || 'dusk'} height={360 * 1.45} />
      <View style={{ marginTop: size.height * 0.2, marginLeft: 6, marginRight: 3, padding: 3, borderRadius: 4, backgroundColor: 'rgba(20,16,30,0.68)' }}>
        <Text numberOfLines={3} style={{ color: '#FFFFFF', fontFamily: SERIF, fontSize: Math.max(8, width / 7), textAlign: 'center', fontWeight: '700' }}>{book.title}</Text>
      </View>
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: 'rgba(0,0,0,0.28)' }} />
    </View>
  );
}

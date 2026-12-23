import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import html from './pdf/html';

// Görünmez bir WebView içinde PDF'in metnini çıkarır (internet gerekmez)
export default function PdfExtractor({ job, onDone, onError }) {
  const web = useRef(null);
  useEffect(() => {
    const timer = setTimeout(() => onError(new Error('PDF çok uzun sürdü')), 180000);
    return () => clearTimeout(timer);
  }, [job]);

  const onMessage = (event) => {
    const m = JSON.parse(event.nativeEvent.data);
    if (m.ready) {
      const size = 500000;
      for (let i = 0; i < job.base64.length; i += size) web.current.injectJavaScript(`chunks.push('${job.base64.slice(i, i + size)}');true;`);
      web.current.injectJavaScript('run();true;');
    } else if (m.error) onError(new Error(m.error));
    else if (m.paragraphs) onDone(m);
  };

  return (
    <View style={{ width: 1, height: 1, opacity: 0, position: 'absolute' }}>
      <WebView ref={web} source={{ html }} originWhitelist={['about:blank']} onMessage={onMessage}
        onError={() => onError(new Error('PDF okuyucu başlatılamadı'))} />
    </View>
  );
}

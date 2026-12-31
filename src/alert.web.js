// react-native-web'de Alert hiçbir şey yapmaz; tarayıcının kendi pencereleri kullanılır
import { Alert } from 'react-native';

Alert.alert = (title, message, buttons) => {
  const text = [title, message].filter(Boolean).join('\n\n');
  if (!buttons || buttons.length < 2) {
    window.alert(text);
    buttons?.[0]?.onPress?.();
    return;
  }
  const cancel = buttons.find((b) => b.style === 'cancel');
  const action = [...buttons].reverse().find((b) => b !== cancel);
  const ok = window.confirm(`${text}\n\nTamam: ${action.text}`);
  (ok ? action : cancel)?.onPress?.();
};

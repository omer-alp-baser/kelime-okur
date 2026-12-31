// Alert.alert çağrıları sistemin gri kutusu yerine uygulamanın kendi penceresinde gösterilir (Dialog.js)
import { Alert } from 'react-native';

let show = null;
const native = Alert.alert;
Alert.alert = (title, message, buttons) => (show ? show({ title, message, buttons }) : native(title, message, buttons));

export const connect = (listener) => {
  show = listener;
  return () => { show = null; };
};

import { findNodeHandle } from 'react-native';
import { requireNativeModule } from 'expo';

const native = requireNativeModule('KelimeTextPos');
export const offsetAt = (node, x, y) => native.offsetAt(findNodeHandle(node), x, y);

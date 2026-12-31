import { registerRootComponent } from 'expo';
import App from './App';
import ErrorScreen from './src/ErrorScreen';
import './src/alert';

registerRootComponent(() => <ErrorScreen><App /></ErrorScreen>);

import { Platform } from 'react-native';

// 10.0.2.2 is the host machine as seen from the Android emulator.
export const API_URL = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';

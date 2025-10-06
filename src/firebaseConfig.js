// src/firebaseConfig.js
import { getApp, getApps, initializeApp } from '@react-native-firebase/app';
import messaging from '@react-native-firebase/messaging';

// ensure app initialized
if (!getApps().length) {
  initializeApp();
}

export { messaging };

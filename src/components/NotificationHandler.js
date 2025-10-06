// notifeeHandler.js
import notifee, { EventType } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';


// This runs even if the app is in background / killed
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.PRESS) {
    console.log('📌 Notification pressed in background:', detail.notification);
    const data = detail.notification?.data || {};
    await AsyncStorage.setItem('lastNotification', JSON.stringify(data));
  }
});

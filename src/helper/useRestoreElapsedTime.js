/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function useRestoreElapsedTime(checkedIn, setElapsedTime) {
  // Restore on mount or when checkedIn changes
  useEffect(() => {
    const restoreElapsedTime = async () => {
      if (checkedIn) {
        const storedCheckInTime = await AsyncStorage.getItem('checkInTime');
        if (storedCheckInTime) {
          const checkInDate = new Date(storedCheckInTime);
          const now = new Date();
          const diffInSeconds = Math.floor((now - checkInDate) / 1000);
          setElapsedTime(diffInSeconds);
        }
      }
    };
    restoreElapsedTime();
  }, [checkedIn]);

  // Restore on app resume (background → foreground)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'active' && checkedIn) {
        (async () => {
          const storedCheckInTime = await AsyncStorage.getItem('checkInTime');
          if (storedCheckInTime) {
            const checkInDate = new Date(storedCheckInTime);
            const now = new Date();
            const diffInSeconds = Math.floor((now - checkInDate) / 1000);
            setElapsedTime(diffInSeconds);
          }
        })();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [checkedIn]);
}

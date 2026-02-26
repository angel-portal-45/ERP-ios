/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  PermissionsAndroid,
  Platform,
  Alert,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  AppState,
  Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Toast from 'react-native-toast-message';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';
import { getTeacherProfile } from '../../store/profileSlice';
import { DateTime } from 'luxon';
import CheckInIcon from 'react-native-vector-icons/AntDesign';
import {
  Button as PaperButton,
  Dialog,
  Portal,
  PaperProvider,
  Text as PaperText,
} from 'react-native-paper';
import { BASE_URL } from '@env';
import { Buffer } from 'buffer';
import Axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentLocation } from '../../helper/location';
import useRestoreElapsedTime from '../../helper/useRestoreElapsedTime';
// import {
//   check,
//   request,
//   PERMISSIONS,
//   RESULTS,
//   openSettings,
// } from 'react-native-permissions';
import Geolocation from 'react-native-geolocation-service';
import { Camera } from 'react-native-vision-camera';
import { asCalendarConsumer } from 'react-native-calendars';
import { act } from 'react-test-renderer';

const HomeScreen = ({ navigation, route }) => {
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState(null);
  const [checkOutTime, setCheckOutTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [visible, setVisible] = useState(false);
  const [dialogType, setDialogType] = useState('checkin');
  const [loading, setLoading] = useState(false);
  const [activeLecture, setActiveLecture] = useState(null);
  const [allLectures, setAllLectures] = useState([]);
  const [hasCheckout, setHasCheckout] = useState(false);
  const [checkedInbackedTime, setCheckedInBackedTime] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [finalElapsedTime, setFinalElapsedTime] = useState(null);
  const [hasRefreshedOnEndTime, setHasRefreshedOnEndTime] = useState(false);
  const isFocused = useIsFocused();

  // const hasRefreshed = useRef(false);
  const resetTimerRef = useRef(null);
  const isFetchingRef = useRef(false);
  const lastFetchTimeRef = useRef(0);

  const timerRef = useRef(null);
  const { profile } = useSelector(state => state.teacher);
  const dispatch = useDispatch();

  const calculateElapsedTime = (checkInDate, endDate, isCheckedOut) => {
    const now = new Date();
    const endBoundary = isCheckedOut ? now : endDate < now ? endDate : now;
    return Math.floor((endBoundary - checkInDate) / 1000);
  };


  // Helper function to parse time string and create DateTime
  const parseTimeToDateTime = (timeString, referenceDate = null) => {
    const [timeWithoutAmPm, period] = timeString.split(/\s+(AM|PM)/i);
    const [hour, minute] = timeWithoutAmPm.split(':').map(Number);
    
    let convertedHour = hour;
    if (period && period.toUpperCase() === 'PM' && hour < 12) {
      convertedHour = hour + 12;
    } else if (period && period.toUpperCase() === 'AM' && hour === 12) {
      convertedHour = 0;
    }

    const baseDate = referenceDate ? DateTime.fromJSDate(referenceDate) : DateTime.now();
    
    return baseDate.setZone('Europe/Malta').set({
      hour: convertedHour,
      minute: minute,
      second: 0,
      millisecond: 0,
    });
  };

  // Helper function to check if there's a lecture within the next hour
  const hasLectureWithinNextHour = (currentLectureEndTime, allLectures) => {
    const currentLectureEnd = parseTimeToDateTime(currentLectureEndTime);
    const oneHourLater = currentLectureEnd.plus({ minutes: 5 });

    return allLectures.some(lecture => {
      const lectureStart = parseTimeToDateTime(lecture.start_time);
      return lectureStart > currentLectureEnd && lectureStart <= oneHourLater;
    });
  };

  // Timer reset function
  const scheduleTimerReset = (lectureEndTime, allLectures) => {
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }

    const lectureEnd = parseTimeToDateTime(lectureEndTime);
    const now = DateTime.now().setZone('Europe/Malta');
    
    // Check if there's a lecture within the next hour
    const hasNextLecture = hasLectureWithinNextHour(lectureEndTime, allLectures);
    
    if (hasNextLecture) {
      console.log('Next lecture found within 1 hour, skipping timer reset');
      return;
    }


    // Calculate when to reset (1 hour after lecture ends)
    const resetTime = lectureEnd.plus({ minutes: 60 });
    const msUntilReset = resetTime.diff(now).milliseconds;

    if (msUntilReset > 0) {
      console.log(`Scheduling timer reset in ${msUntilReset}ms (1 hour after lecture ends)`);
      
      resetTimerRef.current = setTimeout(async () => {
        console.log('Executing timer reset - clearing session data');
        await resetSessionData();
      }, msUntilReset);
    }
  };


  // Reset session data function
  const resetSessionData = async () => {
    try {
      console.log('Resetting session data...');
      
      // Clear all relevant AsyncStorage items
      await AsyncStorage.removeItem('checkInTime');
      await AsyncStorage.removeItem('activeLecture');
      await AsyncStorage.removeItem('lastElapsedTime');
      
      // Clear all lecture-specific checkout flags
      const keys = await AsyncStorage.getAllKeys();
      const lectureCheckoutKeys = keys.filter(key => 
        key.startsWith('checkedOutLecture_') || key.startsWith('elapsedTime_')
      );
      
      if (lectureCheckoutKeys.length > 0) {
        await AsyncStorage.multiRemove(lectureCheckoutKeys);
      }

      // Reset state variables
      setCheckedIn(false);
      setCheckInTime(null);
      setCheckOutTime(null);
      // setElapsedTime(0);
      setActiveLecture(null);
      setHasCheckout(true);
      // setFinalElapsedTime(null);
      setHasRefreshedOnEndTime(false);

      // Clear any running timers
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      console.log('Session data reset completed');
      
      // Refresh the screen to get the latest lecture data
      await fetchTeacherClasses();
      
    } catch (error) {
      console.log('Error resetting session data:', error);
    }
  };

  // get profile data
  useEffect(() => {
    if (!profile) {
      dispatch(getTeacherProfile());
    }
  }, [profile, dispatch]);

  const formatTime = seconds => {
    const safeSeconds = seconds || 0;
    const mins = Math.floor(safeSeconds / 60);
    const secs = safeSeconds % 60;
    return `${mins}m:${secs < 10 ? '0' : ''}${secs}s`;
  };

  // console.log('Current Time Spent:', formatTime(elapsedTime));

  useRestoreElapsedTime(checkedIn, setElapsedTime);

  const fetchTeacherClasses = async () => {

    const nowNew = Date.now();

    if(isFetchingRef.current){
      return;
    }
    if(nowNew - lastFetchTimeRef.current< 2000){
      return;
    }

    if (!profile || !profile.user) {
      return;
    }
    isFetchingRef.current = true;
    lastFetchTimeRef.current = nowNew;
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        console.log('No Token Found');
        return;
      }
      const teacherId = Buffer.from(`${profile.user}`).toString('base64');
      const response = await Axios.get(`${BASE_URL}/attendance/${teacherId}/`, {
        headers: {
          Authorization: `Token ${token}`,
        },
      });
      // console.log('Home Screen', response);
      setAllLectures(response.data.today_lectures);
      const now = DateTime.now().setZone('Europe/Malta');
      let selectedLecture = null;
      for (const lecture of response.data.today_lectures) {
          const start = parseTimeToDateTime(lecture.start_time);
          const end = parseTimeToDateTime(lecture.end_time);
          const earlyStart = start.minus({minutes: 5});

        const isAlreadyCheckedOut = await AsyncStorage.getItem(
          `checkedOutLecture_${lecture.id}`,
        );

        if (now >= earlyStart && now <= end && !response.data.is_checked_in) {
          if (isAlreadyCheckedOut === 'true') {
            continue;
          }
          selectedLecture = lecture;
          break;
        }
        if (
          now < earlyStart &&
          isAlreadyCheckedOut === 'true' &&
          !response.data.is_checked_in
        ) {
          selectedLecture = lecture;
          break;
        }
      }
      if (selectedLecture) {
        const storedHasCheckout = await AsyncStorage.getItem(
          `checkedOutLecture_${selectedLecture.id}`,
        );
        const savedElapsed = await AsyncStorage.getItem(
          `elapsedTime_${selectedLecture.id}`,
        );
        if (storedHasCheckout === 'true') {
          setHasCheckout(true);
          setFinalElapsedTime(Number(savedElapsed || '0'));
          setElapsedTime(Number(savedElapsed || '0'));

          // Schedule timer reset for completed lecture
          scheduleTimerReset(selectedLecture.end_time, response.data.today_lectures);
        } else {
          setHasCheckout(false);
        }
      }

      setCheckedIn(response.data.is_checked_in);
      setCheckedInBackedTime(response.data.checkin_time);

      if (!checkedIn) {
        setActiveLecture(selectedLecture || null);
        setHasCheckout(false);
      }
      if (response.data.is_checked_in) {
        setActiveLecture(response.data.active_lecture);
        await AsyncStorage.setItem(
          'activeLecture',
          JSON.stringify(response.data.active_lecture),
        );
      } else {
        setActiveLecture(selectedLecture || null);
        setHasCheckout(false);
      }
      if (response.data.checkin_time) {
        const checkInDate = new Date(response.data.checkin_time);
        setCheckInTime(checkInDate);
        const timenow = new Date();
        const diffInSeconds = Math.floor((timenow - checkInDate) / 1000);
        setElapsedTime(diffInSeconds);
      } else {
        const savedElapsed = await AsyncStorage.getItem('lastElapsedTime');
        if (savedElapsed) {
          setFinalElapsedTime(Number(savedElapsed));
        }
      }
    } catch (error) {
      console.log('Error fetching timetable:', error);
      if (error.response) {
        console.log('Error Status:', error.response.status);
        console.log('Error Headers:', error.response.headers);
        console.log('Error Data:', error.response.data);
      }
    } finally {
      setLoading(false);
      isFetchingRef.current  = false;
    }
  };

  useEffect(() => {
    const restoreLectureIfNeeded = async () => {
      if (checkedIn && !activeLecture) {
        const savedLecture = await AsyncStorage.getItem('activeLecture');
        if (savedLecture) {
          setActiveLecture(JSON.parse(savedLecture));
        }
      }
    };
    restoreLectureIfNeeded();
  }, [checkedIn, activeLecture]);

  // Fetch teacher Classes
  // useEffect(() => {
  //   fetchTeacherClasses();
  // }, [profile]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTeacherClasses();
    setRefreshing(false);
  };

 useFocusEffect(
  React.useCallback(() => {
    if (profile) {
      fetchTeacherClasses();
    }
  }, [profile])
);


  const showDialog = (type = 'checkin') => {
    setDialogType(type);
    setVisible(true);
  };

  const hideDialog = () => setVisible(false);

  // Stop the current ongoing time
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      if(resetTimerRef.current){
        clearTimeout(resetTimerRef.current)
      }
    };
  }, []);

 const requestPermissions = async () => {
  try {
    //
    let cameraPermission = await Camera.getCameraPermissionStatus();
    if (cameraPermission !== 'authorized') {
      cameraPermission = await Camera.requestCameraPermission();
    }

    // Location
    const locationStatus = await Geolocation.requestAuthorization('whenInUse');

    const isCameraGranted = cameraPermission === 'authorized' || cameraPermission === 'granted';
    const isLocationGranted = locationStatus === 'authorized' || locationStatus === 'granted';

    return isCameraGranted && isLocationGranted;
  } catch (error) {
    console.warn('Permission request error:', error);
    return false;
  }
};


  useFocusEffect(
    React.useCallback(() => {
      if (navigation && navigation.getState) {
        const routeState = navigation.getState();
        const routes = routeState.routes;
        const currentRoute = routes[routes.length - 1];
        console.log('currentRoute', currentRoute);

        if (currentRoute.params?.checkIn) {
          performAutoCheckIn();
          // Remove the flag so it doesn’t trigger every time
          navigation.setParams({ checkIn: false });
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [navigation]),
  );

  // ********* For  checkin ************
  const performAutoCheckIn = async () => {
    getCurrentLocation(
      async (latitude, longitude) => {
        const currentTime = new Date();
        console.log('location', latitude, longitude);
        await AsyncStorage.setItem('checkInTime', currentTime.toISOString());
        setCheckInTime(currentTime);
        setCheckedIn(true);
        setCheckOutTime(null);
        setElapsedTime(0);
        setTimeout(() => showDialog('checkin'), 200);

        // Save current active lecture to persist it even after lecture time ends
        if (activeLecture) {
          await AsyncStorage.setItem(
            'activeLecture',
            JSON.stringify(activeLecture),
          );
        }
      },
      error => {
        Toast.show({
          type: 'error',
          position: 'top',
          text1: 'Location Error',
          text2: error.message,
        });
      },
    );
  };

  // ****** for given camra permission & redirected camera ******
  const handleCheckIn = async () => {
    const hasPermission = await requestPermissions();
     if (!hasPermission) {
    Alert.alert(
      'Permissions Required',
      'Camera and Location permissions are required.',
      [
        {
          text: 'Open Settings',
          onPress: () => {
            Linking.openURL('app-settings:');
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
    return;
  }

    navigation.navigate('CustomCamera', {
      action: 'checkin',
      lecture_id: activeLecture?.id,
      class_id: activeLecture?.class_id,
      module_id: activeLecture?.module_id,
    });
  };

  // ******* for checkout ***********
  useEffect(() => {
    if (route.params?.checkOut) {
      const handleCheckOutAsync = async () => {
        const currentTime = new Date();
        setCheckOutTime(currentTime.toLocaleTimeString());

        let finalTimeSpent = 0;

        // Try getting checkInTime from memory or AsyncStorage
        let checkInDate = checkInTime;

        if (!checkInDate) {
          const stored = await AsyncStorage.getItem('checkInTime');
          if (stored) {
            checkInDate = new Date(stored);
          }
        }

        if (checkInDate) {
          finalTimeSpent = Math.floor(
            (currentTime - new Date(checkInDate)) / 1000,
          );
        }

        setFinalElapsedTime(finalTimeSpent);
        await AsyncStorage.setItem(
          'lastElapsedTime',
          finalTimeSpent.toString(),
        );

        // Clear state
        setCheckedIn(false);
        setActiveLecture(null);
        setHasCheckout(true);
        if (activeLecture?.id) {
          await AsyncStorage.setItem(
            `checkedOutLecture_${activeLecture.id}`,
            'true',
          );
          await AsyncStorage.setItem(
            `elapsedTime_${activeLecture.id}`,
          finalElapsedTime.toString())

          // Schedule timer reset after checkout
          scheduleTimerReset(activeLecture.end_time, allLectures);
        }

        showDialog('checkout');
        await AsyncStorage.removeItem('activeLecture');
        await AsyncStorage.removeItem('checkInTime'); // Clean up
        navigation.setParams({ checkOut: false });
      };

      handleCheckOutAsync(); // Call the async function
    }
  }, [route.params?.checkOut]);

  // when Time End then Auto refreshed
  useEffect(() => {
    let hasRefreshed = false;
    const interval = setInterval(async () => {
      const lecture_id = activeLecture?.id;
      if (!lecture_id || hasRefreshed) return;

      try {
        const token = await AsyncStorage.getItem('token');
        if (!token) return;

        const response = await Axios.get(
          `${BASE_URL}/check-checkout-status/${lecture_id}/`,
          {
            headers: {
              Authorization: `Token ${token}`,
            },
          },
        );

        const { is_checked_out } = response.data;
        console.log('Polled checkout status:', is_checked_out);

        if (is_checked_out === true && !hasRefreshed) {
          hasRefreshed = true; 
          
          // Schedule timer reset for auto checkout
          if(activeLecture){
            scheduleTimerReset(activeLecture.end_time, allLectures);
          }

          navigation.replace('HomeScreen');
        }
      } catch (error) {
        console.log('Error polling checkout status:', error);
      }
    }, 5000); // every 5 seconds

    return () => clearInterval(interval);
  }, [activeLecture]);

 const handleCheckOut = async () => {
    if (!activeLecture) return;
    await AsyncStorage.setItem(`checkedOutLecture_${activeLecture.id}`, 'true');
    await AsyncStorage.setItem(
      `elapsedTime_${activeLecture.id}`,
      String(elapsedTime),
    );
    await AsyncStorage.setItem('lastElapsedTime', String(elapsedTime));
    setHasCheckout(true);
    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      Alert.alert(
        'Permissions Required',
        'Camera and Location permissions are required.',
        [{text: 'OK'}],
      );
      return;
    }

    // Navigate to camera screen and wait for result before marking checked out
    navigation.navigate('CustomCamera', {
      action: 'checkout',
      lecture_id: activeLecture?.id,
      class_id: activeLecture?.class_id,
      module_id: activeLecture?.module_id,
      onSuccess: async () => {
        const currentTime = new Date();
        setCheckOutTime(currentTime.toLocaleTimeString());

        let finalTimeSpent = 0;
        let checkInDate = checkInTime;

        // Restore from AsyncStorage if not available in memory
        if (!checkInDate) {
          const stored = await AsyncStorage.getItem('checkInTime');
          if (stored) {
            checkInDate = new Date(stored);
          }
        }

        if (checkInDate) {
          finalTimeSpent = Math.floor((currentTime - checkInDate) / 1000);
          setFinalElapsedTime(finalTimeSpent);
          await AsyncStorage.setItem(
            'lastElapsedTime',
            finalTimeSpent.toString(),
          );
        }

        // Update state and storage
        setCheckedIn(false);
        setHasCheckout(true);
        setActiveLecture(null);

        if (activeLecture?.id) {
          await AsyncStorage.setItem(
            `checkedOutLecture_${activeLecture.id}`,
            'true',
          );
          await AsyncStorage.setItem(
            `elapsedTime_${activeLecture.id}`,
            String(finalTimeSpent),
          );
          
          // Schedule timer reset after manual checkout
          scheduleTimerReset(activeLecture.end_time, allLectures);
        }

        await AsyncStorage.removeItem('checkInTime');
        await AsyncStorage.removeItem('activeLecture');

        showDialog('checkout');
      },
    });
  };

  //***********  for running timing ************
  useEffect(() => {
    if (checkedIn) {
      timerRef.current = setInterval(() => {
        setElapsedTime(prevTime => prevTime + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [checkedIn]);

  // get Time when user forget to checkout
useEffect(() => {
    const loadLastElapsedTime = async () => {
      try {
        const savedLecture = await AsyncStorage.getItem('activeLecture');
        const savedCheckIn = await AsyncStorage.getItem('checkInTime');
        const hasCheckedOut = await AsyncStorage.getItem(
          `checkedOutLecture_${JSON.parse(savedLecture || '{}')?.id || ''}`
        );

        if (savedLecture && savedCheckIn) {
          const lecture = JSON.parse(savedLecture);
          const checkInDate = new Date(savedCheckIn);

          // Parse lecture end time using the new helper function
          const endDateTime = parseTimeToDateTime(lecture.end_time);
          const endDate = endDateTime.toJSDate();

          // Calculate elapsed time
          const elapsed = calculateElapsedTime(
            checkInDate,
            endDate,
            hasCheckedOut === 'true'
          );

          // Update UI and persist
          setFinalElapsedTime(elapsed);
          await AsyncStorage.setItem('lastElapsedTime', elapsed.toString());
          
          // If checkout is completed, schedule timer reset
          if (hasCheckedOut === 'true') {
            scheduleTimerReset(lecture.end_time, allLectures);
          }
        } else {
          // fallback if no active lecture
          const savedElapsed = await AsyncStorage.getItem('lastElapsedTime');
          if (savedElapsed !== null) {
            setFinalElapsedTime(Number(savedElapsed));
          }
        }
      } catch (error) {
        console.log('Error restoring elapsed time:', error);
      }
    };

    loadLastElapsedTime();
  }, []);

  // Auto refresh when no check-in no checkout
//   useEffect(() => {
//     let interval;
//     let resetTimeout;

//     const autoRefreshAtEnd = async () => {
//       if (!activeLecture || !activeLecture.end_time) {
//         return;
//       }
//       try {
//         const [endHourRaw, endMinute] = activeLecture.end_time
//           .replace(/ AM| PM/, '')
//           .split(':')
//           .map(Number);
//         const isEndPM = activeLecture.end_time.includes('PM');
//         const convertedEndHour =
//           isEndPM && endHourRaw < 12 ? endHourRaw + 12 : endHourRaw;

//         const endDate = DateTime.now()
//           .setZone('Europe/Malta')
//           .set({
//             hour: convertedEndHour,
//             minute: endMinute,
//             second: 0,
//             millisecond: 0,
//           })
//           .toJSDate();

//         interval = setInterval(() => {
//           const now = new Date();
//           if (now >= endDate) {
//             clearInterval(interval);
//             refreshScreen();
//             // scheduleReset(endDate);
//           }
//         }, 1000);

// // reset After an hours
//       // const oneHourLater = new Date(endDate.getTime() + 12 * 60 * 1000);
//       // const delay = oneHourLater.getTime() - Date.now();
//       // console.log('delay',delay);
//       // resetTimeout = setTimeout(async () => {
//       //   console.log('1 hour after lecture end → resetting elapsed time.');
//       //   setElapsedTime(0);
//       //   setFinalElapsedTime(0);
//       //   await AsyncStorage.removeItem('lastElapsedTime');
//       // }, delay);

//       } catch (error) {
//         console.log('Error scheduling auto refresh:', error);
//       }
//     };

//     autoRefreshAtEnd();

//     return () => {
//       if (interval) {
//         clearInterval(interval);
//         if (resetTimeout) clearTimeout(resetTimeout);
//       }
//     };
//   }, [activeLecture]);

  // Refresh Screen

  const refreshScreen = () => {
    // setHasRefreshed(true); // Assuming you have a state like: const [refreshed, setRefreshed] = useState(false);
   fetchTeacherClasses();
  };

  // useFocusEffect(
  //   useCallback(() => {
  //     fetchTeacherClasses();
  //   }, []),
  // );

useEffect(() => {
    if (!activeLecture || hasRefreshedOnEndTime || checkedIn) {
      return;
    }

    const intervalId = setInterval(() => {
      const now = new Date();
      const endDateTime = parseTimeToDateTime(activeLecture.end_time);
      const lectureEnd = endDateTime.toJSDate();

      const nowTrimmed = new Date();
      nowTrimmed.setSeconds(0);
      nowTrimmed.setMilliseconds(0);

      const lectureEndTrimmed = new Date(lectureEnd);
      lectureEndTrimmed.setSeconds(0);
      lectureEndTrimmed.setMilliseconds(0);

      const hasTimeMatched =
        nowTrimmed.getHours() === lectureEndTrimmed.getHours() &&
        nowTrimmed.getMinutes() === lectureEndTrimmed.getMinutes();

      if (hasTimeMatched && isFocused) {
        console.log('⏳ Lecture end time matched. Refreshing once...');
        setHasRefreshedOnEndTime(true);
        clearInterval(intervalId);
        
        // Schedule timer reset
        scheduleTimerReset(activeLecture.end_time, allLectures);
        
        refreshScreen();
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [activeLecture, hasRefreshedOnEndTime, checkedIn]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2b61ff" />
      </View>
    );
  }
  return (
    <PaperProvider>
      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        <View style={styles.clockCard}>
          <View style={styles.clockIconWrapper}>
            <Icon name="timer-outline" size={30} color="#fff" />
          </View>
          {activeLecture && (
            <View>
              <Text style={styles.classtextStyle}>
                {activeLecture.module_name}
              </Text>
              <Text style={styles.shiftText}>
                Shift: {activeLecture.start_time}-{activeLecture.end_time}
              </Text>
            </View>
          )}

          {checkedIn && activeLecture && (
            <View style={styles.timerWrapper}>
              <View style={styles.timerBox}>
                <View style={styles.timeUnit}>
                  <Text style={styles.timeText}>
                    {String(Math.floor(elapsedTime / 3600)).padStart(2, '0')}
                  </Text>
                  <Text style={styles.unitLabel}>Hrs</Text>
                </View>
                <Text style={styles.colon}>:</Text>
                <View style={styles.timeUnit}>
                  <Text style={styles.timeText}>
                    {String(Math.floor((elapsedTime % 3600) / 60)).padStart(
                      2,
                      '0',
                    )}
                  </Text>
                  <Text style={styles.unitLabel}>Min</Text>
                </View>
                <Text style={styles.colon}>:</Text>
                <View style={styles.timeUnit}>
                  <Text style={styles.timeText}>
                    {String(elapsedTime % 60).padStart(2, '0')}
                  </Text>
                  <Text style={styles.unitLabel}>Sec</Text>
                </View>
              </View>
            </View>
          )}

          {checkedIn && activeLecture ? (
            <View style={styles.checkInSection}>
              <TouchableOpacity
                style={[styles.button, styles.checkOutButton]}
                onPress={handleCheckOut}>
                <Text style={styles.buttonText}>Check-Out</Text>
              </TouchableOpacity>
            </View>
          ) : !checkedIn && activeLecture ? (
            <TouchableOpacity
              style={[styles.button, styles.checkInButton]}
              onPress={handleCheckIn}>
              <Text style={styles.buttonText}>Check-In</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.timerWrapper}>
              <View style={styles.timerBox}>
                <View style={styles.timeUnit}>
                  <Text style={styles.timeText}>
                    {String(
                      Math.floor(
                        (finalElapsedTime !== null && finalElapsedTime > 0
                          ? finalElapsedTime
                          : elapsedTime) / 3600,
                      ),
                    ).padStart(2, '0')}
                  </Text>
                  <Text style={styles.unitLabel}>Hrs</Text>
                </View>
                <Text style={styles.colon}>:</Text>
                <View style={styles.timeUnit}>
                  <Text style={styles.timeText}>
                    {String(
                      Math.floor(
                        ((finalElapsedTime !== null && finalElapsedTime > 0
                          ? finalElapsedTime
                          : elapsedTime) %
                          3600) /
                          60,
                      ),
                    ).padStart(2, '0')}
                  </Text>
                  <Text style={styles.unitLabel}>Min</Text>
                </View>
                <Text style={styles.colon}>:</Text>
                <View style={styles.timeUnit}>
                  <Text style={styles.timeText}>
                    {String(
                      (finalElapsedTime !== null && finalElapsedTime > 0
                        ? finalElapsedTime
                        : elapsedTime) % 60,
                    ).padStart(2, '0')}
                  </Text>
                  <Text style={styles.unitLabel}>Sec</Text>
                </View>
              </View>
            </View>
          )}
        </View>
        <View>
          {allLectures && allLectures.length > 0 && (
            <View style={styles.lecturesList}>
              <Text style={styles.lectureHeading}>Today's Lectures </Text>
              {allLectures &&
              allLectures.sort((a,b)=> b.id - a.id).map((lecture, index) => (
                  <View key={lecture.id} style={styles.lectureCard}>
                    <Text style={styles.lectureDetailsModule}>
                      Module Name: {lecture.module_name}
                    </Text>
                    <Text style={styles.lectureDetails}>
                      Class: {lecture.class_name} ({lecture.section_name})
                    </Text>
                    <Text style={styles.lectureDetails}>
                      Time: {lecture.start_time} - {lecture.end_time}
                    </Text>
                    {/* Optional: Highlight active lecture */}
                    {activeLecture?.id === lecture.id && (
                      <Text style={styles.activeLabel}>Ongoing</Text>
                    )}
                  </View>
                ))}
            </View>
          )}
        </View>
         <Portal>
        <Dialog
          visible={visible}
          onDismiss={hideDialog}
          style={styles.dialog}
        >
          <Dialog.Title style={styles.title}>
            <CheckInIcon
              name={dialogType === 'checkin' ? 'check' : 'logout'}
              size={24}
              color={dialogType === 'checkin' ? '#4CAF50' : '#FF7043'}
            />{' '}
            {dialogType === 'checkin'
              ? 'Check-In Successful'
              : 'Check-Out Successful'}
          </Dialog.Title>

          <Dialog.Content>
            <PaperText style={styles.content}>
              {dialogType === 'checkin'
                ? 'You have successfully checked in!'
                : 'You have successfully checked out!'}
            </PaperText>
          </Dialog.Content>

          <Dialog.Actions style={styles.actions}>
            <PaperButton
              mode="contained-tonal"
              onPress={hideDialog}
              style={styles.doneButton}
            >
              Done
            </PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>

        <Toast />
      </ScrollView>
    </PaperProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fb',
    padding: 20,
  },
  clockCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 25,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowOffset: {width: 0, height: 4},
    shadowRadius: 6,
    elevation: 6,
  },
  clockIconWrapper: {
    backgroundColor: '#bc0f2c',
    padding: 15,
    borderRadius: 50,
    marginBottom: 15,
  },
  classtextStyle: {
    color: '#000000',
    fontWeight: 'bold',
    fontSize: 18,
    marginBottom: 5,
    textAlign: 'center',
  },
  courseText: {
    fontSize: 15,
    color: '#000000',
    textAlign: 'center',
    marginBottom: 5,
  },
  shiftText: {
    fontSize: 14,
    color: '#000000',
    marginBottom: 15,
    textAlign: 'center',
  },
  checkInSection: {
    alignItems: 'center',
  },
  checkStatus: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 10,
    marginTop: 10,
    textAlign: 'center',
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: {width: 0, height: 3},
    shadowRadius: 5,
    elevation: 3,
  },
  checkInButton: {
    backgroundColor: '#bc0f2c',
    marginTop: 10,
    marginBottom: 10,
  },
  checkOutButton: {
    backgroundColor: '#dc3545',
    marginTop: 10,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  timerWrapper: {
    alignItems: 'center',
    marginBottom: 15,
  },
  timerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#356bb3',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  timeUnit: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  timeText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  unitLabel: {
    fontSize: 12,
    color: '#d0d8e5',
    marginTop: 2,
  },
  colon: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    paddingHorizontal: 4,
  },

  checkoutCard: {
    marginTop: 15,
    backgroundColor: '#e6f4ea',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    flexDirection: 'column',
    borderColor: '#28a745',
    borderWidth: 1,
  },

  checkoutText: {
    fontSize: 14,
    color: '#28a745',
    fontWeight: 'bold',
    marginTop: 0,
  },

  checkoutTime: {
    fontSize: 14,
    color: '#555',
    marginTop: 2,
  },
  noclasssStyle: {
    color: '#000',
    fontSize: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    height: Dimensions.get('window').height,
    backgroundColor: '#fff',
  },

  // Avalable List UI

  lecturesList: {
    marginTop: 10,
    paddingHorizontal: 0,
    marginBottom: 30,
  },
  lectureHeading: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  lectureCard: {
    backgroundColor: '#f0f4ff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    elevation: 2,
  },
  lectureTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  lectureDetails: {
    fontSize: 14,
    color: '#444',
  },
  activeLabel: {
    marginTop: 6,
    color: '#be012f',
    fontWeight: 'bold',
  },

  lectureDetailsModule:{
    fontSize: 14,
    color: '#444',
    fontWeight: 'bold',
  },

   dialog: {
    borderRadius: 20,
    backgroundColor: '#fff',
    elevation: 5,
    paddingBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    flexDirection: 'row',
    alignItems: 'center',
    color: '#333',
  },
  content: {
    fontSize: 16,
    textAlign: 'center',
    color: '#555',
  },
  actions: {
    justifyContent: 'center',
    paddingBottom: 8,
  },
  doneButton: {
    borderRadius: 10,
    paddingHorizontal: 20,
    backgroundColor:'#bc0f2c',
  },
});

export default HomeScreen;

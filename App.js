import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import { Alert, Platform,TouchableOpacity } from 'react-native';
import notifee, { AndroidImportance, EventType } from '@notifee/react-native';
import { messaging } from './src/firebaseConfig';
import { navigationRef } from './src/helper/NavigationService';
import Icon from 'react-native-vector-icons/Ionicons';
import AuthStack from './src/navigation/AuthStack';
import BottomTab from './src/navigation/BottomTab';
import StudentTab from './src/navigation/StudentTab';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NotificationsScreen from './src/screens/Notifications/NotificationsScreen';

const RootStack = createNativeStackNavigator();

const App = () => {
  const { isLoggedIn, user_type } = useSelector(state => state.auth);
  const getRoleofPerson = user_type;

  // useEffect(() => {
  //   const clearStorage = async () => {
  //     try {
  //       await AsyncStorage.clear();
  //       console.log('AsyncStorage cleared temporarily');
  //     } catch (error) {
  //       console.log('Error clearing storage:', error);
  //     }
  //   };
  //   clearStorage();

  // }, []);


  /** ===========================
   *  Notifications Setup
   * =========================== */
  useEffect(() => {
    const initFCM = async () => {
      try {
        // 1️⃣ Register device for remote messages (required for iOS)
        await messaging().registerDeviceForRemoteMessages();

        // 2️⃣ Request permission for notifications
        const authStatus = await messaging().requestPermission();
        // console.log('Notification permission status:..', authStatus);
        const enabled =
          authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
          authStatus === messaging.AuthorizationStatus.PROVISIONAL;

        if (!enabled) {
          console.log('Notification permission denied');
          return;
        }

        // 3️⃣ Get FCM token

        const fcmToken = await messaging().getToken();
        // console.log('Device FCM Token:.', fcmToken);

        // 4️⃣ Create Notifee channel (Android)
        if (Platform.OS === 'android') {
          await notifee.createChannel({
            id: 'default',
            name: 'Default Channel',
            importance: AndroidImportance.HIGH,
          });
        }
      } catch (error) {
        console.error('FCM setup error:', error);
      }
    };

    initFCM();
  }, []);

  /** Foreground Notification Listener */
  useEffect(() => {
    const unsubscribe = messaging().onMessage(async remoteMessage => {
      // console.log('Foreground notification:', remoteMessage);
      await notifee.displayNotification({
        title: remoteMessage.notification?.title,
        body: remoteMessage.notification?.body,
        android: {
          channelId: 'default',
          pressAction: { id: 'default' },
        },
        data: remoteMessage.data,
      });
    });

    return unsubscribe;
  }, []);

  /** Background / App Open Notification Listener */
useEffect(() => {
    const handleBackgroundNotification = messaging().onNotificationOpenedApp(
      remoteMessage => {
        const screen = remoteMessage?.data?.screen;
        const adminRemark = remoteMessage?.data?.admin_remark;
        const className = remoteMessage?.data?.class_name;
        const course = remoteMessage?.data?.course;
        const date = remoteMessage?.data?.date;
        const lectureTime = remoteMessage?.data?.time;

        if (screen) {
          navigationRef.navigate('NotificationsScreen', {
            title: remoteMessage.notification?.title,
            body: remoteMessage.notification?.body,
            // Leave
            adminRemark,
            // TimeTable
            className,
            course,
            date,
            lectureTime,
          });
        }
      },
    );

    // Check if the app was launched from a terminated state by a notification
    const checkNotification = async () => {
      const initialNotification = await messaging().getInitialNotification();
      // console.log('initialNotification',initialNotification);
      if (initialNotification) {
        const screen = initialNotification?.data?.screen;
        const adminRemark = initialNotification?.data.admin_remark;
        const className = initialNotification?.data.class_name;
        const course = initialNotification?.data?.course;
        const date = initialNotification?.data?.date;
        const lectureTime = initialNotification?.data?.time;
        if (screen) {
          navigationRef.navigate('NotificationsScreen', {
            title: initialNotification.notification?.title,
            body: initialNotification.notification?.body,
            // Leave
            adminRemark,
            // Time Table
            className,
            course,
            date,
            lectureTime,
          });
        }
      }
    };

    // Check initial notification when the app is launched
    checkNotification();

    // Clean up the background notification listener
    return () => handleBackgroundNotification();
  }, []);

  /** Notifee Foreground Event (click) */
 useEffect(() => {
    return notifee.onForegroundEvent(({type, detail}) => {
      if (type === EventType.PRESS) {
        const notification = detail.notification;
        // console.log("NotificationScreen",notification);
        navigationRef.navigate('NotificationsScreen', {
          title: notification?.title || notification?.data?.title,
          body: notification?.body || notification?.data?.body,
          // Leave
          adminRemark: notification?.data?.admin_remark,
          // Time table
          className: notification?.data?.class_name,
          course: notification?.data?.course,
          date: notification?.data?.date,
          lectureTime: notification?.data?.time,
        });
      }
    });
  }, []);


  return (
    <NavigationContainer ref={navigationRef}>
      <RootStack.Navigator>
        {isLoggedIn ? (
          getRoleofPerson === 'teacher' ? (
            <>
              <RootStack.Screen
                name="BottomTab"
                component={BottomTab}
                options={{ headerShown: false}}
              />
              <RootStack.Screen
                name="NotificationsScreen"
                component={NotificationsScreen}
                options={({ navigation }) => ({
                  title: 'Notifications', 
                  headerBackTitleVisible: false,
                  headerLeft: () => (
                    <TouchableOpacity
                      style={{ marginLeft: 10 }}
                      onPress={() => navigation.navigate('BottomTab', { screen: 'TeacherDashboard' })}
                    >
                      <Icon name="arrow-back-outline" size={26} color="#000" />
                    </TouchableOpacity>
                  ),
                })}
              />
            </>
          ) : (
            <RootStack.Screen
              name="StudentTab"
              component={StudentTab}
              options={{ headerShown: false }}
            />
          )
        ) : (
          <RootStack.Screen
            name="AuthStack"
            component={AuthStack}
            options={{ headerShown: false }}
          />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
};

export default App;

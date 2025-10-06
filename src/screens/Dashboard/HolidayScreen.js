/* eslint-disable react-hooks/exhaustive-deps */
import Axios from 'axios';
import React, {useEffect, useState} from 'react';
import {View, Text, FlatList, StyleSheet, RefreshControl} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, { TriggerType,EventType } from '@notifee/react-native';
import {BASE_URL} from '@env';

const HolidayScreen = ({navigation}) => {
  const [holidays, setHolidays] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

   const scheduleNotificationForHoliday = async (holiday) => {
    if (!holiday || !holiday.date){
      return;
    };

    const { id, title, date, description } = holiday;

    // Holiday date at 9 AM
    const holidayDate = new Date(`${date}T09:00:00`);
    // 1 day before
    const notifyTime = new Date(holidayDate.getTime() - 24 * 60 * 60 * 1000);

    const now = new Date();

    // Cancel old notification for this holiday
    await notifee.cancelNotification(`holiday_${id}`);

    // Schedule only if in future
    if (notifyTime > now) {
      console.log(`📅 Scheduling holiday reminder for "${title}" at:`, notifyTime);

      await notifee.createTriggerNotification(
        {
          id: `holiday_${id}`,
          title: `Holiday Tomorrow: ${title}`,
          body: description || 'Enjoy your day off!',
          android: {
            channelId: 'default',
            pressAction: { id: 'default' },
          },
          data: {
            screen: 'HolidayScreen',
            holiday_id: id.toString(),
            holiday_title: title,
            holiday_date: date,
            holiday_description: description,
          },
        },
        {
          type: TriggerType.TIMESTAMP,
          timestamp: notifyTime.getTime(),
        }
      );
    } else {
      console.log(`Skipped holiday "${title}" — notification time already passed.`);
    }
  };

  useEffect(() => {
  const unsubscribe = notifee.onForegroundEvent(({ type, detail }) => {
    if (type === EventType.PRESS) {
      const data = detail.notification?.data || {};
     navigation.navigate('NotificationsScreen', {
        title: detail.notification.title,
        date: data.holiday_date,
        description: data.holiday_description,
    });
    }
  });

  return unsubscribe;
}, []);

  const fetchHolidays = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        console.log('No Authentication');
        return;
      }
      const response = await Axios.get(`${BASE_URL}/holiday-list/`, {
        headers: {
          Authorization: `Token ${token}`,
        },
      });
      // console.log('Holiday response: ', response.data);
      setHolidays(response.data.data); // Updated to access the 'data' field
    } catch (error) {
      console.error('Error fetching holidays:', error);
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  const renderItem = ({item}) => {
    const title = item.title || 'No Title';
    const date = item.date || '';
    const initials = title
      .split(' ')
      .map(word => word[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();

    const formattedDate = date
      ? new Date(date).toLocaleDateString('en-US', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '';

    return (
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.textContainer}>
          <Text style={styles.holidayName}>{title}</Text>
          {formattedDate ? (
            <Text style={styles.holidayDate}>{formattedDate}</Text>
          ) : null}
        </View>
      </View>
    );
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchHolidays();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={holidays}
        keyExtractor={item => item.id.toString()} // Key extracted using 'id'
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#4a90e2']}
            progressBackgroundColor="#f3f6fa"
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fb',
    paddingTop: 20,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: {width: 0, height: 2},
    shadowRadius: 8,
    elevation: 3,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#bc0f2c',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  textContainer: {
    flex: 1,
  },
  holidayName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  holidayDate: {
    fontSize: 14,
    color: '#555',
  },
});

export default HolidayScreen;

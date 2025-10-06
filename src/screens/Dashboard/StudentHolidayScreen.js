import Axios from 'axios';
import React, {useEffect, useState} from 'react';
import {View, Text, FlatList, StyleSheet, RefreshControl} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {BASE_URL} from '@env';

const StudentHolidayScreen = () => {
  const [holidays, setHolidays] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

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
      // console.log('Holiday response:', response.data);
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
      .substring(0, 1)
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

export default StudentHolidayScreen;

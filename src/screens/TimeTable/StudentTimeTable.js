import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import Axios from 'axios';
import { BASE_URL } from '@env';
import { useSelector, useDispatch } from 'react-redux';
import { getStudentProfile } from '../../store/studentProfileSlice';
import { Buffer } from 'buffer';

// Date format like "26-07-2025"
const FormateDate = dateStr => {
  const date = new Date(dateStr);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
};

// Human-readable format like "Saturday, 26 July 2025"
const formatDisplayDate = dateStr => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const StudentTimeTable = () => {
  const [selectedDate, setSelectedDate] = useState('');
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [weekOff, setWeekOff] = useState(false);
  const [holiday, setHoliday] = useState(null);
  const { profile } = useSelector(state => state.student);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!profile) {
      dispatch(getStudentProfile());
    }
  }, [profile, dispatch]);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setSelectedDate(today);
  }, []);

  const fetchClassesForDate = async date => {
    if (!profile || !profile.user) return;

    setLoading(true);
    try {
      const studentId = Buffer.from(`${profile.user}`).toString('base64');
      const selected = new Date(date);
      const month = selected.getMonth() + 1;
      const year = selected.getFullYear();

      const response = await Axios.get(
        `${BASE_URL}/get-student-timetable/${studentId}/?month=${month}&year=${year}`,
      );

      console.log('response stundet...', response);
      const timetable = response.data.timetable || {};
      const formattedDate = FormateDate(date); // "26-07-2025"
      const dayInfo = timetable[formattedDate];

      const lectures = dayInfo?.lectures || [];
      const isWeekOff = dayInfo?.week_off || false;
      const holidayName = dayInfo?.holiday || null;

      setClasses(lectures);
      setWeekOff(isWeekOff);
      setHoliday(holidayName);
    } catch (error) {
      console.error('Error fetching student timetable:', error);
      setClasses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile && selectedDate) {
      fetchClassesForDate(selectedDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, selectedDate]);

  const formatHeaderDate = date => {
    const d = new Date(date);
    const options = {
      weekday: 'short',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    };
    return d.toLocaleDateString('en-US', options);
  };

  if (!profile) {
    return <ActivityIndicator size="large" color="#4a90e2" />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.calendarWrapper}>
        <Calendar
          style={{ width: '100%' }}
          onDayPress={day => setSelectedDate(day.dateString)}
          markedDates={{
            [selectedDate]: {
              selected: true,
              selectedColor: '#4a90e2',
            },
          }}
          theme={{
            selectedDayBackgroundColor: '#4a90e2',
            todayTextColor: '#4a90e2',
          }}
          renderHeader={date => (
            <Text style={styles.customHeaderText}>
              {formatHeaderDate(date)}
            </Text>
          )}
        />
      </View>

      <Text style={styles.dateTitle}>
        Schedule for {formatDisplayDate(selectedDate)}
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#4a90e2" />
      ) : holiday ? (
        <View style={styles.holidayCard}>
          <Text style={styles.holidayIcon}>🎊</Text>
          <Text style={styles.holidayTitle}>Holiday: {holiday}</Text>
          <Text style={styles.holidaySubtitle}>
            Relax and celebrate the occasion!
          </Text>
        </View>
      ) : weekOff ? (
        <View style={styles.weekOffCard}>
          <Text style={styles.weekOffIcon}>🎉</Text>
          <Text style={styles.weekOffTitle}>Today is a Week Off</Text>
          <Text style={styles.weekOffSubtitle}>
            No classes scheduled today. Enjoy your break!
          </Text>
        </View>
      ) : classes.length > 0 ? (
        <FlatList
          data={[...classes].reverse()}
          keyExtractor={(item, index) => index.toString()}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.classText}>Module: {item.module}</Text>
              {/* <Text style={styles.subjectText}>Course: {item.subject}</Text> */}
              <Text style={styles.subjectText}>Class: {item.class}</Text>
              <Text style={styles.subjectText}>Teacher: {item.teacher}</Text>
              <Text style={styles.timeText}>Time: {item.time_range}</Text>
            </View>
          )}
        />
      ) : (
        <View style={styles.noClassCard}>
          <Text style={styles.noClassTitle}>No Classes Scheduled</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fb',
    paddingHorizontal: 10,
    paddingTop: 10,
  },
  customHeaderText: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingVertical: 10,
    color: '#2e3a59',
  },
  calendarWrapper: {
    backgroundColor: '#fff',
    borderRadius: 10,
    overflow: 'hidden',
    elevation: 2,
    padding: 0,
    width: '100%',
  },
  dateTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginVertical: 10,
    color: '#2e3a59',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3,
    elevation: 2,
  },
  classText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#4a90e2',
  },
  subjectText: {
    fontSize: 14,
    color: '#333',
    marginTop: 5,
  },
  timeText: {
    fontSize: 13,
    color: '#777',
    marginTop: 5,
    fontWeight: '600',
  },

  // Week off
  weekOffCard: {
    marginTop: 10,
    // backgroundColor: '#eaf6ff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    // elevation: 1,
    marginHorizontal: 16,
  },
  weekOffIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  weekOffTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#d5213f',
    marginBottom: 6,
  },
  weekOffSubtitle: {
    fontSize: 14,
    color: '#333',
    textAlign: 'center',
  },

  // No clasees

  noClassCard: {
    marginTop: 10,
    backgroundColor: '#eaf6ff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    // elevation: 2,
    marginHorizontal: 16,
  },
  noClassIcon: {
    fontSize: 36,
    marginBottom: 10,
  },
  noClassTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#d5213f',
    marginBottom: 6,
  },
  noClassSubtitle: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },

  // holiday

  holidayCard: {
    marginTop: 10,
    backgroundColor: '#f0f9ff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 1,
    marginHorizontal: 16,
  },
  holidayIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  holidayTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#d5213f',
    marginBottom: 6,
    textAlign: 'center',
  },
  holidaySubtitle: {
    fontSize: 14,
    color: '#34495e',
    textAlign: 'center',
  },
});

export default StudentTimeTable;

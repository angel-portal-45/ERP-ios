/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react-hooks/exhaustive-deps */
// import React, { useState, useRef } from 'react';
// import { View, Text, Image, StyleSheet, TouchableOpacity, Modal, Alert } from 'react-native';
// import { RNCamera } from 'react-native-camera';
// import Geolocation from 'react-native-geolocation-service';

// const AttendanceScreen = () => {
//   const [hasPermission, setHasPermission] = useState(null);
//   const [imageUri, setImageUri] = useState(null);
//   const [location, setLocation] = useState(null);
//   const [clockInTime, setClockInTime] = useState(null);
//   const [modalVisible, setModalVisible] = useState(false);
//   const [isClockedIn, setIsClockedIn] = useState(false);
//   const cameraRef = useRef(null);

//   const openCamera = async () => {
//     const cameraPermission = await RNCamera.requestPermissionsAsync();
//     const locationPermission = await Geolocation.requestAuthorization('whenInUse');

//     if (cameraPermission.status !== 'granted' || locationPermission !== 'granted') {
//       Alert.alert('Permissions required', 'Camera and location permissions are needed.');
//       return;
//     }

//     setHasPermission(true);
//     setModalVisible(true);
//   };

//   const takeSelfieAndClockIn = async () => {
//     if (cameraRef.current) {
//       const photo = await cameraRef.current.takePictureAsync();
//       Geolocation.getCurrentPosition(
//         (position) => {
//           const loc = position.coords;
//           const now = new Date().toLocaleTimeString();

//           setImageUri(photo.uri);
//           setLocation(loc);
//           setClockInTime(now);
//           setIsClockedIn(true);
//           setModalVisible(false);
//         },
//         (error) => {
//           Alert.alert('Location Error', 'Unable to get location.');
//         },
//         { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
//       );
//     }
//   };

//   const handleClockOut = () => {
//     setIsClockedIn(false);
//     setImageUri(null);
//     setClockInTime(null);
//     setLocation(null);
//     Alert.alert('Clocked Out', 'You have successfully clocked out.');
//   };

//   return (
//     <View style={styles.container}>
//       <Text style={styles.heading}>Clock In / Out</Text>

//       {!isClockedIn && (
//         <TouchableOpacity style={styles.clockBtn} onPress={openCamera}>
//           <Text style={styles.btnText}>Clock In</Text>
//         </TouchableOpacity>
//       )}

//       {isClockedIn && (
//         <>
//           <Image source={{ uri: imageUri }} style={styles.image} />
//           <Text style={styles.text}>🕒 Clocked In At: {clockInTime}</Text>
//           <Text style={styles.text}>
//             📍 Location: {location?.latitude.toFixed(4)}, {location?.longitude.toFixed(4)}
//           </Text>
//           <TouchableOpacity style={[styles.clockBtn, styles.clockOut]} onPress={handleClockOut}>
//             <Text style={styles.btnText}>Clock Out</Text>
//           </TouchableOpacity>
//         </>
//       )}

//       {/* Camera Modal */}
//       <Modal visible={modalVisible} animationType="slide">
//         <View style={styles.cameraContainer}>
//           <RNCamera style={styles.camera} ref={cameraRef} type={RNCamera.Constants.Type.front}>
//             <View style={styles.circleFrame}>
//               <TouchableOpacity style={styles.captureBtn} onPress={takeSelfieAndClockIn}>
//                 <Text style={styles.btnText}>Capture & Clock In</Text>
//               </TouchableOpacity>
//             </View>
//           </RNCamera>
//         </View>
//       </Modal>
//     </View>
//   );
// };

// export default AttendanceScreen;

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     padding: 20,
//     backgroundColor: '#eef3f9',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   heading: {
//     fontSize: 22,
//     fontWeight: '600',
//     marginBottom: 20,
//     color: '#333',
//   },
//   clockBtn: {
//     backgroundColor: '#4a90e2',
//     paddingVertical: 12,
//     paddingHorizontal: 30,
//     borderRadius: 25,
//     marginTop: 20,
//   },
//   clockOut: {
//     backgroundColor: '#e74c3c',
//   },
//   btnText: {
//     color: '#fff',
//     fontWeight: 'bold',
//     fontSize: 16,
//   },
//   image: {
//     width: 200,
//     height: 200,
//     marginVertical: 20,
//     borderRadius: 12,
//   },
//   text: {
//     fontSize: 16,
//     color: '#333',
//     marginBottom: 8,
//   },
//   cameraContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   camera: {
//     flex: 1,
//     width: '100%',
//     height: '100%',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   circleFrame: {
//     width: 200,
//     height: 200,
//     borderRadius: 100,
//     overflow: 'hidden',
//     borderWidth: 5,
//     borderColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   captureBtn: {
//     backgroundColor: '#4a90e2',
//     padding: 20,
//     borderRadius: 50,
//   },
// });

import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  Dimensions,
} from 'react-native';
import moment from 'moment';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useSelector, useDispatch} from 'react-redux';
import {getStudentProfile} from '../../store/studentProfileSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Buffer} from 'buffer';
import {BASE_URL} from '@env';
import Axios from 'axios';
import RefreshWrapper from '../../components/RefreshWrapper.js';

const screenWidth = Dimensions.get('window').width;

const AttendanceScreen = () => {
  const [currentWeekStart, setCurrentWeekStart] = useState(
    moment().startOf('week'),
  );
  const [weekDates, setWeekDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState(
    moment().format('YYYY-MM-DD'),
  );

  const {profile} = useSelector(state => state.student);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!profile) {
      dispatch(getStudentProfile());
    }
  }, [profile, dispatch]);

  const [lecturesForSelectedDate, setLecturesForSelectedDate] = useState([]);
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef(null);

  const fetchAllLectures = async () => {
    if (!profile || !profile.user) {
      return;
    }
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        return 'No Authentication';
      }
      const studentId = Buffer.from(`${profile.user}`).toString('base64');

      const startDate = moment(currentWeekStart)
        .startOf('week')
        .format('YYYY-MM-DD');
      const endDate = moment(currentWeekStart)
        .endOf('week')
        .format('YYYY-MM-DD');

      const response = await Axios.get(
        `${BASE_URL}/student/weekly-attendance/${studentId}/?start_date=${startDate}&end_date=${endDate}`,
        {
          headers: {
            Authorization: `Token ${token}`,
            // 'Content-Type': 'multipart/form-data',
          },
        },
      );

      // console.log('response Student...', response);

      const selectedDateLectures = response.data.attendance[selectedDate];

      setLecturesForSelectedDate(selectedDateLectures || []);
    } catch (error) {
      console.error('Error fetching lectures:', error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchAllLectures();
  }, [profile, selectedDate, currentWeekStart]);

  useEffect(() => {
    generateWeek(currentWeekStart);
  }, [currentWeekStart]);

  // console.log('lecturesForSelectedDate', lecturesForSelectedDate);

  const generateWeek = startOfWeek => {
    const dates = [];
    let selectedIndex = 0;
    for (let i = 0; i < 7; i++) {
      const day = moment(startOfWeek).add(i, 'days');
      const fullDate = day.format('YYYY-MM-DD');
      dates.push({
        dayLabel: day.format('ddd'),
        dateLabel: day.format('D'),
        fullDate: day.format('YYYY-MM-DD'),
      });
      if (fullDate === selectedDate) {
        selectedIndex = i;
      }
    }
    setWeekDates(dates);
    setTimeout(() => {
      if (flatListRef.current) {
        flatListRef.current.scrollToIndex({
          index: selectedIndex,
          animated: true,
        });
      }
    }, 100);

    if (!dates.find(d => d.fullDate === selectedDate)) {
      setSelectedDate(startOfWeek.format('YYYY-MM-DD'));
    }
  };

  const goToPreviousWeek = () => {
    setCurrentWeekStart(moment(currentWeekStart).subtract(1, 'week'));
  };

  const goToNextWeek = () => {
    setCurrentWeekStart(moment(currentWeekStart).add(1, 'week'));
  };

  const renderDay = ({item}) => {
    const isToday = item.fullDate === moment().format('YYYY-MM-DD');
    const isSelected = item.fullDate === selectedDate;

    return (
      <TouchableOpacity
        onPress={() => setSelectedDate(item.fullDate)}
        style={[
          styles.dayContainer,
          isToday && styles.today,
          isSelected && styles.selected,
        ]}>
        <Text style={[styles.dayText, isSelected && styles.selectedText]}>
          {item.dayLabel}
        </Text>
        <Text style={[styles.dateText, isSelected && styles.selectedText]}>
          {item.dateLabel}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* <Text style={styles.title}>Attendance Screen</Text> */}

      {/* Week Navigation */}
      <View style={styles.navigationContainer}>
        <TouchableOpacity onPress={goToPreviousWeek} style={styles.navButton}>
          <Ionicons name="chevron-back" size={20} color="#fff" />
        </TouchableOpacity>
        <View style={styles.weekTextContainer}>
            <Text style={styles.currentWeekText}>Day of</Text>
          <Text style={styles.weekDate}>
             {moment(selectedDate).format('MMM D, YYYY')}
          </Text>
        </View>
        <TouchableOpacity onPress={goToNextWeek} style={styles.navButton}>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
      <RefreshWrapper onRefresh={fetchAllLectures}>
        <ScrollView>
          {/* Weekly Calendar */}
          {screenWidth < 768 ? (
            <FlatList
              ref={flatListRef}
              data={weekDates}
              renderItem={renderDay}
              keyExtractor={item => item.fullDate}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.weekContainer}
            />
          ) : (
            <View style={styles.weekWrapper}>
              {weekDates.map(item => {
                const isToday = item.fullDate === moment().format('YYYY-MM-DD');
                const isSelected = item.fullDate === selectedDate;
                return (
                  <TouchableOpacity
                    key={item.fullDate}
                    onPress={() => setSelectedDate(item.fullDate)}
                    style={[
                      styles.dayContainer,
                      isToday && styles.today,
                      isSelected && styles.selected,
                      {width: (screenWidth - 100) / 7}, // spread evenly for 7 days
                    ]}>
                    <Text
                      style={[
                        styles.dayText,
                        isSelected && styles.selectedText,
                      ]}>
                      {item.dayLabel}
                    </Text>
                    <Text
                      style={[
                        styles.dateText,
                        isSelected && styles.selectedText,
                      ]}>
                      {item.dateLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <View style={styles.lectureContainer}>
            {loading ? (
              <Text style={styles.loadingText}>Loading lectures</Text>
            ) : lecturesForSelectedDate.length > 0 ? (
              lecturesForSelectedDate[0]?.type === 'weekoff' ? (
                <View style={styles.weekOffCard}>
                  <Text style={styles.weekOffIcon}>🎉</Text>
                  <Text style={styles.weekOffTitle}>Today is a Week Off</Text>
                  <Text style={styles.weekOffSubtitle}>
                    {lecturesForSelectedDate[0]?.message ||
                      'Enjoy your day off!'}
                  </Text>
                </View>
              ) : lecturesForSelectedDate[0]?.type === 'holiday' ? (
                <View style={styles.holidayCard}>
                  <Text style={styles.holidayIcon}>🎊</Text>
                  <Text style={styles.holidayTitle}>
                    {lecturesForSelectedDate[0]?.title || 'Holiday'}
                  </Text>
                  <Text style={styles.holidaySubtitle}>
                    {lecturesForSelectedDate[0]?.message ||
                      'Enjoy your holiday!'}
                  </Text>
                </View>
              ) : (
                lecturesForSelectedDate.sort((a,b)=>(b.start_time) - (a.start_time)).map((lecture,index) => (
                  <View key={lecture.lecture_id ? String(lecture.lecture_id) :  `lecture-${index}`} style={styles.lectureCard}>

                     <Text style={styles.label}>
                      <Text style={styles.bold}>Module Name:</Text>{' '}
                      {lecture.module}
                    </Text>
                       <Text style={styles.label}>
                      <Text style={styles.bold}>Class:</Text>{' '}
                      {lecture.class_name}
                    </Text>
                      <Text style={styles.label}>
                      <Text style={styles.bold}>Lecture Time:</Text>{' '}
                      {lecture.time}
                    </Text>
                    <Text style={styles.label}>
                      <Text style={styles.bold}>Teacher:</Text> {lecture.teacher_name}
                    </Text>
                    <Text style={styles.label}>
                      <Text style={styles.bold}>Attendance:</Text>{' '}
                      <Text
                        style={{
                          color: lecture.status === 'Present' ? 'green' : 'red',
                        }}>
                        {lecture.status}
                      </Text>
                    </Text>
                    {lecture.notes && (
                      <Text style={styles.label}>
                        <Text style={styles.bold}>Remark:</Text> {lecture.notes}
                      </Text>
                    )}
                  </View>
                ))
              )
            ) : (
              <View style={styles.noClassCard}>
                <Text style={styles.noClassTitle}>No Classes Scheduled</Text>
              </View>
            )}
          </View>
        </ScrollView>
      </RefreshWrapper>
    </View>
  );
};

export default AttendanceScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 20,
    paddingHorizontal: 16,
    backgroundColor: '#f9f9f9',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 12,
    marginBottom: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  navButton: {
    backgroundColor: '#1E90FF',
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  weekTextContainer: {
    alignItems: 'center',
  },
  currentWeekText: {
    fontSize: 14,
    color: '#555',
    fontWeight: '500',
  },
  weekDate: {
    fontSize: 16,
    color: '#222',
    fontWeight: 'bold',
    marginTop: 2,
  },
  weekWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingBottom: 16,
  },
  weekContainer: {
    paddingBottom: 16,
    paddingLeft: 4,
  },
  dayContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    marginHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#fff',
    elevation: 2,
    height: 100,
  },
  today: {
    borderColor: '#1E90FF',
    borderWidth: 2,
  },
  selected: {
    backgroundColor: '#1E90FF',
  },
  selectedText: {
    color: '#fff',
  },
  dayText: {
    fontSize: 14,
    color: '#333',
  },
  dateText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
    color: '#888',
  },
  noLecturesText: {
    textAlign: 'center',
    marginTop: 10,
    fontSize: 16,
    color: '#888',
  },
  lectureContainer: {
    marginTop: 20,
  },
  lectureCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 10,
    elevation: 2,
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    marginBottom: 4,
    color: '#333',
  },
  bold: {
    fontWeight: 'bold',
    color: '#555',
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
    shadowOffset: {width: 0, height: 2},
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
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: {width: 0, height: 2},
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

  // Holidays

  holidayCard: {
    marginTop: 10,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: {width: 0, height: 2},
    shadowRadius: 4,
    // elevation: 1,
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

/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react-hooks/exhaustive-deps */
import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  Alert,
  Dimensions,
} from 'react-native';
import moment from 'moment';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useSelector, useDispatch} from 'react-redux';
import {getTeacherProfile} from '../../store/profileSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Buffer} from 'buffer';
import {BASE_URL} from '@env';
import Axios from 'axios';
import RegularizationModalForm from './RegularizationModalForm.js';
import RefreshWrapper from '../../components/RefreshWrapper.js';

const screenWidth = Dimensions.get('window').width;

const TeacherAttendanceScreen = () => {
  const [currentWeekStart, setCurrentWeekStart] = useState(
    moment().startOf('week'),
  );
  const [weekDates, setWeekDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState(
    moment().format('YYYY-MM-DD'),
  );
  const [isFormModalVisible, setFormModalVisible] = useState(false);
  const [selectedLectureId, setSelectedLectureId] = useState(null);
  const [selectedLoginTime, setSelectedLoginTime] = useState(null);
  const [selectedLogoutTime, setSelectedLogoutTime] = useState(null);
  const [weekOff, setWeekOff] = useState(false);
  const [holiday, setHoliday] = useState(null);
  const [holidayTitle, setHolidayTitle] = useState('');
  const today = moment().format('YYYY-MM-DD');
  const isTodayOrPast = moment(selectedDate).isSameOrBefore(today, 'day');

  const {profile} = useSelector(state => state.teacher);
  const flatListRef = useRef(null);
  const dispatch = useDispatch();
  // console.log('profile', profile);

  const screenWidth = Dimensions.get('window').width;

  useEffect(() => {
    if (!profile) {
      dispatch(getTeacherProfile());
    }
  }, [profile, dispatch]);

  const [lecturesForSelectedDate, setLecturesForSelectedDate] = useState([]);
  const [loading, setLoading] = useState(false);

  // console.log('lecturesForSelectedDate', lecturesForSelectedDate);
  // console.log('Selected Date:', selectedDate);

  // Regularization Start
  const regularizationForm = (lectureId, loginTime, logoutTime) => {
    setSelectedLectureId(lectureId);
    setSelectedLoginTime(loginTime);
    setSelectedLogoutTime(logoutTime);
    setFormModalVisible(true);
  };

  const handleFormSubmit = async formData => {
    // This function receives the submitted data from RegularizationModalForm
    // console.log('Regularization form submitted:', formData);
    // Alert.alert(
    //   'Form Submitted!',
    //   `Start: ${formData.startTime}\nEnd: ${formData.endTime}\nRemark: ${formData.remark}\nLecture ID: ${formData.lectureId}`,
    // );
    setFormModalVisible(false);
    // You would typically send this data to your backend API here
    await fetchAllLectures();
  };

  const convertTimeToMinutes = timeStr => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    // console.log('hours * 60 + minutes',hours * 60 + minutes);
    return hours * 60 + minutes;
  };

  const handleFormClose = () => {
    // This function is called when the modal is cancelled or submitted
    setFormModalVisible(false);
  };

  // regularization end

  const fetchAllLectures = async () => {
    if (!profile || !profile.user) {
      return;
    }
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      // console.log('token', token);
      if (!token) {
        return 'No Authentication';
      }
      const teacherId = Buffer.from(`${profile.user}`).toString('base64');
      // console.log('teacherId', teacherId);

      const startDate = moment(currentWeekStart)
        .startOf('week')
        .format('YYYY-MM-DD');
      const endDate = moment(currentWeekStart)
        .endOf('week')
        .format('YYYY-MM-DD');
      // console.log('startDate', startDate);
      // console.log('endDate', endDate);

      const response = await Axios.get(
        `${BASE_URL}/show-all-attendance/${teacherId}/?start_date=${startDate}&end_date=${endDate}`,
        {
          headers: {
            Authorization: `Token ${token}`,
            'Content-Type': 'multipart/form-data',
          },
        },
      );

      console.log('response',response)
      const lecturesByDate = response.data?.data || [];
      // console.log('lecturesByDate',lecturesByDate);

      const selectedDateLecturesEntry = lecturesByDate.find(
        entry => entry.date === selectedDate,
      );
      const selectedDateLectures = selectedDateLecturesEntry?.lectures || [];

      setLecturesForSelectedDate(selectedDateLectures || []);
      setWeekOff(selectedDateLecturesEntry?.is_weekoff || false);
      setHoliday(selectedDateLecturesEntry?.is_holiday || false);
      setHolidayTitle(selectedDateLecturesEntry?.holiday_title || '');
    } catch (error) {
      if (error.response) {
        console.log(
          'Response error:',
          error.response.status,
          error.response.data,
        );
      } else if (error.request) {
        console.log('Request made but no response received:', error.request);
      }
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
        {/* <ScrollView> */}
        {/* Weekly Calendar */}

        {/* Weekly Calendar */}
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
              <Text style={styles.loadingText}>Loading lectures...</Text>
            ) : weekOff &&
              lecturesForSelectedDate.every(lec => lec.lecture_id === null) ? (
              <View style={styles.weekOffCard}>
                <Text style={styles.weekOffIcon}>🎉</Text>
                <Text style={styles.weekOffTitle}>Today is a Week Off</Text>
                <Text style={styles.weekOffSubtitle}>
                  No classes scheduled today. Enjoy your break!
                </Text>
              </View>
            ) : holiday ? (
              <View style={styles.holidayCard}>
                <Text style={styles.holidayIcon}>🎊</Text>
                <Text style={styles.holidayTitle}>{holidayTitle ? `Holiday: ${holidayTitle}` : 'Holiday Today'}</Text>
                <Text style={styles.holidaySubtitle}>
                  Relax and celebrate the occasion!
                </Text>
              </View>
            ) : lecturesForSelectedDate.length > 0 &&
              lecturesForSelectedDate.some(lec => lec.lecture_id !== null) ? (
              [...lecturesForSelectedDate].reverse().map(
                lecture =>
                  lecture.lecture_id !== null && (
                    <View key={lecture.lecture_id} style={styles.lectureCard}>
                      <Text style={styles.label}>
                        <Text style={styles.bold}>Class:</Text>{' '}
                        {lecture.subject || 'N/A'}
                      </Text>
                      <Text style={styles.label}>
                        <Text style={styles.bold}>Regularization:</Text>{' '}
                        {lecture.attendance
                          ? `Login: ${lecture.attendance.login_time}, Logout: ${lecture.attendance.logout_time}`
                          : 'Not marked'}
                      </Text>
                      <Text style={styles.label}>
                        <Text style={styles.bold}>Lecture Time:</Text>{' '}
                        {lecture.start_time} - {lecture.end_time}
                      </Text>
                      {/* <Text style={styles.label}>
                      <Text style={styles.bold}>Status:</Text>{' '}
                      <Text
                        style={{
                          color: lecture.status === 'Present' ? 'green' : 'red',
                        }}>
                        {lecture.status || 'N/A'}
                      </Text>
                    </Text> */}
                      {lecture.regularization?.adminremark && (
                        <Text style={styles.label}>
                          <Text style={styles.bold}>Remark: </Text>
                          {lecture.regularization?.adminremark || 'None'}
                        </Text>
                      )}

                      {lecture.regularization &&
                        lecture.regularization.old_login_time &&
                        lecture.regularization.old_logout_time && (
                          <Text style={styles.label}>
                            <Text style={styles.bold}>Attendance:{'\n'}</Text>
                            <Text>
                              Login Time:{' '}
                              {lecture.regularization.old_login_time}
                            </Text>
                            ,
                            <Text>
                              <Text> Logout Time:</Text>
                              {lecture.regularization.old_logout_time}
                            </Text>
                          </Text>
                        )}

                      {!lecture.attendance && isTodayOrPast &&
                        (lecture.regularization?.status === 'pending' ? (
                          <View style={styles.buttonPendingContainer}>
                            <Text style={{color: 'white', textAlign: 'center'}}>
                              Pending
                            </Text>
                          </View>
                        ) : lecture.regularization?.status === 'approved' ? (
                          <View style={styles.buttonApprovedContainer}>
                            <Text style={{color: 'white', textAlign: 'center'}}>
                              Approved
                            </Text>
                          </View>
                        ) : lecture.regularization?.status === 'rejected' ? (
                          <View style={styles.buttonRejectContainer}>
                            <Text style={{color: 'white', textAlign: 'center'}}>
                              Rejected
                            </Text>
                          </View>
                        ) : (
                          <TouchableOpacity
                            onPress={() =>
                              regularizationForm(
                                lecture.lecture_id,
                                lecture.start_time,
                                lecture.start_time,
                              )
                            }
                            style={styles.buttonContainer}>
                            <Text style={{color: 'white', textAlign: 'center'}}>
                              Regularization
                            </Text>
                          </TouchableOpacity>
                        ))}

                      {lecture.attendance &&
                        (lecture.regularization?.status === 'pending' ? (
                          <View style={styles.buttonPendingContainer}>
                            <Text style={{color: 'white', textAlign: 'center'}}>
                              Pending
                            </Text>
                          </View>
                        ) : lecture.regularization?.status === 'approved' ? (
                          <View style={styles.buttonApprovedContainer}>
                            <Text style={{color: 'white', textAlign: 'center'}}>
                              Approved
                            </Text>
                          </View>
                        ) : lecture.regularization?.status === 'rejected' ? (
                          <View style={styles.buttonRejectContainer}>
                            <Text style={{color: 'white', textAlign: 'center'}}>
                              Rejected
                            </Text>
                          </View>
                        ) : (
                          (convertTimeToMinutes(lecture.attendance.login_time) >
                            convertTimeToMinutes(lecture.start_time) ||
                            convertTimeToMinutes(
                              lecture.attendance.logout_time,
                            ) < convertTimeToMinutes(lecture.end_time) ||
                            convertTimeToMinutes(
                              lecture.attendance.logout_time,
                            ) > convertTimeToMinutes(lecture.end_time)) && (
                            <TouchableOpacity
                              onPress={() =>
                                regularizationForm(
                                  lecture.lecture_id,
                                  lecture.attendance?.login_time,
                                  lecture.attendance?.logout_time,
                                )
                              }
                              style={styles.buttonContainer}>
                              <Text
                                style={{color: 'white', textAlign: 'center'}}>
                                Regularization
                              </Text>
                            </TouchableOpacity>
                          )
                        ))}
                    </View>
                  ),
              )
            ) : (
              <View style={styles.noClassCard}>
                <Text style={styles.noClassTitle}>No Classes Scheduled</Text>
              </View>
            )}
          </View>
          <RegularizationModalForm
            isVisible={isFormModalVisible}
            onClose={() => setFormModalVisible(false)}
            onSubmit={handleFormSubmit}
            lectureId={selectedLectureId}
            loginTime={selectedLoginTime}
            logoutTime={selectedLogoutTime}
          />
        </ScrollView>
      </RefreshWrapper>
    </View>
  );
};

export default TeacherAttendanceScreen;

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

  logoutStyle: {
    marginRight: 5,
    marginLeft: 10,
  },

  // dayContainer: {
  //   alignItems: 'center',
  //   justifyContent: 'center',
  //   padding: 16,
  //   marginHorizontal: 4,
  //   borderRadius: 8,
  //   backgroundColor: '#fff',
  //   elevation: 2,
  //   height: 100,
  // },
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
  buttonContainer: {
    backgroundColor: '#1E90FF',
    padding: 10,
    borderRadius: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    marginTop: 5,
    width: 120,
  },
  buttonstyles: {
    borderRadius: 30,
  },
  buttonPendingContainer: {
    backgroundColor: '#e6b62f',
    padding: 10,
    borderRadius: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    marginTop: 5,
    width: 100,
  },
  buttonApprovedContainer: {
    backgroundColor: '#33a389',
    padding: 10,
    borderRadius: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    marginTop: 5,
    width: 100,
  },
  buttonRejectContainer: {
    backgroundColor: '#FF474C',
    padding: 10,
    borderRadius: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    marginTop: 5,
    width: 100,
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

// RegularizationModalForm.js
import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  TextInput,
  Platform,
  Alert,
  KeyboardAvoidingView
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import DateTimePicker from '@react-native-community/datetimepicker';
import {getTeacherProfile} from '../../store/profileSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Buffer} from 'buffer';
import {BASE_URL} from '@env';
import Axios from 'axios';
import Loader from '../../components/Loader';

const RegularizationModalForm = ({
  isVisible,
  onClose,
  onSubmit,
  lectureId,
  loginTime,
  logoutTime,
}) => {
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date());
  const [remark, setRemark] = useState('');
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  const dispatch = useDispatch();
  const {profile} = useSelector(state => state.teacher);

  useEffect(() => {
    if (!profile) {
      dispatch(getTeacherProfile());
    }
  }, [profile, dispatch]);

  useEffect(() => {
    if (loginTime) {
      const [hours, minutes] = loginTime.split(':').map(Number);
      const loginDate = new Date();
      loginDate.setHours(hours);
      loginDate.setMinutes(minutes);
      loginDate.setSeconds(0);
      setStartTime(loginDate);
    }

    if (logoutTime) {
      const [hours, minutes] = logoutTime.split(':').map(Number);
      const logoutDate = new Date();
      logoutDate.setHours(hours);
      logoutDate.setMinutes(minutes);
      logoutDate.setSeconds(0);
      setEndTime(logoutDate);
    }
  }, [loginTime, logoutTime, isVisible]);

  // Function to reset all form fields
  const resetForm = () => {
    setStartTime(new Date());
    setEndTime(new Date());
    setRemark('');
    setShowStartTimePicker(false);
    setShowEndTimePicker(false);
  };

  const handleStartTimeChange = (event, selectedDate) => {
    const currentDate = selectedDate || startTime;
    setShowStartTimePicker(Platform.OS === 'ios');
    setStartTime(currentDate);
  };

  const handleEndTimeChange = (event, selectedDate) => {
    const currentDate = selectedDate || endTime;
    setShowEndTimePicker(Platform.OS === 'ios');
    setEndTime(currentDate);
  };

  const handleSubmit = async () => {
    // Basic validation
    if (remark.trim() === '') {
      Alert.alert('Validation Error', 'Please enter a remark.');
      return;
    }

    if (startTime.getTime() >= endTime.getTime()) {
      Alert.alert('Validation Error', 'End time must be after start time.');
      return;
    }

    if (!profile || !profile.user) {
      return;
    }
    setLoading(true);

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        return 'No Authentication';
      }
      const teacherId = Buffer.from(`${profile.user}`).toString('base64');
      const lectureid = Buffer.from(`${lectureId}`).toString('base64');

      const maltaTimeOptions = {
        timeZone: 'Europe/Malta',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
    };

    const maltaStartTime = startTime.toLocaleTimeString('en-GB', maltaTimeOptions);
    const maltaEndTime = endTime.toLocaleTimeString('en-GB', maltaTimeOptions);


      const formData = new FormData();
      formData.append('timetable_id', lectureid);
      formData.append('start_time', maltaStartTime);
      formData.append('end_time', maltaEndTime);

      // formData.append(
      //   'start_time',
      //   startTime.toLocaleTimeString('en-US', {
      //     hour12: false,
      //     hour: '2-digit',
      //     minute: '2-digit',
      //   }),
      // );
      // formData.append(
      //   'end_time',
      //   endTime.toLocaleTimeString('en-US', {
      //     hour12: false,
      //     hour: '2-digit',
      //     minute: '2-digit',
      //   }),
      // );
      formData.append('remark', remark);

      const response = await Axios.post(
        `${BASE_URL}/submit-regularization/?userid=${teacherId}`,
        formData,
        {
          headers: {
            Authorization: `Token ${token}`,
            'Content-Type': 'multipart/form-data',
          },
        },
      );
      Alert.alert(
        'Success',
        response.data.msg || 'Your request has been submitted.',
      );
      onSubmit({
        lectureId,
        startTime: formatTime(startTime),
        endTime: formatTime(endTime),
        remark,
      });
      resetForm();
    } catch (err) {
      if (err.response) {
        // Server responded with a status code out of 2xx range
        console.log('Response error:', err.response.data);
        console.log('Status code:', err.response.status);
        console.log('Headers:', err.response.headers);
      } else if (err.request) {
        // Request was made but no response received
        console.log('Request made but no response:', err.request);
      }
    } finally {
      setLoading(false);
    }

    // Call the onSubmit prop, passing the form data
    // onSubmit({
    //   lectureId: lectureId,
    //   startTime: startTime.toLocaleTimeString('en-US', {
    //     hour12: false,
    //     hour: '2-digit',
    //     minute: '2-digit',
    //   }),
    //   endTime: endTime.toLocaleTimeString('en-US', {
    //     hour12: false,
    //     hour: '2-digit',
    //     minute: '2-digit',
    //   }),
    //   remark,
    // });

    // Reset form and close modal
    // resetForm();
    // onClose();
  };

  const handleCancel = () => {
    // Reset form and close modal
    resetForm();
    onClose();
  };

  // Helper to format time for display in the input field
  const formatTime = date => {
    if (!date) {
      return '';
    }
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false, // Ensures 24-hour format
    });
  };

// eslint-disable-next-line no-lone-blocks
{loading && (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading</Text>
        </View>
      )}

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={isVisible}
      onRequestClose={handleCancel}>
        <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.centeredView}>
        <View style={styles.modalView}>
          <Text style={styles.modalTitle}>Regularization Request</Text>

          {/* Start Time Field */}
          <Text style={styles.label}>Start Time:</Text>
          <TouchableOpacity
            onPress={() => setShowStartTimePicker(true)}
            style={styles.timeInputButton}>
            <Text style={styles.timeInputText}>{formatTime(startTime)}</Text>
          </TouchableOpacity>
          {showStartTimePicker && (
            <View>
              <DateTimePicker
                value={startTime}
                mode="time" 
                locale="en-GB"
                textColor="#000" 
                display={Platform.OS === 'ios' ? 'default' : 'default'}
                onChange={handleStartTimeChange}
              />
            </View>
          )}

          {/* End Time Field */}
          <Text style={styles.label}>End Time:</Text>
          <TouchableOpacity
            onPress={() => setShowEndTimePicker(true)}
            style={styles.timeInputButton}>
            <Text style={styles.timeInputText}>{formatTime(endTime)}</Text>
          </TouchableOpacity>
          {showEndTimePicker && (
            <View>
              <DateTimePicker
                value={endTime}
                mode="time"
                textColor="#000" 
                locale="en-GB"
                display={Platform.OS === 'ios' ? 'default' : 'default'}
                onChange={handleEndTimeChange}
              />
            </View>
          )}

          {/* Remark Field */}
          <Text style={styles.label}>Remark:</Text>
          <TextInput
            style={styles.remarkInput}
            placeholder="Enter remark"
            multiline
            numberOfLines={4}
            value={remark}
            onChangeText={setRemark}
          />

          {/* Buttons */}
          <View style={styles.buttonGroup}>
            <TouchableOpacity
              onPress={handleCancel}
              style={[styles.modalButton, styles.cancelButton]}>
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSubmit}
              style={[styles.modalButton, styles.submitButton]}>
              <Text style={styles.buttonText}>Submit</Text>
            </TouchableOpacity>
          </View>
        </View>
            {loading && <Loader />} 
      </View>
      </KeyboardAvoidingView>

    </Modal>
  );
};

const styles = StyleSheet.create({
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)', // Dim background
  },
  modalView: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 35,
    alignItems: 'stretch',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: '85%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  label: {
    fontSize: 16,
    marginBottom: 5,
    marginTop: 10,
    color: '#555',
    fontWeight: 'bold',
  },
  timeInputButton: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    backgroundColor: '#f9f9f9',
  },
  timeInputText: {
    fontSize: 16,
    color: '#333',
  },
  remarkInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 20,
    fontSize: 16,
  },
  buttonGroup: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 15,
  },
  modalButton: {
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    elevation: 2,
    flex: 1,
    marginHorizontal: 5,
  },
  submitButton: {
    backgroundColor: '#28a745',
  },
  cancelButton: {
    backgroundColor: '#dc3545',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 16,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
    color: '#888',
  },
});

export default RegularizationModalForm;

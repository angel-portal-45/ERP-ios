import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import {
  getStudentProfile,
  updateStudentProfile,
} from '../../store/studentProfileSlice';
import {BASE_URL_NEW} from '@env';
import {useDispatch, useSelector} from 'react-redux';
import Loader from '../../components/Loader.js';

const studentImage = require('../../../assets/AuthenticationImages/studentProfile.jpg');

const EditStudentProfileScreen = ({navigation}) => {
  // const [name, setName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [address, setAddress] = useState('');
  const [mobile, setMobile] = useState('');
  const [username, setUsername] = useState('');
  const [imageUri, setImageUri] = useState('');
  const [loading, setLoading] = useState(false);

  const pickImage = () => {
    const options = {
      mediaType: 'photo',
      maxWidth: 512,
      maxHeight: 512,
      quality: 0.7,
    };

    launchImageLibrary(options, response => {
      if (response.didCancel) {
        console.log('User cancelled image picker');
      } else if (response.errorCode) {
        console.log('ImagePicker Error:', response.errorMessage);
      } else {
        const uri = response.assets && response.assets[0]?.uri;
        if (uri) {
          setImageUri(uri);
        }
      }
    });
  };
  const dispatch = useDispatch();
  const {profile} = useSelector(state => state.student);
  // console.log('profileData',profile);

  useEffect(() => {
  if (profile) {
  setFirstName(profile.first_name || '');
  setAddress(profile.address || '');
  setMobile(profile.contact_number || '');
  setUsername(profile.email || '');

  if (profile.profile_picture) {
    setImageUri(`${BASE_URL_NEW}/${profile.profile_picture}`);
  } else {
    setImageUri(null); // or '' if you prefer
  }
}
  }, [profile]);

  const handleSave = () => {
    const updatedData = {
      first_name: firstName,
      address,
      contact_number: mobile,
      username,
      ...(imageUri &&
        !imageUri.startsWith('http') && {profile_picture: imageUri}),
      // profile_picture:
      //   imageUri && !imageUri.startsWith('http') ? imageUri : null,
    };
    // console.log('updatedData',updatedData);
    // console.log('updateData',updatedData);
    // console.log('Updated Data:', updatedData);
    // if (imageUri && !imageUri.startsWith('http')) {
    //   updatedData.profile_picture = {
    //     uri: imageUri,
    //     name: 'profile.jpg',
    //     type: 'image/jpeg',
    //   };
    // }
    setLoading(true);
    dispatch(updateStudentProfile(updatedData))
      .unwrap()
      .then(() => {
        dispatch(getStudentProfile());
        Alert.alert(
          'Update Successful',
          'Profile Updated Successfully!',
          [
            {
              text: 'OK',
              onPress: () => {
                setLoading(false);
                // navigation.navigate('TeacherProfile');
                navigation.goBack();
              },
            },
          ],
          {cancelable: false},
        );
      })
      .catch(err => {
        console.log('Update Failed', err?.response?.data || err.message);
        setLoading(false);
      });
  };

  return (
    <>
      {loading && <Loader />}
      <ScrollView>
        <View style={styles.container}>
          <TouchableOpacity onPress={pickImage}>
            <Image
              source={
                imageUri && typeof imageUri === 'string'
                  ? {uri: imageUri}
                  : studentImage
              }
              style={styles.profileImage}
            />
            <Text style={styles.changePhoto}>Change Photo</Text>
          </TouchableOpacity>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            placeholder="Full Name"
            value={firstName}
            onChangeText={setFirstName}
            style={styles.input}
          />

          <Text style={styles.label}>Address</Text>
          <TextInput
            placeholder="Address"
            value={address}
            onChangeText={setAddress}
            style={styles.input}
          />

          <Text style={styles.label}>Mobile</Text>
          <TextInput
            placeholder="Mobile"
            value={mobile}
            onChangeText={setMobile}
            style={styles.input}
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Email</Text>
          <TextInput
            placeholder="Username"
            value={username}
            onChangeText={setUsername}
            style={[styles.input, styles.disabledInput]}
            keyboardType="default"
            editable={false}
          />

          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveText}>Save</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f7f7f7',
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignSelf: 'center',
    borderWidth: 3,
    borderColor: '#be012f',
  },
  changePhoto: {
    textAlign: 'center',
    color: '#007bff',
    marginVertical: 10,
  },
  input: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    marginVertical: 10,
    borderColor: '#ccc',
    borderWidth: 1,
  },
  saveButton: {
    backgroundColor: '#be012f',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  saveText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  backText: {
    marginLeft: 6,
    fontSize: 16,
    color: '#333',
  },
  label: {
    marginBottom: 0,
  },
  disabledInput: {
    backgroundColor: '#f0f0f0',
    color: '#aaa',
  },
});

export default EditStudentProfileScreen;

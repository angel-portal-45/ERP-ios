import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import StudentProfileScreen from '../screens/Profile/StudentProfileScreen';
import EditStudentProfileScreen from '../screens/Profile/EditStudentProfileScreen';

const Stack = createNativeStackNavigator();

const StudentProfileStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="StudentProfile"
        component={StudentProfileScreen}
        options={{title: 'My Profile', headerShown:true,headerBackVisible:false}}
      />
      <Stack.Screen
        name="EditStudentProfile"
        component={EditStudentProfileScreen}
        options={{title: 'Edit Profile'}}
      />
    </Stack.Navigator>
  );
};

export default StudentProfileStack;

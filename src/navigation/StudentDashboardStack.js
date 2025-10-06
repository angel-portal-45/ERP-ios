import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import StudentDashboard from '../screens/Dashboard/StudentDashboard';
import StudentTimeTable from '../screens/TimeTable/StudentTimeTable';
import StudentAnnouncementScreen from '../screens/Dashboard/StudentAnnouncementScreen';
import StudentAnnouncementDetails from '../screens/Announcement/StudentAnnouncementDetails';
import AttendanceScreen from '../screens/Attendance/AttendanceScreen';
import StudentHolidayScreen from '../screens/Dashboard/StudentHolidayScreen';

const Stack = createNativeStackNavigator();

const StudentDashboardStack = ({navigation}) => {
  return (
    <Stack.Navigator initialRouteName="StudentDashboard">
      <Stack.Screen
        name="StudentDashboard"
        component={StudentDashboard}
        options={{title: 'Dashboard'}}
      />
      <Stack.Screen
        name="StudentAnnouncementScreen"
        component={StudentAnnouncementScreen}
        options={{title: 'Announcement'}}
      />
      <Stack.Screen
        name="StudentAnnouncementDetails"
        component={StudentAnnouncementDetails}
        options={{title: 'Announcement Details'}}
      />
      <Stack.Screen
        name="StudentTimeTable"
        component={StudentTimeTable}
        options={{title: 'Time Table'}}
      />
      <Stack.Screen
        name="AttendanceScreen"
        component={AttendanceScreen}
        options={{title: 'Attendance'}}
      />
      <Stack.Screen
        name="StudentHolidayScreen"
        component={StudentHolidayScreen}
        options={{title: 'Holidays'}}
      />
    </Stack.Navigator>
  );
};

export default StudentDashboardStack;

import React from 'react';
import {View, Text, StyleSheet, ScrollView} from 'react-native';
import {useRoute} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import {FormateDate} from '../../helper/FormateDate';

const NotificationsScreen = () => {
  const route = useRoute();

  const title = route.params?.title || 'Notification';
  const body = route.params?.body || 'No message body available.';
  const adminRemark = route.params?.adminRemark;
  const className = route?.params?.className;
  const course = route?.params?.course;
  const notificationDate = route?.params?.date;
  const lectureTime = route?.params?.lectureTime;
  const moduleName = route?.params?.module_name;
  // const 

  const stripHtmlTags = html => html.replace(/<[^>]+>/g, '').trim();

  const date = new Date();
  const formattedDate = date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Icon name="notifications-outline" size={24} color="#2b61ff" />
          <Text style={styles.title}>{title}</Text>
        </View>

        <Text style={styles.date}>{formattedDate}</Text>

        {adminRemark ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Admin Remark</Text>
            <Text style={styles.adminRemark}>{adminRemark}</Text>
          </View>
        ) : null}

          {course ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Course</Text>
            <Text style={styles.adminRemark}>{course}</Text>
          </View>
        ) : null}

        {moduleName ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Module Name</Text>
            <Text style={styles.adminRemark}>{moduleName}</Text>
          </View>
        ) : null}

        {className ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Class</Text>
            <Text style={styles.adminRemark}>{className}</Text>
          </View>
        ) : null}

        {lectureTime ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Time</Text>
            <Text style={styles.adminRemark}>{lectureTime}</Text>
          </View>
        ) : null}


        {notificationDate ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Date</Text>
            <Text style={styles.adminRemark}>{notificationDate}</Text>
          </View>
        ) : null}


        {body ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Message</Text>
            <Text style={styles.body}>{stripHtmlTags(body)}</Text>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f4f9',
  },
  card: {
    backgroundColor: '#fff',
    margin: 20,
    borderRadius: 16,
    padding: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: {width: 0, height: 4},
    shadowRadius: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  date: {
    fontSize: 13,
    color: '#6e6e6e',
    marginBottom: 20,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2b61ff',
    marginBottom: 6,
  },
  body: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
  },
  adminRemark: {
    fontSize: 15,
    color: '#444',
    lineHeight: 22,
  },
});

export default NotificationsScreen;

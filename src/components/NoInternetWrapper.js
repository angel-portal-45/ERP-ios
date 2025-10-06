/* eslint-disable react-native/no-inline-styles */
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, ActivityIndicator } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import LottieView from 'lottie-react-native';

const NoInternetWrapper = ({ children }) => {
  const [isOnline, setIsOnline] = useState(true);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkNetwork = async () => {
      const state = await NetInfo.fetch();
      // console.log('state', state);
      setIsOnline(state.isConnected && state.isInternetReachable);
      setChecking(false);
    };

    checkNetwork();

    const unsubscribe = NetInfo.addEventListener(state => {
      // console.log('state unsubscribe', state);
      setIsOnline(state.isConnected && state.isInternetReachable);
    });

    return () => unsubscribe();
  }, []);

  if (checking) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#666" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {children}

      {/* Modal for No Internet */}
      <Modal visible={!isOnline} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.box}>
            {/* Lottie Animation */}
            <LottieView
              source={require('../../assets/Img/wifi_new.json')}
              autoPlay
              loop
              style={styles.lottie}
            />
            <Text style={styles.title}>No Internet Connection</Text>
            <Text style={styles.message}>
              Please check your connection and try again.
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  box: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    width: '80%',
  },
  lottie: {
    width: 150,
    height: 150,
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#d32f2f',
    marginBottom: 10,
  },
  message: {
    fontSize: 14,
    color: '#555',
    textAlign: 'center',
  },
});

export default NoInternetWrapper;

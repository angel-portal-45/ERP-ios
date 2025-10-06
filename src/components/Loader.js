// components/Loader.js
import React from 'react';
import {View, ActivityIndicator, StyleSheet, Dimensions} from 'react-native';

const Loader = () => {
  return (
    <View style={styles.overlay}>
      <ActivityIndicator size="large" color="#1E90FF" />
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: Dimensions.get('window').height,
    width: Dimensions.get('window').width,
    backgroundColor: 'rgba(255, 255, 255, 0.6)', 
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
});

export default Loader;

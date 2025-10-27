import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

export default function HeaderTitle() {
  return (
  <View style={styles.container}>
  <Image
    source={require('@/assets/images/logo.png')}
    style={styles.logo}
    resizeMode="contain"
  />
  <Text style={styles.title}>FlashFit</Text>
</View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logo: {
    width: 28,
    height: 28,
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
});


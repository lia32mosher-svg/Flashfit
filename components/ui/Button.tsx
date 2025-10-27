import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';

interface ButtonProps {
  title: string;
  onPress?: () => void;
  disabled?: boolean;
  variant?: 'solid' | 'ghost';
}

export default function Button({ title, onPress, disabled, variant = 'solid' }: ButtonProps) {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        variant === 'ghost' ? styles.ghost : styles.solid,
        disabled && { opacity: 0.5 },
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
    >
      <Text style={[styles.text, variant === 'ghost' && styles.ghostText]}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 5,
  },
  solid: {
    backgroundColor: '#FFD60A',
  },
  ghost: {
    borderWidth: 1.5,
    borderColor: '#FFD60A',
    backgroundColor: 'transparent',
  },
  text: {
    color: '#000',
    fontWeight: '700',
    fontSize: 16,
  },
  ghostText: {
    color: '#FFD60A',
  },
});

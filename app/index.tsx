import Celebration, { CelebrationHandle } from '@/components/Celebration';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import * as Notifications from 'expo-notifications';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';

export default function HomeScreen() {
  const [exercise, setExercise] = useState<string>('Bodyweight Squats: 14 reps');
  const [notifTime, setNotifTime] = useState<string>('—');
  const [streak, setStreak] = useState<number>(1);
  const [doneToday, setDoneToday] = useState<boolean>(false);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const celebrateRef = useRef<CelebrationHandle>(null);

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: 800, useNativeDriver: false }).start();
    loadNotifTime();
  }, []);

  const barWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const loadNotifTime = async () => {
    try {
      const stored = await AsyncStorage.getItem('ff_notif_time');
      if (stored) setNotifTime(stored);
    } catch (e) {
      console.log('Error loading notification time', e);
    }
  };

  const enableDailyReminder = async () => {
    const perm = await Notifications.getPermissionsAsync();
    if (perm.status !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      if (req.status !== 'granted') return;
    }

    const trigger = new Date();
    trigger.setMinutes(trigger.getMinutes() + 1); // For testing: 1 minute later

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "FlashFit Challenge 🏋️",
        body: "Your daily challenge has arrived!",
      },
      trigger,
    });

    const timeString = trigger.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setNotifTime(timeString);
    await AsyncStorage.setItem('ff_notif_time', timeString);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const reshuffleReminderToday = async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    enableDailyReminder();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const disableDailyReminder = async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await AsyncStorage.removeItem('ff_notif_time');
    setNotifTime('—');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const markDone = async () => {
    setDoneToday(true);
    setStreak((prev) => prev + 1);

    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      celebrateRef.current?.blast();
    } catch (e) {
      console.log('Haptics error', e);
    }

    // If you save streaks to storage, do it here
    await AsyncStorage.setItem('ff_last_done', new Date().toISOString());
  };

  return (
    <View style={styles.screen}>
      <LinearGradient colors={['#0E1525', '#0E1525']} style={styles.headerPad} />

      <View style={styles.row}>
        <Image
          source={avatarUri ? { uri: avatarUri } : require('@/assets/images/logo.png')}
          style={styles.avatar}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>Lia the Lobster</Text>
          <Text style={styles.subtle}>Day {streak} 🔥</Text>
        </View>
      </View>

      <Card style={{ marginTop: spacing.lg }}>
        <Text style={styles.sectionLabel}>Today&apos;s Challenge</Text>
        <Text style={styles.challenge}>{exercise}</Text>

        <View style={styles.progressWrap}>
          <Animated.View style={[styles.progressFill, { width: barWidth }]} />
        </View>
      </Card>

      <View style={{ height: spacing.lg }} />

      <Button
        title={doneToday ? 'Completed ✅' : 'Done for Today'}
        onPress={markDone}
        disabled={doneToday}
      />
      <View style={{ height: spacing.sm }} />
      <Button title="Enable Daily Reminder" onPress={enableDailyReminder} />
      <View style={{ height: spacing.sm }} />
      <Button title="Reshuffle Today’s Reminder" variant="ghost" onPress={reshuffleReminderToday} />
      <View style={{ height: spacing.sm }} />
      <Button title="Disable Daily Reminder" variant="ghost" onPress={disableDailyReminder} />

      <Text style={styles.scheduled}>Scheduled time: {notifTime}</Text>

      <Celebration ref={celebrateRef} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: spacing.xl,
    paddingTop: spacing.lg,
    gap: spacing.sm,
  },
  headerPad: { height: 4, borderRadius: radius.pill },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  avatar: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: colors.accent },
  name: { color: colors.text, fontWeight: '800', fontSize: fonts.h1 },
  subtle: { color: colors.subtext, marginTop: 2, fontSize: fonts.small },

  sectionLabel: { color: colors.accent, fontWeight: '800', fontSize: fonts.h2, marginBottom: spacing.sm },
  challenge: { color: colors.text, fontWeight: '900', fontSize: 28, marginBottom: spacing.md },

  progressWrap: {
    height: 20,
    backgroundColor: '#0B1324',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.outline,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.accent },
  scheduled: { textAlign: 'center', color: colors.subtext, marginTop: spacing.md, fontSize: fonts.body },
});

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, Image, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// --- Notification handler ---
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// --- Exercises ---
type Exercise = { name: string; type: 'reps' | 'time'; min: number; max: number };
const EXERCISES: Exercise[] = [
  { name: 'Bodyweight Squats', type: 'reps', min: 10, max: 25 },
  { name: 'Knee Push-ups', type: 'reps', min: 6, max: 20 },
  { name: 'Plank Hold', type: 'time', min: 20, max: 45 },
  { name: 'Jumping Jacks', type: 'time', min: 20, max: 40 },
  { name: 'Lunges', type: 'reps', min: 10, max: 20 },
  { name: 'High Knees', type: 'time', min: 15, max: 30 },
  { name: 'Wall Sit', type: 'time', min: 20, max: 40 },
  { name: 'Burpees', type: 'reps', min: 6, max: 15 },
];

// --- Helper functions ---
function randomExercise() {
  const ex = EXERCISES[Math.floor(Math.random() * EXERCISES.length)];
  const value = Math.floor(Math.random() * (ex.max - ex.min + 1)) + ex.min;
  return `${ex.name}: ${value} ${ex.type === 'time' ? 'sec' : 'reps'}`;
}

function randomDailyTime() {
  const hour = Math.floor(Math.random() * 12) + 8; // 8am–8pm
  const minute = Math.floor(Math.random() * 60);
  return { hour, minute };
}

function prettyTime(t: any) {
  if (!t) return '—';
  const h = t.hour % 12 || 12;
  const m = t.minute.toString().padStart(2, '0');
  const ampm = t.hour >= 12 ? 'PM' : 'AM';
  return `${h}:${m} ${ampm}`;
}

// --- Main screen ---
export default function HomeScreen() {
  const [challenge, setChallenge] = useState('');
  const [streak, setStreak] = useState(0);
  const [doneToday, setDoneToday] = useState(false);
  const [notiTime, setNotiTime] = useState<any>(null);

  const [username, setUsername] = useState('');
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [userEmoji, setUserEmoji] = useState('⚡');

  const fade = useRef(new Animated.Value(1)).current;

  function animateChallenge() {
    fade.setValue(0);
    Animated.timing(fade, {
      toValue: 1,
      duration: 350,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }

  async function loadOrRotateChallenge() {
    const today = new Date().toDateString();

    const savedDate = await AsyncStorage.getItem('ff_challenge_date');
    const savedChallenge = await AsyncStorage.getItem('ff_challenge');
    const lastComplete = await AsyncStorage.getItem('ff_last_complete');
    const streakVal = await AsyncStorage.getItem('ff_streak');
    const t = await AsyncStorage.getItem('ff_notif_time');

    if (streakVal) setStreak(Number(streakVal));
    if (t) setNotiTime(JSON.parse(t));
    setDoneToday(lastComplete === today);

    if (savedDate === today && savedChallenge) {
      setChallenge(savedChallenge);
      return;
    }

    const ch = randomExercise();
    await AsyncStorage.setItem('ff_challenge', ch);
    await AsyncStorage.setItem('ff_challenge_date', today);
    setChallenge(ch);
    animateChallenge();
  }

  // Load profile + challenge on mount
  useEffect(() => {
    loadOrRotateChallenge();
    (async () => {
      const n = await AsyncStorage.getItem('ff_username');
      const e = await AsyncStorage.getItem('ff_avatar');
      const p = await AsyncStorage.getItem('ff_avatar_uri');
      if (n) setUsername(n);
      if (e) setUserEmoji(e);
      if (p) setUserPhoto(p);
    })();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        loadOrRotateChallenge();
      }
    });
    return () => sub.remove();
  }, []);

  // --- Complete today's challenge ---
  async function markDone() {
    const today = new Date().toDateString();
    const last = await AsyncStorage.getItem('ff_last_complete');

    let s = streak;
    if (last) {
      const d1 = new Date(last);
      const d2 = new Date(today);
      const diffDays = Math.round((Number(d2) - Number(d1)) / (1000 * 60 * 60 * 24));
      s = diffDays === 1 ? s + 1 : (last === today ? s : 1);
    } else {
      s = 1;
    }

    await AsyncStorage.setItem('ff_streak', String(s));
    await AsyncStorage.setItem('ff_last_complete', today);

    const bestRaw = await AsyncStorage.getItem('ff_best_streak');
    const best = bestRaw ? Number(bestRaw) : 0;
    if (s > best) {
      await AsyncStorage.setItem('ff_best_streak', String(s));
    }

    setStreak(s);
    setDoneToday(true);
  }

  // --- Notifications ---
  async function enableDailyReminder() {
    const perm = await Notifications.getPermissionsAsync();
    let status = perm.status;
    if (status !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== 'granted') {
      alert('Notifications are disabled. Enable them in settings.');
      return;
    }

    await Notifications.cancelAllScheduledNotificationsAsync();

    const t = randomDailyTime();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '⚡ FlashFit time!',
        body: "Open the app to see today's challenge.",
        sound: 'default',
      },
      trigger: { hour: t.hour, minute: t.minute, repeats: true },
    });

    await AsyncStorage.setItem('ff_notif_time', JSON.stringify(t));
    setNotiTime(t);
    alert(`Reminder set for ${prettyTime(t)}!`);
  }

  async function reshuffleReminderToday() {
    const perm = await Notifications.getPermissionsAsync();
    if (perm.status !== 'granted') {
      alert('Enable notifications first.');
      return;
    }

    await Notifications.cancelAllScheduledNotificationsAsync();

    const t = randomDailyTime();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '⚡ FlashFit time!',
        body: "Open the app to see today's challenge.",
        sound: 'default',
      },
      trigger: { hour: t.hour, minute: t.minute, repeats: true },
    });

    await AsyncStorage.setItem('ff_notif_time', JSON.stringify(t));
    setNotiTime(t);
    alert(`New time set: ${prettyTime(t)}`);
  }

  async function disableDailyReminder() {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await AsyncStorage.removeItem('ff_notif_time');
    setNotiTime(null);
    alert('Daily reminder disabled.');
  }

  const pressableStyle = (base: any) => ({ pressed }: { pressed: boolean }) => [
    base,
    pressed && { opacity: 0.92, transform: [{ scale: 0.98 }] },
  ];

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" />

      {/* Profile header */}
      <View style={styles.profileHeader}>
        {userPhoto ? (
          <Image source={{ uri: userPhoto }} style={styles.profilePic} />
        ) : (
          <Text style={styles.profileEmoji}>{userEmoji}</Text>
        )}
        <View style={{ marginLeft: 10 }}>
          <Text style={styles.profileName}>{username || 'Guest'}</Text>
          <Text style={styles.profileStreak}>Day {streak || 0} 🔥</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Today's Challenge</Text>
        <Animated.Text style={[styles.challenge, { opacity: fade }]}>
          {challenge}
        </Animated.Text>

        <Pressable
          style={pressableStyle([styles.btn, doneToday ? styles.disabled : styles.primary])}
          onPress={markDone}
          disabled={doneToday}>
          <Text style={styles.btnPrimaryText}>
            {doneToday ? 'Done for Today' : 'Done'}
          </Text>
        </Pressable>
      </View>

      {/* Notifications area */}
      <View style={{ marginTop: 14, gap: 10 }}>
        <Pressable style={pressableStyle([styles.btn, styles.ghost])} onPress={enableDailyReminder}>
          <Text style={styles.btnGhostText}>Enable Daily Reminder</Text>
        </Pressable>

        <Pressable style={pressableStyle([styles.btn, styles.ghost])} onPress={reshuffleReminderToday}>
          <Text style={styles.btnGhostText}>Reshuffle today’s reminder</Text>
        </Pressable>

        <Pressable style={pressableStyle([styles.btn, styles.ghost])} onPress={disableDailyReminder}>
          <Text style={styles.btnGhostText}>Disable Daily Reminder</Text>
        </Pressable>

        <Text style={{ textAlign: 'center', color: '#FFFFFF' }}>
          Scheduled time: {prettyTime(notiTime)}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0D1117', paddingHorizontal: 20, paddingTop: 8 },

  profileHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  profilePic: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: '#FFD300' },
  profileEmoji: { fontSize: 42 },
  profileName: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  profileStreak: { color: '#FFD300', fontSize: 14, fontWeight: '600' },

  card: {
    backgroundColor: '#1C1F26',
    borderRadius: 18,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  title: { fontSize: 16, color: '#FFD300', fontWeight: '700', marginBottom: 10 },
  challenge: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', marginBottom: 12 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  primary: { backgroundColor: '#FFD300' },
  disabled: { backgroundColor: '#e5e7eb' },
  ghost: {
    backgroundColor: '#1C1F26',
    borderWidth: 1,
    borderColor: '#FFD300',
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: 14,
  },
  btnPrimaryText: { color: '#0D1117', fontWeight: '800' },
  btnGhostText: { color: '#FFD300', fontWeight: '700', fontSize: 16, textAlign: 'center' },
});

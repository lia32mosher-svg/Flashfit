import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Image,
    Keyboard,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

const COLORS = {
  bg: '#0b0f19',
  card: '#1b2233',
  text: '#ffffff',
  sub: '#94a3b8',
  accent: '#FFD600',
  placeholder: '#888',
  button: '#FFD600',
  buttonText: '#0b0f19',
  border: '#2c323a',
};

const AVATARS = ['⚡', '💪', '🔥', '🏃‍♀️', '🏋️‍♂️', '🧘‍♀️', '🚴‍♂️', '🥇', '⭐', '🏆', '🌟', '🥊', '🤸‍♀️'];

export default function ProfileScreen() {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('⚡');          // emoji fallback
  const [photoUri, setPhotoUri] = useState<string | null>(null); // user photo
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [justSaved, setJustSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(true);

  useEffect(() => {
    (async () => {
      // load saved profile
      const n = await AsyncStorage.getItem('ff_username');
      const a = await AsyncStorage.getItem('ff_avatar');
      const p = await AsyncStorage.getItem('ff_avatar_uri');
      const s = await AsyncStorage.getItem('ff_streak');
      const b = await AsyncStorage.getItem('ff_best_streak') || await AsyncStorage.getItem('ff_best'); // backward compat
      if (n) {
        setName(n);
        setIsEditing(false); // if profile exists, default to view mode
      }
      if (a) setAvatar(a);
      if (p) setPhotoUri(p);
      if (s) setStreak(Number(s));
      if (b) setBestStreak(Number(b));
    })();
  }, []);

  function enterEditMode() {
    setIsEditing(true);
  }

  async function saveProfile() {
    const n = name.trim();
    if (!n) {
      Alert.alert('Add a name', 'Please enter a display name.');
      return;
    }
    await AsyncStorage.setItem('ff_username', n);
    await AsyncStorage.setItem('ff_avatar', avatar);
    if (photoUri) {
      await AsyncStorage.setItem('ff_avatar_uri', photoUri);
    } else {
      await AsyncStorage.removeItem('ff_avatar_uri');
    }

    Keyboard.dismiss();
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1000);
    setIsEditing(false);
  }

  async function resetStreak() {
    await AsyncStorage.multiRemove(['ff_streak', 'ff_best_streak', 'ff_best']);
    setStreak(0);
    setBestStreak(0);
  }

  // Pick an image from the library
  async function pickImage() {
    // Request permission gracefully
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo library access to choose a profile picture.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,      // crop UI
      aspect: [1, 1],           // 1:1 circle crop feel
      quality: 0.9,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  }

  function removePhoto() {
    setPhotoUri(null);
  }

  const pressable = (base: any) => ({ pressed }: { pressed: boolean }) => [
    base,
    pressed && { opacity: 0.92, transform: [{ scale: 0.98 }] },
  ];

  const hasPhoto = !!photoUri;

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        {/* Top bar with Ionicons gear in view mode */}
        <View style={styles.topBar}>
          <Text style={styles.header}>Profile</Text>
          {!isEditing && (
            <Pressable onPress={enterEditMode} style={{ padding: 6 }}>
              <Ionicons name="settings-outline" size={24} color={COLORS.text} />
            </Pressable>
          )}
        </View>

        {/* VIEW MODE */}
        {!isEditing ? (
          <>
            {hasPhoto ? (
              <Image source={{ uri: photoUri! }} style={styles.photo} />
            ) : (
              <Text style={styles.bigEmoji}>{avatar}</Text>
            )}
            <Text style={styles.profileName}>{name}</Text>
          </>
        ) : (
          /* EDIT MODE */
          <>
            {/* Photo + controls */}
            <View style={styles.photoRow}>
              {hasPhoto ? (
                <Image source={{ uri: photoUri! }} style={styles.photo} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Ionicons name="person-circle-outline" size={64} color={COLORS.sub} />
                </View>
              )}
              <View style={{ gap: 8 }}>
                <Pressable style={pressable([styles.btn, styles.primary])} onPress={pickImage}>
                  <Text style={styles.btnTextDark}>{hasPhoto ? 'Change Photo' : 'Upload Photo'}</Text>
                </Pressable>
                {hasPhoto && (
                  <Pressable style={pressable([styles.btn, styles.ghost])} onPress={removePhoto}>
                    <Text style={styles.btnTextAccent}>Remove Photo</Text>
                  </Pressable>
                )}
              </View>
            </View>

            {/* Name */}
            <Text style={[styles.label, { marginTop: 16 }]}>Display name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={COLORS.placeholder}
            />

            {/* Emoji fallback picker */}
            <Text style={[styles.label, { marginTop: 16 }]}>Pick an avatar (emoji)</Text>
            <View style={styles.avatarGrid}>
              {AVATARS.map((a) => (
                <Pressable
                  key={a}
                  style={[
                    styles.avatarOption,
                    avatar === a && styles.avatarSelected,
                  ]}
                  onPress={() => setAvatar(a)}
                >
                  <Text style={styles.avatar}>{a}</Text>
                </Pressable>
              ))}
            </View>

            <Pressable style={pressable([styles.btn, styles.primary])} onPress={saveProfile}>
              <Text style={styles.btnTextDark}>Save Profile</Text>
            </Pressable>
            {justSaved && <Text style={styles.saved}>Saved ✓</Text>}
          </>
        )}
      </View>

      {/* Streaks card */}
      <View style={styles.card}>
        <Text style={styles.label}>Your streaks</Text>
        <View style={styles.streakBox}>
          <View style={styles.streakItem}>
            <Text style={styles.streakNumber}>{streak}</Text>
            <Text style={styles.streakLabel}>Current</Text>
          </View>
          <View style={styles.streakItem}>
            <Text style={styles.streakNumber}>{bestStreak}</Text>
            <Text style={styles.streakLabel}>Best</Text>
          </View>
        </View>

        <Pressable style={pressable([styles.btn, styles.ghost])} onPress={resetStreak}>
          <Text style={styles.btnTextAccent}>(Dev) Reset streak & challenge</Text>
        </Pressable>
      </View>
    </View>
  );
}

const PHOTO_SIZE = 96;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg, padding: 20 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  header: { color: COLORS.text, fontSize: 28, fontWeight: '800' },
  bigEmoji: { fontSize: 56, textAlign: 'center', marginVertical: 8 },
  profileName: { color: COLORS.text, textAlign: 'center', fontSize: 22, fontWeight: '800', marginTop: 6 },

  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12, marginBottom: 8 },
  photo: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    borderRadius: PHOTO_SIZE / 2,
    borderWidth: 2,
    borderColor: COLORS.accent,
    backgroundColor: '#111727',
  },
  photoPlaceholder: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    borderRadius: PHOTO_SIZE / 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#111727',
    alignItems: 'center',
    justifyContent: 'center',
  },

  label: { color: COLORS.accent, fontWeight: '700', fontSize: 16, marginBottom: 6 },
  input: {
    backgroundColor: '#111727',
    borderRadius: 12,
    padding: 10,
    color: COLORS.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 10, marginBottom: 14 },
  avatarOption: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, backgroundColor: '#111727', borderWidth: 1, borderColor: COLORS.border },
  avatarSelected: { backgroundColor: '#181c22', borderColor: COLORS.accent },
  avatar: { fontSize: 26, textAlign: 'center', color: COLORS.text },

  btn: { paddingVertical: 12, borderRadius: 14, alignItems: 'center' },
  primary: { backgroundColor: COLORS.button },
  ghost: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.accent },

  btnTextDark: { color: COLORS.buttonText, fontWeight: '800', fontSize: 16 },
  btnTextAccent: { color: COLORS.accent, fontWeight: '800' },

  saved: { color: COLORS.accent, textAlign: 'center', marginTop: 8, fontWeight: '800' },

  streakBox: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 14 },
  streakItem: { alignItems: 'center' },
  streakNumber: { color: COLORS.text, fontSize: 28, fontWeight: '800' },
  streakLabel: { color: COLORS.sub, fontSize: 14 },
});

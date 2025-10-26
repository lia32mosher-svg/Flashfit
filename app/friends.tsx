// app/friends.tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Linking from 'expo-linking';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';

const COLORS = {
  bg: '#0b0f19',
  card: '#1b2233',
  text: '#ffffff',
  accent: '#FFD600',
  sub: '#94a3b8',
};

type Friend = { username: string; streak: number };
type FriendRequest = { username: string };
type RecommendedFriend = { username: string };

export default function FriendsScreen() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [newFriend, setNewFriend] = useState('');
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [recommended, setRecommended] = useState<RecommendedFriend[]>([]);
  const [inviteModal, setInviteModal] = useState(false);
  const [scanModal, setScanModal] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [myUsername, setMyUsername] = useState('');

  useEffect(() => {
    (async () => {
      const f = await AsyncStorage.getItem('ff_friends');
      const r = await AsyncStorage.getItem('ff_requests');
      const rec = await AsyncStorage.getItem('ff_recommended');
      const n = await AsyncStorage.getItem('ff_username');
      if (f) setFriends(JSON.parse(f));
      if (r) setRequests(JSON.parse(r));
      if (n) setMyUsername(n);

      if (rec) {
        setRecommended(JSON.parse(rec));
      } else {
        const fake: RecommendedFriend[] = [
          { username: 'fitgirl22' },
          { username: 'pushupking' },
          { username: 'marathonmike' },
          { username: 'jumpqueen' },
        ];
        setRecommended(fake);
        await AsyncStorage.setItem('ff_recommended', JSON.stringify(fake));
      }

      const initialUrl = await Linking.getInitialURL();
      if (initialUrl) handleIncomingLink({ url: initialUrl });
    })();

    const sub = Linking.addEventListener('url', handleIncomingLink);
    return () => sub.remove();
  }, []);

  function randomStreak() {
    return Math.floor(Math.random() * 45) + 1;
  }
  async function saveFriends(list: Friend[]) {
    setFriends(list);
    await AsyncStorage.setItem('ff_friends', JSON.stringify(list));
  }
  async function saveRequests(list: FriendRequest[]) {
    setRequests(list);
    await AsyncStorage.setItem('ff_requests', JSON.stringify(list));
  }

  function addFriendManually() {
    const n = newFriend.trim();
    if (!n) return;
    if (friends.find((f) => f.username === n)) {
      Alert.alert('Already added', `${n} is already your friend`);
      return;
    }
    saveFriends([...friends, { username: n, streak: randomStreak() }]);
    setNewFriend('');
  }
  function removeFriend(name: string) {
    saveFriends(friends.filter((f) => f.username !== name));
  }

  function acceptRequest(req: FriendRequest) {
    saveFriends([...friends, { username: req.username, streak: randomStreak() }]);
    saveRequests(requests.filter((r) => r.username !== req.username));
  }
  function rejectRequest(req: FriendRequest) {
    saveRequests(requests.filter((r) => r.username !== req.username));
  }

  function addRecommendedFriend(rec: RecommendedFriend) {
    if (friends.find((f) => f.username === rec.username)) {
      Alert.alert('Already added', `${rec.username} is already your friend`);
      return;
    }
    const next = [...friends, { username: rec.username, streak: randomStreak() }];
    saveFriends(next);
    const remain = recommended.filter((r) => r.username !== rec.username);
    setRecommended(remain);
    AsyncStorage.setItem('ff_recommended', JSON.stringify(remain));
  }

  function handleIncomingLink(event: { url: string }) {
    const { path, queryParams } = Linking.parse(event.url);
    if (path === 'addfriend' && queryParams?.user) {
      const username = String(queryParams.user);
      if (friends.find((f) => f.username === username)) {
        Alert.alert('Already friends', `${username} is already on your list`);
        return;
      }
      saveFriends([...friends, { username, streak: randomStreak() }]);
      Alert.alert('🎉 Friend added!', `${username} is now your friend!`);
    }
  }
  function getInviteLink() {
    if (!myUsername) return null;
    return Linking.createURL(`addfriend?user=${encodeURIComponent(myUsername)}`);
  }

  async function openScanner() {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        Alert.alert('Camera permission needed', 'Please allow camera to scan QR codes.');
        return;
      }
    }
    setScanModal(true);
  }
  function handleScan({ data }: { data: string }) {
    setScanModal(false);
    if (data) Linking.openURL(data);
  }

  return (
    <ScrollView style={styles.screen}>
      <Text style={styles.header}>Friends</Text>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Enter friend username"
          placeholderTextColor={COLORS.sub}
          value={newFriend}
          onChangeText={setNewFriend}
          autoCapitalize="none"
        />
        <Pressable style={styles.addBtn} onPress={addFriendManually}>
          <Text style={styles.addBtnText}>Add</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Your Friends</Text>
        {friends.length === 0 ? (
          <Text style={styles.empty}>You have no friends yet</Text>
        ) : (
          friends.map((f) => (
            <View key={f.username} style={styles.friendRow}>
              <Text style={styles.friendName}>{f.username}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <Text style={styles.streak}>{f.streak}🔥</Text>
                <Pressable onPress={() => removeFriend(f.username)}>
                  <Text style={styles.removeText}>✕</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Friend Requests</Text>
        {requests.length === 0 ? (
          <Text style={styles.empty}>No pending requests</Text>
        ) : (
          requests.map((req) => (
            <View key={req.username} style={styles.friendRow}>
              <Text style={styles.friendName}>{req.username}</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable onPress={() => acceptRequest(req)}>
                  <Text style={styles.acceptText}>Accept</Text>
                </Pressable>
                <Pressable onPress={() => rejectRequest(req)}>
                  <Text style={styles.removeText}>Reject</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Recommended Friends</Text>
        {recommended.length === 0 ? (
          <Text style={styles.empty}>No recommendations right now</Text>
        ) : (
          recommended.map((rec) => (
            <View key={rec.username} style={styles.friendRow}>
              <Text style={styles.friendName}>{rec.username}</Text>
              <Pressable onPress={() => addRecommendedFriend(rec)}>
                <Text style={styles.addText}>Add</Text>
              </Pressable>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Invite Friends</Text>
        <Pressable style={styles.inviteBtn} onPress={() => setInviteModal(true)}>
          <Text style={styles.inviteText}>Generate QR / Link</Text>
        </Pressable>
        <Pressable style={styles.inviteBtn} onPress={openScanner}>
          <Text style={styles.inviteText}>Scan QR to Add Friend</Text>
        </Pressable>
      </View>

      {/* Invite Modal */}
      <Modal visible={inviteModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Your Invite QR Code</Text>
            {getInviteLink() ? (
              <>
                <QRCode value={getInviteLink()!} size={200} backgroundColor="#fff" />
                <Text style={styles.modalLink}>{getInviteLink()}</Text>
              </>
            ) : (
              <Text style={{ textAlign: 'center' }}>
                Set your display name on the Profile tab first.
              </Text>
            )}
            <Pressable style={styles.closeBtn} onPress={() => setInviteModal(false)}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Scanner Modal (expo-camera) */}
      <Modal visible={scanModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {!permission?.granted ? (
              <Text style={styles.empty}>Camera permission denied.</Text>
            ) : (
              <CameraView
                style={{ width: 300, height: 300 }}
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={({ data }) => handleScan({ data })}
              />
            )}
            <Pressable style={styles.closeBtn} onPress={() => setScanModal(false)}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg, padding: 20 },
  header: { color: COLORS.text, fontSize: 26, fontWeight: '800', marginBottom: 16 },
  card: { backgroundColor: COLORS.card, padding: 16, borderRadius: 14, marginBottom: 20 },

  inputRow: { flexDirection: 'row', marginBottom: 12 },
  input: {
    flex: 1,
    backgroundColor: '#111727',
    color: COLORS.text,
    paddingHorizontal: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  addBtn: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 8,
    marginLeft: 8,
  },
  addBtnText: { fontWeight: '800', color: '#000' },

  sectionTitle: { color: COLORS.accent, fontWeight: '700', fontSize: 18, marginBottom: 10 },

  friendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  friendName: { color: COLORS.text, fontSize: 16 },
  streak: { color: COLORS.accent, fontWeight: '800', fontSize: 16 },
  removeText: { color: COLORS.accent, fontSize: 16 },
  acceptText: { color: '#4ADE80', fontSize: 16, fontWeight: '700' },
  addText: { color: COLORS.accent, fontSize: 16, fontWeight: '700' },
  empty: { color: COLORS.sub, textAlign: 'center', paddingVertical: 8 },

  inviteBtn: {
    backgroundColor: COLORS.accent,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  inviteText: { fontWeight: '800', color: '#000' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    width: '85%',
  },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 14 },
  modalLink: { color: '#111', fontSize: 12, marginTop: 14, textAlign: 'center' },
  closeBtn: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#FFD600',
    borderRadius: 8,
  },
  closeText: { fontWeight: '800', color: '#000' },
});

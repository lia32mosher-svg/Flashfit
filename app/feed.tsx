import { StyleSheet, Text, View } from 'react-native';

export default function Feed() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>📢 Feed</Text>
      <Text style={styles.text}>Here you’ll see your friends’ completed challenges (coming soon!)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { color: 'white', fontSize: 26, fontWeight: '800', marginBottom: 12 },
  text: { color: '#94a3b8', fontSize: 16, textAlign: 'center' },
});

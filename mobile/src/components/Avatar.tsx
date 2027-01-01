import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export default function Avatar({ name, photo, size = 46 }: { name: string; photo?: string; size?: number }) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (photo) return <Image source={{ uri: photo }} style={shape} accessibilityLabel="Profile picture" />;
  return <View style={[styles.placeholder, shape]}>
    <Text style={[styles.initial, { fontSize: size * 0.4 }]}>{(name || '?').charAt(0).toUpperCase()}</Text>
  </View>;
}

const styles = StyleSheet.create({
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  initial: { color: colors.primary, fontWeight: '700' },
});

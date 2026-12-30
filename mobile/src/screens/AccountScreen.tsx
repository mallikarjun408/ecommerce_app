import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { CustomerUser } from '../auth';
import { colors } from '../theme';

type Props = { page: 'profile' | 'settings'; user: CustomerUser; onBack: () => void };

export default function AccountScreen({ page, user, onBack }: Props) {
  if (page === 'settings') {
    return <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Coming soon</Text>
        <Text style={styles.description}>Account and app settings will be available here in a future update.</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={onBack}><Text style={styles.back}>Back</Text></Pressable>
    </View>;
  }
  const fields = [
    { label: 'Name', value: user.displayName },
    { label: 'Email', value: user.email },
    { label: 'Phone', value: user.phoneNumber },
  ];
  return <View style={styles.container}>
    <Text style={styles.title}>Your profile</Text>
    <Text style={styles.description}>Account details from your sign-in provider.</Text>
    <View style={styles.card}>
      {fields.map(field => <View key={field.label} style={styles.field}>
        <Text style={styles.label}>{field.label}</Text>
        <Text selectable style={styles.value}>{field.value || 'Not provided'}</Text>
      </View>)}
    </View>
    <Pressable accessibilityRole="button" onPress={onBack}><Text style={styles.back}>Back</Text></Pressable>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { color: colors.text, fontSize: 22, fontWeight: '700' },
  description: { color: colors.muted, lineHeight: 21, marginTop: 7 },
  card: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 18, marginTop: 18 },
  cardTitle: { fontSize: 17, color: colors.text, fontWeight: '700' },
  field: { paddingVertical: 10 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  value: { color: colors.text, fontSize: 15, marginTop: 5 },
  back: { color: colors.primary, fontWeight: '600', paddingVertical: 18 },
});

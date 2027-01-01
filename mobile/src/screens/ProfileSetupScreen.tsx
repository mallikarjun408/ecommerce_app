import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import ProfileForm from '../components/ProfileForm';
import { colors } from '../theme';
import type { CustomerProfile } from '../types';

type Props = { onSave: (profile: CustomerProfile) => Promise<void>; onSignOut: () => void };

export default function ProfileSetupScreen({ onSave, onSignOut }: Props) {
  return <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
    <Text style={styles.title}>Tell us your name</Text>
    <Text style={styles.subtitle}>We use it for your account and orders. A picture is optional.</Text>
    <ProfileForm initial={{ name: '', photo: '' }} submitLabel="Continue" onSave={onSave} />
    <Pressable accessibilityRole="button" onPress={onSignOut}><Text style={styles.signOut}>Sign out</Text></Pressable>
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  title: { color: colors.text, fontSize: 25, fontWeight: '700' },
  subtitle: { color: colors.muted, marginTop: 8, marginBottom: 24, lineHeight: 21 },
  signOut: { color: colors.muted, textAlign: 'center', marginTop: 20, fontWeight: '600' },
});

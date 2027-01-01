import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { CustomerUser } from '../auth';
import Avatar from '../components/Avatar';
import ProfileForm from '../components/ProfileForm';
import { colors } from '../theme';
import type { CustomerProfile } from '../types';

type Props = {
  page: 'profile' | 'settings';
  user: CustomerUser;
  profile: CustomerProfile | null;
  onSave: (profile: CustomerProfile) => Promise<void>;
  onBack: () => void;
};

export default function AccountScreen({ page, user, profile, onSave, onBack }: Props) {
  const [editing, setEditing] = useState(false);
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
  const name = profile?.name || user.displayName || '';
  const fields = [
    { label: 'Name', value: name },
    { label: 'Email', value: user.email },
    { label: 'Phone', value: user.phoneNumber },
  ];
  return <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
    <Text style={styles.title}>Your profile</Text>
    <View style={styles.card}>
      {editing
        ? <ProfileForm initial={{ name, photo: profile?.photo ?? '' }} submitLabel="Save profile" onSave={async next => { await onSave(next); setEditing(false); }} />
        : <>
          <Avatar name={name} photo={profile?.photo} size={72} />
          {fields.map(field => <View key={field.label} style={styles.field}>
            <Text style={styles.label}>{field.label}</Text>
            <Text selectable style={styles.value}>{field.value || 'Not provided'}</Text>
          </View>)}
        </>}
    </View>
    <Pressable accessibilityRole="button" onPress={() => setEditing(!editing)}><Text style={styles.back}>{editing ? 'Cancel' : 'Edit name and picture'}</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={onBack}><Text style={styles.back}>Back</Text></Pressable>
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  title: { color: colors.text, fontSize: 22, fontWeight: '700' },
  description: { color: colors.muted, lineHeight: 21, marginTop: 7 },
  card: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 18, marginTop: 18 },
  cardTitle: { fontSize: 17, color: colors.text, fontWeight: '700' },
  field: { paddingVertical: 10 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  value: { color: colors.text, fontSize: 15, marginTop: 5 },
  back: { color: colors.primary, fontWeight: '600', paddingVertical: 18 },
});

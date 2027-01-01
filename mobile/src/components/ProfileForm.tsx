import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { canPickPhoto, pickPhoto } from '../photo';
import { colors } from '../theme';
import type { CustomerProfile } from '../types';
import Avatar from './Avatar';

type Props = { initial: CustomerProfile; submitLabel: string; onSave: (profile: CustomerProfile) => Promise<void> };

export default function ProfileForm({ initial, submitLabel, onSave }: Props) {
  const [name, setName] = useState(initial.name);
  const [photo, setPhoto] = useState(initial.photo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function choosePhoto() {
    setError(null);
    try {
      const picked = await pickPhoto();
      if (picked) setPhoto(picked);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not add the picture.');
    }
  }

  async function submit() {
    if (!name.trim()) { setError('Enter your name to continue.'); return; }
    setBusy(true);
    setError(null);
    try {
      await onSave({ name: name.trim(), photo });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save your profile.');
    } finally {
      setBusy(false);
    }
  }

  return <View>
    <View style={styles.photoRow}>
      <Avatar name={name} photo={photo} size={72} />
      {canPickPhoto && <View>
        <Pressable accessibilityRole="button" disabled={busy} onPress={choosePhoto}>
          <Text style={styles.link}>{photo ? 'Change picture' : 'Add picture (optional)'}</Text>
        </Pressable>
        {!!photo && <Pressable accessibilityRole="button" disabled={busy} onPress={() => setPhoto('')}>
          <Text style={styles.remove}>Remove picture</Text>
        </Pressable>}
      </View>}
    </View>
    <Text style={styles.label}>Your name</Text>
    <TextInput accessibilityLabel="Your name" autoComplete="name" maxLength={80} placeholder="Full name" style={styles.input} value={name} editable={!busy} onChangeText={setName} onSubmitEditing={submit} />
    {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    <Pressable accessibilityRole="button" disabled={busy} style={styles.button} onPress={submit}>
      {busy ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.buttonText}>{submitLabel}</Text>}
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  link: { color: colors.primary, fontWeight: '600', paddingVertical: 6 },
  remove: { color: colors.danger, fontSize: 13, paddingVertical: 4 },
  label: { color: colors.text, fontSize: 13, fontWeight: '600', marginTop: 18, marginBottom: 7 },
  input: { height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 9, paddingHorizontal: 12, color: colors.text, backgroundColor: colors.surface },
  error: { color: colors.danger, marginTop: 12 },
  button: { minHeight: 48, marginTop: 18, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: colors.surface, fontWeight: '700', fontSize: 15 },
});

import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { CountryCode } from 'libphonenumber-js';
import { clearPhoneVerifier, confirmPhoneCode, sendPhoneCode, signInWithGoogle } from '../auth';
import CountryCodePicker from '../components/CountryCodePicker';
import { internationalPhoneNumber } from '../phone';
import { colors } from '../theme';

export default function LoginScreen({ configurationError }: { configurationError: string | null }) {
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState<CountryCode>('US');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => clearPhoneVerifier(), []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try { await action(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Sign-in failed. Please try again.'); }
    finally { setBusy(false); }
  }

  return <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
    <Text style={styles.eyebrow}>FRESH FOOD, MADE SIMPLE</Text>
    <Text style={styles.title}>Welcome to EcommerceApp</Text>
    <Text style={styles.subtitle}>Sign in to browse, build your cart, and place an order.</Text>
    <View style={styles.card}>
      <Pressable accessibilityRole="button" disabled={busy || !!configurationError} style={[styles.button, styles.google]} onPress={() => void run(signInWithGoogle)}>
        <Text style={styles.googleText}>Continue with Google</Text>
      </Pressable>
      <Text style={styles.divider}>or sign in with your mobile number</Text>
      <Text style={styles.label}>Mobile number</Text>
      <View style={styles.phoneRow}>
        <CountryCodePicker country={country} disabled={busy || codeSent} onChange={setCountry} />
        <TextInput accessibilityLabel="Mobile number" autoComplete="tel" keyboardType="phone-pad" placeholder="Phone number" style={[styles.input, styles.phoneInput]} value={phone} editable={!busy && !codeSent} onChangeText={setPhone} />
      </View>
      {codeSent && <>
        <Text style={styles.label}>Verification code</Text>
        <TextInput accessibilityLabel="Verification code" keyboardType="number-pad" placeholder="Enter SMS code" style={styles.input} value={code} editable={!busy} onChangeText={setCode} />
      </>}
      <View nativeID="recaptcha-container" />
      <Pressable accessibilityRole="button" disabled={busy || !!configurationError} style={[styles.button, (busy || !!configurationError) && styles.disabled]} onPress={() => void run(async () => {
        if (codeSent) await confirmPhoneCode(code.trim());
        else {
          await sendPhoneCode(internationalPhoneNumber(phone, country));
          setCodeSent(true);
        }
      })}>
        {busy ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.buttonText}>{codeSent ? 'Verify and sign in' : 'Send verification code'}</Text>}
      </Pressable>
      {codeSent && <Pressable accessibilityRole="button" disabled={busy} onPress={() => { clearPhoneVerifier(); setCodeSent(false); setCode(''); setError(null); }}><Text style={styles.link}>Use a different number</Text></Pressable>}
      {(configurationError || error) && <Text accessibilityRole="alert" style={styles.error}>{configurationError || error}</Text>}
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  eyebrow: { color: colors.primary, fontWeight: '700', fontSize: 11, letterSpacing: 1 },
  title: { color: colors.text, fontSize: 27, fontWeight: '700', marginTop: 10 },
  subtitle: { color: colors.muted, fontSize: 15, marginTop: 8, lineHeight: 22 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, marginTop: 24, borderWidth: 1, borderColor: colors.border },
  label: { color: colors.text, fontSize: 13, fontWeight: '600', marginBottom: 7, marginTop: 12 },
  input: { height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 9, paddingHorizontal: 12, color: colors.text },
  phoneRow: { flexDirection: 'row', gap: 8 },
  phoneInput: { flex: 1, minWidth: 0 },
  button: { minHeight: 48, marginTop: 16, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: colors.surface, fontWeight: '700', fontSize: 15 },
  google: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginTop: 0 },
  googleText: { color: colors.text, fontWeight: '700', fontSize: 15 },
  divider: { color: colors.muted, textAlign: 'center', fontSize: 13, marginVertical: 12 },
  disabled: { opacity: 0.5 },
  link: { color: colors.primary, textAlign: 'center', marginTop: 15, fontWeight: '600' },
  error: { color: colors.danger, marginTop: 14, lineHeight: 20 },
});

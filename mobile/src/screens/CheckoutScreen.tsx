import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { OrderError, submitOrder, type DeliveryAddress, type OrderConfirmation, type OrderSubmission } from '../api';
import type { CustomerUser } from '../auth';
import { cartTotal, type Cart } from '../cart';
import { clearPendingOrder, newSubmissionId, readPendingOrder, savePendingOrder } from '../pending-order';
import { colors, formatPrice } from '../theme';

const fields: { key: keyof DeliveryAddress; label: string }[] = [
  { key: 'recipientName', label: 'Recipient name' }, { key: 'phone', label: 'Contact phone' },
  { key: 'street', label: 'Street address' }, { key: 'city', label: 'City' },
  { key: 'state', label: 'State / region' }, { key: 'postalCode', label: 'Postal code' },
  { key: 'country', label: 'Country' },
];

type Props = {
  user: CustomerUser; cart: Cart; onBack: () => void;
  onConfirmed: (confirmation: OrderConfirmation) => void;
};

export default function CheckoutScreen({ user, cart, onBack, onConfirmed }: Props) {
  const [address, setAddress] = useState<DeliveryAddress>({
    recipientName: '', phone: user.phoneNumber ?? '', street: '', city: '', state: '', postalCode: '', country: '',
  });
  const [saved] = useState(() => {
    try { return { pending: readPendingOrder(user.uid), error: null }; }
    catch { return { pending: null, error: 'The saved order attempt cannot be read. Contact the store before placing another order.' }; }
  });
  const [pending, setPending] = useState<OrderSubmission | null>(saved.pending);
  const [busy, setBusy] = useState(false);
  const [canDiscard, setCanDiscard] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      let order = pending;
      if (!order) {
        if (fields.some(field => !address[field.key].trim())) throw new Error('Complete every delivery field.');
        if (!Object.keys(cart).length) throw new Error('Your cart is empty.');
        order = {
          submissionId: newSubmissionId(), address,
          items: Object.values(cart).map(item => ({ productId: item.product._id, quantity: item.quantity })),
        };
        savePendingOrder(user.uid, order);
        setPending(order);
      }
      const confirmation = await submitOrder(user, order);
      onConfirmed(confirmation);
    } catch (cause) {
      setCanDiscard(cause instanceof OrderError && (cause.status === 400 || cause.status === 409));
      setError(cause instanceof Error ? cause.message : 'Could not submit the order.');
    } finally { setBusy(false); }
  }

  return <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
    <Text style={styles.title}>{pending ? 'Confirm your previous submission' : 'Delivery details'}</Text>
    {pending ? <Text style={styles.description}>An earlier submission needs confirmation. Retry it before placing another order; the same order number will be returned if it was already saved.</Text> : <>
      <Text style={styles.description}>Payment is not collected yet. No tax or delivery charges are applied.</Text>
      {fields.map(field => <View key={field.key}>
        <Text style={styles.label}>{field.label}</Text>
        <TextInput accessibilityLabel={field.label} style={styles.input} value={address[field.key]} editable={!busy} onChangeText={value => setAddress(current => ({ ...current, [field.key]: value }))} />
      </View>)}
      <Text style={styles.total}>Estimated total: {formatPrice(cartTotal(cart))}</Text>
      <Text style={styles.description}>Final price and availability are checked when the order is submitted.</Text>
    </>}
    {(saved.error || error) && <Text accessibilityRole="alert" style={styles.error}>{saved.error || error}</Text>}
    <Pressable accessibilityRole="button" disabled={busy || !!saved.error} style={[styles.button, (busy || !!saved.error) && styles.disabled]} onPress={() => void submit()}>
      {busy ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.buttonText}>{pending ? 'Retry order submission' : 'Submit order'}</Text>}
    </Pressable>
    {canDiscard && pending && <Pressable accessibilityRole="button" disabled={busy} onPress={() => {
      try { clearPendingOrder(user.uid); setPending(null); setCanDiscard(false); setError(null); }
      catch { setError('Could not clear the failed order attempt.'); }
    }}><Text style={styles.link}>Edit this rejected order</Text></Pressable>}
    <Pressable accessibilityRole="button" disabled={busy} onPress={onBack}><Text style={styles.link}>Back to cart</Text></Pressable>
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 36 },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  description: { color: colors.muted, lineHeight: 20, marginTop: 8 },
  label: { color: colors.text, fontSize: 13, fontWeight: '600', marginTop: 14, marginBottom: 6 },
  input: { height: 46, borderColor: colors.border, borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, backgroundColor: colors.surface, color: colors.text },
  total: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 20 },
  button: { minHeight: 48, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  buttonText: { color: colors.surface, fontWeight: '700', fontSize: 15 },
  disabled: { opacity: 0.5 },
  link: { textAlign: 'center', color: colors.primary, fontWeight: '600', padding: 16 },
  error: { color: colors.danger, marginTop: 14, lineHeight: 20 },
});

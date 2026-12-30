import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { loadDeliveryAddress, OrderError, saveDeliveryAddress, submitOrder, type DeliveryAddress, type OrderConfirmation, type OrderSubmission } from '../api';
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

function emptyAddress(phone: string | null): DeliveryAddress {
  return { recipientName: '', phone: phone ?? '', street: '', city: '', state: '', postalCode: '', country: '' };
}

export default function CheckoutScreen({ user, cart, onBack, onConfirmed }: Props) {
  const [address, setAddress] = useState<DeliveryAddress>(() => emptyAddress(user.phoneNumber));
  const [saved] = useState(() => {
    try { return { pending: readPendingOrder(user.uid), error: null }; }
    catch { return { pending: null, error: 'The saved order attempt cannot be read. Contact the store before placing another order.' }; }
  });
  const [pending, setPending] = useState<OrderSubmission | null>(saved.pending);
  const [savedAddress, setSavedAddress] = useState<DeliveryAddress | null>(null);
  const [addressLoading, setAddressLoading] = useState(!saved.pending && !saved.error);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [reviewing, setReviewing] = useState(false);
  const [saveForFuture, setSaveForFuture] = useState(true);
  const [busy, setBusy] = useState(false);
  const [canDiscard, setCanDiscard] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);
  const submitting = useRef(false);
  const keepAddress = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (pending || saved.error) return;
    let active = true;
    setAddressLoading(true);
    setAddressError(null);
    void loadDeliveryAddress(user).then(value => {
      if (!active) return;
      setSavedAddress(value);
      if (value && !keepAddress.current) setAddress(value);
      keepAddress.current = false;
    }).catch(cause => {
      if (active) setAddressError(cause instanceof Error ? cause.message : 'Could not load your saved address.');
    }).finally(() => {
      if (active) setAddressLoading(false);
    });
    return () => { active = false; };
  }, [user, pending, saved.error, loadAttempt]);

  function review() {
    setError(null);
    if (fields.some(field => !address[field.key].trim() || address[field.key].trim().length > 120)) {
      setError('Complete every delivery field (up to 120 characters each).');
    } else if (!Object.keys(cart).length) {
      setError('Your cart is empty.');
    } else {
      setReviewing(true);
    }
  }

  async function submit() {
    if (submitting.current) return;
    submitting.current = true;
    setError(null);
    setBusy(true);
    try {
      let order = pending;
      if (!order) {
        if (saveForFuture) {
          await saveDeliveryAddress(user, address);
          if (!mounted.current) return;
        }
        order = {
          submissionId: newSubmissionId(), address,
          items: Object.values(cart).map(item => ({ productId: item.product._id, quantity: item.quantity })),
        };
        savePendingOrder(user.uid, order);
        setPending(order);
      }
      const confirmation = await submitOrder(user, order);
      if (mounted.current) onConfirmed(confirmation);
    } catch (cause) {
      if (!mounted.current) return;
      setCanDiscard(cause instanceof OrderError && (cause.status === 400 || cause.status === 409));
      setError(cause instanceof Error ? cause.message : 'Could not submit the order.');
    } finally {
      submitting.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  const displayedAddress = pending?.address ?? address;
  return <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
    <Text style={styles.title}>{pending ? 'Confirm your previous submission' : reviewing ? 'Review your order' : 'Delivery details'}</Text>
    {pending ? <Text style={styles.description}>An earlier submission needs confirmation. Retry it before placing another order; the same order number will be returned if it was already saved.</Text>
      : <Text style={styles.description}>Payment is not collected yet. No tax or delivery charges are applied.</Text>}
    {pending || reviewing ? <>
      <Text style={styles.label}>Delivery address</Text>
      {fields.map(field => <Text key={field.key} style={styles.addressLine}>{displayedAddress[field.key]}</Text>)}
      {!pending && <>
        <Text style={styles.total}>Estimated total: {formatPrice(cartTotal(cart))}</Text>
        <Text style={styles.description}>Final price and availability are checked when the order is submitted.</Text>
        <Text style={styles.description}>{saveForFuture ? 'This address will be saved to your account for future orders.' : 'This address will not replace your saved address.'}</Text>
      </>}
    </> : saved.error ? null : addressLoading ? <ActivityIndicator style={styles.loading} color={colors.primary} />
      : addressError ? <>
        <Text accessibilityRole="alert" style={styles.error}>Could not load your saved address: {addressError}</Text>
        <Pressable accessibilityRole="button" onPress={() => setLoadAttempt(value => value + 1)}><Text style={styles.link}>Retry loading address</Text></Pressable>
      </> : <>
        {savedAddress && <>
          <Text style={styles.description}>Your saved address is filled in below. Change it or enter a new one.</Text>
          <View style={styles.addressActions}>
            <Pressable accessibilityRole="button" onPress={() => setAddress(emptyAddress(user.phoneNumber))}><Text style={styles.link}>Enter a new address</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => setAddress(savedAddress)}><Text style={styles.link}>Use saved address</Text></Pressable>
          </View>
        </>}
        {fields.map(field => <View key={field.key}>
          <Text style={styles.label}>{field.label}</Text>
          <TextInput accessibilityLabel={field.label} style={styles.input} value={address[field.key]} maxLength={120} editable={!busy} onChangeText={value => setAddress(current => ({ ...current, [field.key]: value }))} />
        </View>)}
        <Pressable accessibilityRole="checkbox" accessibilityLabel="Save address for future orders" accessibilityState={{ checked: saveForFuture }} style={styles.checkbox} onPress={() => setSaveForFuture(value => !value)}>
          <Text style={styles.checkboxMark}>{saveForFuture ? '[x]' : '[ ]'}</Text>
          <Text style={styles.checkboxText}>Save address to my account for future orders</Text>
        </Pressable>
        <Text style={styles.total}>Estimated total: {formatPrice(cartTotal(cart))}</Text>
      </>}
    {(saved.error || error) && <Text accessibilityRole="alert" style={styles.error}>{saved.error || error}</Text>}
    {!addressLoading && !addressError && <Pressable accessibilityRole="button" disabled={busy || !!saved.error} style={[styles.button, (busy || !!saved.error) && styles.disabled]} onPress={() => pending || reviewing ? void submit() : review()}>
      {busy ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.buttonText}>{pending ? 'Retry order submission' : reviewing ? 'Confirm and submit order' : 'Review order'}</Text>}
    </Pressable>}
    {reviewing && !pending && <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setReviewing(false); setError(null); }}><Text style={styles.link}>Edit delivery details</Text></Pressable>}
    {canDiscard && pending && <Pressable accessibilityRole="button" disabled={busy} onPress={() => {
      try {
        clearPendingOrder(user.uid);
        keepAddress.current = true;
        setAddress(pending.address);
        setPending(null);
        setReviewing(false);
        setCanDiscard(false);
        setError(null);
      }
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
  loading: { marginTop: 24 },
  addressActions: { flexDirection: 'row', flexWrap: 'wrap' },
  addressLine: { color: colors.text, lineHeight: 22 },
  checkbox: { flexDirection: 'row', alignItems: 'center', marginTop: 20, gap: 8 },
  checkboxMark: { color: colors.primary, fontWeight: '700' },
  checkboxText: { color: colors.text, flex: 1 },
  total: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 20 },
  button: { minHeight: 48, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  buttonText: { color: colors.surface, fontWeight: '700', fontSize: 15 },
  disabled: { opacity: 0.5 },
  link: { textAlign: 'center', color: colors.primary, fontWeight: '600', padding: 16 },
  error: { color: colors.danger, marginTop: 14, lineHeight: 20 },
});

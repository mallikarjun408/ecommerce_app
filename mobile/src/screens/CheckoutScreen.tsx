import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { CustomerUser } from '../auth';
import { cartTotal, type Cart } from '../cart';
import { deliveryAddressKeys } from '../checkout';
import { useCheckout } from '../hooks/useCheckout';
import { colors, formatPrice } from '../theme';
import type { DeliveryAddress, OrderConfirmation } from '../types';

type Props = {
  user: CustomerUser; cart: Cart; onBack: () => void;
  onConfirmed: (confirmation: OrderConfirmation) => void;
};

const fieldLabels: Record<keyof DeliveryAddress, string> = {
  recipientName: 'Recipient name', phone: 'Contact phone', street: 'Street address',
  city: 'City', state: 'State / region', postalCode: 'Postal code', country: 'Country',
};

export default function CheckoutScreen({ user, cart, onBack, onConfirmed }: Props) {
  const {
    address, pending, savedAddress, addressLoading, addressError, reviewing,
    saveForFuture, busy, canDiscard, error, savedError, retryAddress,
    newAddress, useSavedAddress, updateAddress, toggleSaveForFuture, review,
    submit, editDetails, discardRejectedOrder,
  } = useCheckout({ user, cart, onConfirmed });

  const displayedAddress = pending?.address ?? address;
  return <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
    <Text style={styles.title}>{pending ? 'Confirm your previous submission' : reviewing ? 'Review your order' : 'Delivery details'}</Text>
    {pending ? <Text style={styles.description}>An earlier submission needs confirmation. Retry it before placing another order; the same order number will be returned if it was already saved.</Text>
      : <Text style={styles.description}>Payment is not collected yet. No tax or delivery charges are applied.</Text>}
    {pending || reviewing ? <>
      <Text style={styles.label}>Delivery address</Text>
      {deliveryAddressKeys.map(key => <Text key={key} style={styles.addressLine}>{displayedAddress[key]}</Text>)}
      {!pending && <>
        <Text style={styles.total}>Estimated total: {formatPrice(cartTotal(cart))}</Text>
        <Text style={styles.description}>Final price and availability are checked when the order is submitted.</Text>
        <Text style={styles.description}>{saveForFuture ? 'This address will be saved to your account for future orders.' : 'This address will not replace your saved address.'}</Text>
      </>}
    </> : savedError ? null : addressLoading ? <ActivityIndicator style={styles.loading} color={colors.primary} />
      : addressError ? <>
        <Text accessibilityRole="alert" style={styles.error}>Could not load your saved address: {addressError}</Text>
        <Pressable accessibilityRole="button" onPress={retryAddress}><Text style={styles.link}>Retry loading address</Text></Pressable>
      </> : <>
        {savedAddress && <>
          <Text style={styles.description}>Your saved address is filled in below. Change it or enter a new one.</Text>
          <View style={styles.addressActions}>
            <Pressable accessibilityRole="button" onPress={newAddress}><Text style={styles.link}>Enter a new address</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={useSavedAddress}><Text style={styles.link}>Use saved address</Text></Pressable>
          </View>
        </>}
        {deliveryAddressKeys.map(key => <View key={key}>
          <Text style={styles.label}>{fieldLabels[key]}</Text>
          <TextInput accessibilityLabel={fieldLabels[key]} style={styles.input} value={address[key]} maxLength={120} editable={!busy} onChangeText={value => updateAddress(key, value)} />
        </View>)}
        <Pressable accessibilityRole="checkbox" accessibilityLabel="Save address for future orders" accessibilityState={{ checked: saveForFuture }} style={styles.checkbox} onPress={toggleSaveForFuture}>
          <Text style={styles.checkboxMark}>{saveForFuture ? '[x]' : '[ ]'}</Text>
          <Text style={styles.checkboxText}>Save address to my account for future orders</Text>
        </Pressable>
        <Text style={styles.total}>Estimated total: {formatPrice(cartTotal(cart))}</Text>
      </>}
    {(savedError || error) && <Text accessibilityRole="alert" style={styles.error}>{savedError || error}</Text>}
    {!addressLoading && !addressError && <Pressable accessibilityRole="button" disabled={busy || !!savedError} style={[styles.button, (busy || !!savedError) && styles.disabled]} onPress={() => pending || reviewing ? void submit() : review()}>
      {busy ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.buttonText}>{pending ? 'Retry order submission' : reviewing ? 'Confirm and submit order' : 'Review order'}</Text>}
    </Pressable>}
    {reviewing && !pending && <Pressable accessibilityRole="button" disabled={busy} onPress={editDetails}><Text style={styles.link}>Edit delivery details</Text></Pressable>}
    {canDiscard && pending && <Pressable accessibilityRole="button" disabled={busy} onPress={discardRejectedOrder}><Text style={styles.link}>Edit this rejected order</Text></Pressable>}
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

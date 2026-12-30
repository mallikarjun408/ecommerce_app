import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Product } from '../types';
import QuantityStepper from '../components/QuantityStepper';
import { availableStock, cartTotal, quantityRules, type Cart } from '../cart';
import { colors, formatPrice } from '../theme';

type Props = {
  cart: Cart;
  onQuantityChange: (product: Product, quantity: number) => void;
  onBrowse: () => void;
  onCheckout: () => void;
  pending: boolean;
};

export default function CartScreen({ cart, onQuantityChange, onBrowse, onCheckout, pending }: Props) {
  const items = Object.values(cart);

  if (items.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>Your cart is empty</Text>
        <Text style={styles.muted}>Add products to get started.</Text>
        {pending && <Pressable accessibilityRole="button" style={[styles.button, styles.browse]} onPress={onCheckout}>
          <Text style={styles.buttonText}>Resume order submission</Text>
        </Pressable>}
        <Pressable accessibilityRole="button" style={[styles.button, styles.browse]} onPress={onBrowse}>
          <Text style={styles.buttonText}>Browse products</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.list}>
        {items.map(({ product, quantity }) => {
          const { minimum, increment, unit } = quantityRules(product);
          return <View key={product._id} style={styles.item}>
            <View style={styles.details}>
              <Text style={styles.name}>{product.name}</Text>
              <Text style={styles.muted}>{formatPrice(product.price)} / {unit}</Text>
              <Text style={styles.subtotal}>{formatPrice(product.price * quantity)}</Text>
            </View>
            <QuantityStepper label={product.name} quantity={quantity} max={availableStock(product)} minimum={minimum} increment={increment} unit={unit} onChange={next => onQuantityChange(product, next)} />
          </View>;
        })}
      </ScrollView>
      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.total}>{formatPrice(cartTotal(cart))}</Text>
        </View>
        <Pressable style={styles.button} accessibilityRole="button" onPress={onCheckout}>
          <Text style={styles.buttonText}>{pending ? 'Resume order submission' : 'Checkout'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { padding: 16, gap: 10 },
  item: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  details: { flex: 1, marginRight: 12 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  muted: { marginTop: 2, color: colors.muted, fontSize: 13 },
  subtotal: { marginTop: 6, fontSize: 15, fontWeight: '700', color: colors.primary },
  footer: { padding: 16, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  totalLabel: { fontSize: 16, color: colors.muted },
  total: { fontSize: 20, fontWeight: '700', color: colors.text },
  button: { height: 48, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: colors.surface, fontSize: 15, fontWeight: '600' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  browse: { marginTop: 20, paddingHorizontal: 24 },
});

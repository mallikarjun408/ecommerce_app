import { useCallback } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { loadSummary } from '../account';
import type { CustomerUser } from '../auth';
import type { Cart } from '../cart';
import OrderCard from '../components/OrderCard';
import { useLoad } from '../hooks/useLoad';
import { reorderQuantity } from '../reorder';
import { colors, formatPrice } from '../theme';
import type { Product } from '../types';

type Props = {
  user: CustomerUser;
  name: string;
  products: Product[];
  cart: Cart;
  onAdd: (product: Product, quantity: number) => void;
  onBrowse: () => void;
};

export default function HomeScreen({ user, name, products, cart, onAdd, onBrowse }: Props) {
  const load = useCallback(() => loadSummary(user), [user]);
  const { data, loading, error, reload } = useLoad(load);

  return <ScrollView contentContainerStyle={styles.container}>
    <Text style={styles.greeting}>{name ? `Hi, ${name}` : 'Welcome back'}</Text>
    <Pressable accessibilityRole="button" style={styles.browse} onPress={onBrowse}>
      <Text style={styles.browseText}>Browse and shop</Text>
    </Pressable>

    {loading && <ActivityIndicator color={colors.primary} style={styles.state} />}
    {!loading && error && <View style={styles.state}>
      <Text accessibilityRole="alert" style={styles.muted}>{error}</Text>
      <Pressable accessibilityRole="button" onPress={reload}><Text style={styles.link}>Try again</Text></Pressable>
    </View>}

    {!loading && !error && data && <>
      <View style={styles.headingRow}>
        <Text style={styles.heading}>Active orders</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Refresh order status" onPress={reload}><Text style={styles.link}>Refresh</Text></Pressable>
      </View>
      {data.activeOrders.length === 0
        ? <Text style={styles.muted}>You have no orders on the way.</Text>
        : data.activeOrders.map(order => <OrderCard key={order._id} order={order} />)}

      <Text style={[styles.heading, styles.section]}>Frequently ordered</Text>
      {data.frequentItems.length === 0 && <Text style={styles.muted}>Items you buy will appear here.</Text>}
      {data.frequentItems.map(item => {
        const product = products.find(candidate => candidate._id === item.productId);
        const inCart = !!cart[item.productId];
        const quantity = product ? reorderQuantity(product, item.lastQuantity) : null;
        return <View key={item.productId} style={styles.item}>
          <View style={styles.details}>
            <Text style={styles.name}>{product?.name ?? item.productName}</Text>
            <Text style={styles.muted}>
              Ordered {item.timesOrdered} {item.timesOrdered === 1 ? 'time' : 'times'}
              {product ? ` · ${formatPrice(product.price)} / ${product.unit ?? 'piece'}` : ''}
            </Text>
          </View>
          {inCart ? <Text style={styles.added}>In cart</Text>
            : product && quantity !== null
              ? <Pressable accessibilityRole="button" accessibilityLabel={`Add ${product.name} again`} style={styles.add} onPress={() => onAdd(product, quantity)}>
                <Text style={styles.addText}>Add {quantity} {product.unit ?? 'piece'}</Text>
              </Pressable>
              : <Text style={styles.muted}>Unavailable</Text>}
        </View>;
      })}
    </>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  greeting: { color: colors.text, fontSize: 22, fontWeight: '700' },
  browse: { minHeight: 48, marginTop: 14, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  browseText: { color: colors.surface, fontWeight: '700', fontSize: 15 },
  state: { marginTop: 32, alignItems: 'center' },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 4 },
  heading: { color: colors.text, fontSize: 17, fontWeight: '700' },
  section: { marginTop: 26, marginBottom: 4 },
  muted: { color: colors.muted, fontSize: 13, marginTop: 4 },
  link: { color: colors.primary, fontWeight: '600', paddingVertical: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14, marginTop: 10 },
  details: { flex: 1 },
  name: { color: colors.text, fontWeight: '600', fontSize: 15 },
  add: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  addText: { color: colors.surface, fontWeight: '600' },
  added: { color: colors.primary, fontWeight: '700' },
});

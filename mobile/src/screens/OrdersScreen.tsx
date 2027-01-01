import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { loadOrders } from '../account';
import type { CustomerUser } from '../auth';
import OrderCard from '../components/OrderCard';
import { useLoad } from '../hooks/useLoad';
import { colors } from '../theme';

export default function OrdersScreen({ user, onBrowse }: { user: CustomerUser; onBrowse: () => void }) {
  const [page, setPage] = useState(1);
  const load = useCallback(() => loadOrders(user, page), [user, page]);
  const { data, loading, error, reload } = useLoad(load);

  return <ScrollView contentContainerStyle={styles.container}>
    {loading && <ActivityIndicator color={colors.primary} style={styles.state} />}
    {!loading && error && <View style={styles.state}>
      <Text accessibilityRole="alert" style={styles.muted}>{error}</Text>
      <Pressable accessibilityRole="button" onPress={reload}><Text style={styles.link}>Try again</Text></Pressable>
    </View>}
    {!loading && !error && data && data.orders.length === 0 && <View style={styles.state}>
      <Text style={styles.muted}>You have not placed an order yet.</Text>
      <Pressable accessibilityRole="button" onPress={onBrowse}><Text style={styles.link}>Browse and shop</Text></Pressable>
    </View>}
    {!loading && !error && data && <>
      {data.orders.map(order => <OrderCard key={order._id} order={order} />)}
      {data.pages > 1 && <View style={styles.pages}>
        <Pressable accessibilityRole="button" disabled={page <= 1} onPress={() => setPage(page - 1)}><Text style={[styles.link, page <= 1 && styles.disabled]}>Newer</Text></Pressable>
        <Text style={styles.muted}>Page {page} of {data.pages}</Text>
        <Pressable accessibilityRole="button" disabled={page >= data.pages} onPress={() => setPage(page + 1)}><Text style={[styles.link, page >= data.pages && styles.disabled]}>Older</Text></Pressable>
      </View>}
    </>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 20 },
  state: { marginTop: 40, alignItems: 'center' },
  muted: { color: colors.muted },
  link: { color: colors.primary, fontWeight: '600', padding: 10 },
  disabled: { color: colors.muted, opacity: 0.5 },
  pages: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
});

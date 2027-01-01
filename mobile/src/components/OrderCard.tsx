import { StyleSheet, Text, View } from 'react-native';
import { paymentLabels, progressSteps, statusLabels } from '../order-status';
import { colors, formatPrice } from '../theme';
import type { CustomerOrder } from '../types';

export default function OrderCard({ order }: { order: CustomerOrder }) {
  const step = progressSteps.indexOf(order.status);
  const inProgress = step >= 0 && order.status !== 'delivered';
  const stopped = order.status === 'cancelled' || order.status === 'returned';
  return <View style={styles.card}>
    <View style={styles.row}>
      <Text style={[styles.status, stopped && styles.stopped]}>{statusLabels[order.status] ?? order.status}</Text>
      <Text style={styles.total}>{formatPrice(order.total)}</Text>
    </View>
    {inProgress && <View style={styles.progress} accessibilityLabel={`Step ${step + 1} of ${progressSteps.length}`}>
      {progressSteps.map((name, index) => <View key={name} style={[styles.segment, index <= step && styles.segmentDone]} />)}
    </View>}
    {order.items.map((item, index) => <Text key={`${item.product}-${index}`} style={styles.item}>{item.productName} · {item.quantity} {item.unit}</Text>)}
    <Text style={styles.meta}>{new Date(order.createdAt).toLocaleDateString()} · {paymentLabels[order.paymentStatus] ?? order.paymentStatus}</Text>
    <Text selectable style={styles.meta}>{order.orderNumber}</Text>
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14, marginTop: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  status: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  stopped: { color: colors.danger },
  total: { color: colors.text, fontWeight: '700' },
  progress: { flexDirection: 'row', gap: 4, marginTop: 10 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.border },
  segmentDone: { backgroundColor: colors.primary },
  item: { color: colors.text, marginTop: 8 },
  meta: { color: colors.muted, fontSize: 11, marginTop: 6 },
});

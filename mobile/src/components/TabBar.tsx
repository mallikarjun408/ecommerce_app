import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export type MainTab = 'home' | 'shop' | 'cart';

type Props = { active: string; cartCount: number; onSelect: (tab: MainTab) => void };

export default function TabBar({ active, cartCount, onSelect }: Props) {
  const tabs: { key: MainTab; label: string }[] = [
    { key: 'home', label: 'Home' },
    { key: 'shop', label: 'Shop' },
    { key: 'cart', label: cartCount > 0 ? `Cart (${cartCount})` : 'Cart' },
  ];
  return <View style={styles.tabs}>
    {tabs.map(({ key, label }) => {
      const selected = active === key;
      return (
        <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected }} style={styles.tab} onPress={() => onSelect(key)}>
          <View style={[styles.indicator, selected && styles.indicatorSelected]} />
          <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
        </Pressable>
      );
    })}
  </View>;
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  tab: { flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 6 },
  indicator: { width: 28, height: 3, borderRadius: 2 },
  indicatorSelected: { backgroundColor: colors.primary },
  label: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  labelSelected: { color: colors.primary },
});

import { useCallback, useEffect, useState } from 'react';
import { Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { loadCatalog, type Category, type Product } from './api';
import { cartCount, setQuantity, type Cart } from './cart';
import CartScreen from './screens/CartScreen';
import ShopScreen from './screens/ShopScreen';
import { colors } from './theme';

type Tab = 'shop' | 'cart';

export default function App() {
  const [tab, setTab] = useState<Tab>('shop');
  const [cart, setCart] = useState<Cart>({});
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const catalog = await loadCatalog();
      setProducts(catalog.products);
      setCategories(catalog.categories);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const changeQuantity = (product: Product, quantity: number) => setCart(current => setQuantity(current, product, quantity));
  const count = cartCount(cart);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={colors.header} />
      <View style={styles.header}>
        <Text style={styles.title}>{tab === 'shop' ? 'CountryDelight' : 'Your cart'}</Text>
        {tab === 'shop' && <Text style={styles.subtitle}>Fresh produce, delivered</Text>}
      </View>

      <View style={styles.content}>
        {/* Shop stays mounted so search and category survive a visit to the cart. */}
        <View style={[styles.page, tab !== 'shop' && styles.hidden]}>
          <ShopScreen products={products} categories={categories} cart={cart} loading={loading} error={error} onReload={reload} onQuantityChange={changeQuantity} />
        </View>
        {tab === 'cart' && <CartScreen cart={cart} onQuantityChange={changeQuantity} onBrowse={() => setTab('shop')} />}
      </View>

      <View style={styles.tabs}>
        {(['shop', 'cart'] as const).map(key => {
          const selected = tab === key;
          const label = key === 'shop' ? 'Shop' : count > 0 ? `Cart (${count})` : 'Cart';
          return (
            <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected }} style={styles.tab} onPress={() => setTab(key)}>
              <View style={[styles.indicator, selected && styles.indicatorSelected]} />
              <Text style={[styles.tabText, selected && styles.tabTextSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.header },
  header: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  title: { color: colors.surface, fontSize: 21, fontWeight: '700' },
  subtitle: { color: '#a9c3b7', fontSize: 12, marginTop: 2 },
  content: { flex: 1, backgroundColor: colors.background },
  page: { flex: 1 },
  hidden: { display: 'none' },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  tab: { flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 6 },
  indicator: { width: 28, height: 3, borderRadius: 2 },
  indicatorSelected: { backgroundColor: colors.primary },
  tabText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  tabTextSelected: { color: colors.primary },
});

import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { loadCatalog, type Category, type OrderConfirmation, type Product } from './api';
import { observeCustomer, signOutCustomer, type CustomerUser } from './auth';
import { cartCount, setQuantity, type Cart } from './cart';
import SideMenu from './components/SideMenu';
import { clearPendingOrder, readPendingOrder } from './pending-order';
import AccountScreen from './screens/AccountScreen';
import CartScreen from './screens/CartScreen';
import CheckoutScreen from './screens/CheckoutScreen';
import LoginScreen from './screens/LoginScreen';
import ShopScreen from './screens/ShopScreen';
import { colors, formatPrice } from './theme';

type Tab = 'shop' | 'cart' | 'checkout' | 'confirmation' | 'profile' | 'settings';

const titles: Record<Tab, string> = {
  shop: 'EcommerceApp', cart: 'Your cart', checkout: 'Checkout',
  confirmation: 'Order confirmed', profile: 'Profile', settings: 'Settings',
};

export default function App() {
  const [tab, setTab] = useState<Tab>('shop');
  const [cart, setCart] = useState<Cart>({});
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<CustomerUser | null>(null);
  const currentUser = useRef<CustomerUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuReturn = useRef<Tab>('shop');

  const checkPending = useCallback((uid: string) => {
    try { setPending(!!readPendingOrder(uid)); }
    catch { setPending(true); }
  }, []);

  useEffect(() => observeCustomer(next => {
    currentUser.current = next;
    setUser(next);
    setAuthLoading(false);
    setAuthError(null);
    setMenuOpen(false);
    setCart({});
    setConfirmation(null);
    if (next) {
      try {
        const hasPending = !!readPendingOrder(next.uid);
        setPending(hasPending);
        setTab(hasPending ? 'checkout' : 'shop');
      } catch {
        setPending(true);
        setTab('checkout');
      }
    } else {
      setPending(false);
      setTab('shop');
    }
  }, message => { setAuthLoading(false); setAuthError(message); }), []);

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
  const navigate = (next: Tab) => {
    if (tab === 'checkout' && user) checkPending(user.uid);
    setMenuOpen(false);
    setTab(next);
  };
  const navigateToAccount = (next: 'profile' | 'settings') => {
    if (tab !== 'profile' && tab !== 'settings') menuReturn.current = tab;
    navigate(next);
  };

  if (authLoading) return <SafeAreaView style={styles.loading}><ActivityIndicator color={colors.primary} /></SafeAreaView>;
  if (!user) return <SafeAreaView style={styles.login}><LoginScreen configurationError={authError} /></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={colors.header} />
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Open menu" accessibilityState={{ expanded: menuOpen }} style={styles.menuButton} onPress={() => setMenuOpen(true)}>
            <View style={styles.menuBar} /><View style={styles.menuBar} /><View style={styles.menuBar} />
          </Pressable>
          <Text style={styles.title}>{titles[tab]}</Text>
        </View>
        {tab === 'shop' && <Text style={styles.subtitle}>Fresh produce, delivered</Text>}
        {authError && <Text accessibilityRole="alert" style={styles.authError}>{authError}</Text>}
      </View>

      <View style={styles.content}>
        {/* Shop stays mounted so search and category survive a visit to the cart. */}
        <View style={[styles.page, tab !== 'shop' && styles.hidden]}>
          <ShopScreen products={products} categories={categories} cart={cart} loading={loading} error={error} onReload={reload} onQuantityChange={changeQuantity} />
        </View>
        {tab === 'cart' && <CartScreen cart={cart} onQuantityChange={changeQuantity} onBrowse={() => navigate('shop')} pending={pending} onCheckout={() => navigate('checkout')} />}
        {tab === 'checkout' && <CheckoutScreen user={user} cart={cart} onBack={() => navigate('cart')} onConfirmed={result => {
          if (currentUser.current?.uid !== user.uid) return;
          clearPendingOrder(user.uid);
          setCart({});
          setPending(false);
          setConfirmation(result);
          setTab('confirmation');
          void reload();
        }} />}
        {tab === 'confirmation' && confirmation && <View style={styles.confirmation}>
          <Text style={styles.confirmationTitle}>Thank you for your order!</Text>
          <Text style={styles.confirmationText}>Order number</Text>
          <Text selectable style={styles.orderNumber}>{confirmation.orderNumber}</Text>
          <Text style={styles.confirmationText}>Total: {formatPrice(confirmation.total)}</Text>
          <Text style={styles.confirmationText}>Save this number for assistance. No payment was collected.</Text>
          <Pressable accessibilityRole="button" style={styles.continueButton} onPress={() => navigate('shop')}><Text style={styles.continueText}>Continue shopping</Text></Pressable>
        </View>}
        {(tab === 'profile' || tab === 'settings') && <AccountScreen page={tab} user={user} onBack={() => navigate(menuReturn.current)} />}
      </View>

      {(tab === 'shop' || tab === 'cart') && !menuOpen && <View style={styles.tabs}>
        {(['shop', 'cart'] as const).map(key => {
          const selected = tab === key;
          const label = key === 'shop' ? 'Shop' : count > 0 ? `Cart (${count})` : 'Cart';
          return (
            <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected }} style={styles.tab} onPress={() => navigate(key)}>
              <View style={[styles.indicator, selected && styles.indicatorSelected]} />
              <Text style={[styles.tabText, selected && styles.tabTextSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>}
      <SideMenu visible={menuOpen} user={user} onClose={() => setMenuOpen(false)} onProfile={() => navigateToAccount('profile')} onSettings={() => navigateToAccount('settings')} onSignOut={() => {
        setMenuOpen(false);
        setAuthError(null);
        void signOutCustomer().catch(cause => setAuthError(cause instanceof Error ? cause.message : 'Could not sign out.'));
      }} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.header },
  login: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  header: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuButton: { width: 44, height: 44, justifyContent: 'center', gap: 4 },
  menuBar: { width: 22, height: 2, borderRadius: 1, backgroundColor: colors.surface },
  authError: { color: '#ffc9c1', marginTop: 6 },
  title: { color: colors.surface, fontSize: 21, fontWeight: '700' },
  subtitle: { color: '#a9c3b7', fontSize: 12, marginTop: 2, marginLeft: 56 },
  content: { flex: 1, backgroundColor: colors.background },
  page: { flex: 1 },
  hidden: { display: 'none' },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  tab: { flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 6 },
  indicator: { width: 28, height: 3, borderRadius: 2 },
  indicatorSelected: { backgroundColor: colors.primary },
  tabText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  tabTextSelected: { color: colors.primary },
  confirmation: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  confirmationTitle: { fontSize: 22, fontWeight: '700', color: colors.text, textAlign: 'center' },
  confirmationText: { marginTop: 12, color: colors.muted, textAlign: 'center' },
  orderNumber: { color: colors.primary, fontSize: 18, fontWeight: '700', marginTop: 8 },
  continueButton: { backgroundColor: colors.primary, borderRadius: 9, padding: 15, marginTop: 24 },
  continueText: { color: colors.surface, fontWeight: '700' },
});

import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
import type { CustomerUser } from './auth';
import { cartCount, setQuantity, type Cart } from './cart';
import SideMenu from './components/SideMenu';
import TabBar from './components/TabBar';
import { useCatalog } from './hooks/useCatalog';
import { useCustomerSession } from './hooks/useCustomerSession';
import { useProfile } from './hooks/useProfile';
import { clearPendingOrder, readPendingOrder } from './pending-order';
import AccountScreen from './screens/AccountScreen';
import CartScreen from './screens/CartScreen';
import CheckoutScreen from './screens/CheckoutScreen';
import HomeScreen from './screens/HomeScreen';
import LoginScreen from './screens/LoginScreen';
import OrdersScreen from './screens/OrdersScreen';
import ProfileSetupScreen from './screens/ProfileSetupScreen';
import ShopScreen from './screens/ShopScreen';
import { colors, formatPrice } from './theme';
import type { OrderConfirmation, Product } from './types';

type Tab = 'home' | 'shop' | 'cart' | 'checkout' | 'confirmation' | 'orders' | 'profile' | 'settings';

const titles: Record<Tab, string> = {
  home: 'EcommerceApp', shop: 'Shop', cart: 'Your cart', checkout: 'Checkout',
  confirmation: 'Order confirmed', orders: 'Order history', profile: 'Profile', settings: 'Settings',
};

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [cart, setCart] = useState<Cart>({});
  const [pending, setPending] = useState(false);
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuReturn = useRef<Tab>('home');

  const checkPending = useCallback((uid: string) => {
    try { setPending(!!readPendingOrder(uid)); }
    catch { setPending(true); }
  }, []);

  const handleCustomerChange = useCallback((next: CustomerUser | null) => {
    setMenuOpen(false);
    setCart({});
    setConfirmation(null);
    if (next) {
      try {
        const hasPending = !!readPendingOrder(next.uid);
        setPending(hasPending);
        setTab(hasPending ? 'checkout' : 'home');
      } catch {
        setPending(true);
        setTab('checkout');
      }
    } else {
      setPending(false);
      setTab('home');
    }
  }, []);
  const { user, currentUser, loading: authLoading, error: authError, signOut } = useCustomerSession(handleCustomerChange);
  const { products, categories, loading, error, reload } = useCatalog();
  const { profile, checkingName, needsName, save: saveProfile } = useProfile(user);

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

  if (authLoading || checkingName) return <SafeAreaView style={styles.loading}><ActivityIndicator color={colors.primary} /></SafeAreaView>;
  if (!user) return <SafeAreaView style={styles.login}><LoginScreen configurationError={authError} /></SafeAreaView>;
  if (needsName) return <SafeAreaView style={styles.login}><ProfileSetupScreen onSave={saveProfile} onSignOut={signOut} /></SafeAreaView>;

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
        {tab === 'home' && <HomeScreen user={user} name={profile?.name || user.displayName || ''} products={products} cart={cart} onAdd={changeQuantity} onBrowse={() => navigate('shop')} />}
        {tab === 'orders' && <OrdersScreen user={user} onBrowse={() => navigate('shop')} />}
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
          <Pressable accessibilityRole="button" style={styles.continueButton} onPress={() => navigate('home')}><Text style={styles.continueText}>Track my order</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => navigate('shop')}><Text style={styles.secondaryText}>Continue shopping</Text></Pressable>
        </View>}
        {(tab === 'profile' || tab === 'settings') && <AccountScreen page={tab} user={user} profile={profile} onSave={saveProfile} onBack={() => navigate(menuReturn.current)} />}
      </View>

      {(tab === 'home' || tab === 'shop' || tab === 'cart' || tab === 'orders') && !menuOpen && <TabBar active={tab} cartCount={count} onSelect={navigate} />}
      <SideMenu visible={menuOpen} user={user} profile={profile} onClose={() => setMenuOpen(false)} onHome={() => navigate('home')} onOrders={() => navigate('orders')} onProfile={() => navigateToAccount('profile')} onSettings={() => navigateToAccount('settings')} onSignOut={() => {
        setMenuOpen(false);
        signOut();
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
  confirmation: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  confirmationTitle: { fontSize: 22, fontWeight: '700', color: colors.text, textAlign: 'center' },
  confirmationText: { marginTop: 12, color: colors.muted, textAlign: 'center' },
  orderNumber: { color: colors.primary, fontSize: 18, fontWeight: '700', marginTop: 8 },
  continueButton: { backgroundColor: colors.primary, borderRadius: 9, padding: 15, marginTop: 24 },
  continueText: { color: colors.surface, fontWeight: '700' },
  secondaryText: { color: colors.primary, fontWeight: '600', padding: 14 },
});

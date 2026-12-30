import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Category, Product } from '../types';
import QuantityStepper from '../components/QuantityStepper';
import { availableStock, quantityRules, type Cart } from '../cart';
import { colors, formatPrice } from '../theme';

type Props = {
  products: Product[];
  categories: Category[];
  cart: Cart;
  loading: boolean;
  error: string | null;
  onReload: () => void;
  onQuantityChange: (product: Product, quantity: number) => void;
};

export default function ShopScreen({ products, categories, cart, loading, error, onReload, onQuantityChange }: Props) {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const query = search.trim().toLowerCase();
  const visible = products.filter(
    product => (!categoryId || product.category?._id === categoryId) && product.name.toLowerCase().includes(query),
  );

  return (
    <View style={styles.screen}>
      <View style={styles.searchArea}>
        <TextInput accessibilityLabel="Search products" style={styles.search} placeholder="Search products" placeholderTextColor={colors.muted} value={search} onChangeText={setSearch} />
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {[{ _id: null, name: 'All' }, ...categories].map(category => {
            const selected = category._id === categoryId;
            return (
              <Pressable key={category._id ?? 'all'} accessibilityRole="button" accessibilityState={{ selected }} style={[styles.chip, selected && styles.chipSelected]} onPress={() => setCategoryId(category._id)}>
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{category.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.list} refreshControl={<RefreshControl refreshing={loading} onRefresh={onReload} />}>
        {loading && products.length === 0 && <ActivityIndicator size="large" color={colors.primary} style={styles.message} />}

        {error && (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>Couldn’t load products</Text>
            <Text style={styles.messageText}>Check that the backend is running. {error}</Text>
            <Pressable accessibilityRole="button" style={styles.retry} onPress={onReload}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        )}

        {!loading && !error && visible.length === 0 && (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>No products found</Text>
            <Text style={styles.messageText}>Try another search or category.</Text>
          </View>
        )}

        <View style={styles.grid}>
          {visible.map(product => {
            const quantity = cart[product._id]?.quantity ?? 0;
            const stock = availableStock(product);
            const { minimum, increment, unit } = quantityRules(product);
            const canAdd = stock >= minimum;
            const image = product.images?.[0]?.url;
            return (
              <View key={product._id} style={styles.cell}>
                <View style={styles.card}>
                  {image ? (
                    <Image source={{ uri: image }} style={styles.image} accessibilityLabel={product.name} />
                  ) : (
                    <View style={[styles.image, styles.placeholder]}>
                      <Text style={styles.initial}>{product.name.charAt(0).toUpperCase()}</Text>
                    </View>
                  )}
                  <Text numberOfLines={1} style={styles.category}>{product.category?.name ?? 'Uncategorized'}</Text>
                  <Text numberOfLines={2} style={styles.name}>{product.name}</Text>
                  <Text style={styles.price}>{formatPrice(product.price)} / {unit}</Text>
                  <Text style={styles.minimum}>Min. {minimum} {unit} · step {increment} {unit}</Text>
                  {quantity > 0 ? (
                    <QuantityStepper label={product.name} quantity={quantity} max={stock} minimum={minimum} increment={increment} unit={unit} onChange={next => onQuantityChange(product, next)} />
                  ) : (
                    <Pressable accessibilityRole="button" accessibilityLabel={`Add ${product.name}`} disabled={!canAdd} style={[styles.add, !canAdd && styles.addDisabled]} onPress={() => onQuantityChange(product, minimum)}>
                      <Text style={[styles.addText, !canAdd && styles.addTextDisabled]}>{canAdd ? 'Add' : stock > 0 ? 'Below minimum' : 'Out of stock'}</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  searchArea: { backgroundColor: colors.header, paddingHorizontal: 16, paddingBottom: 14 },
  search: { height: 44, borderRadius: 10, paddingHorizontal: 14, backgroundColor: colors.surface, color: colors.text, fontSize: 15 },
  chips: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  chip: { height: 34, paddingHorizontal: 16, borderRadius: 17, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, justifyContent: 'center' },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 13, fontWeight: '500' },
  chipTextSelected: { color: colors.surface },
  list: { paddingHorizontal: 10, paddingBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '50%', padding: 6 },
  card: { flex: 1, padding: 10, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  image: { width: '100%', aspectRatio: 1.2, borderRadius: 10, marginBottom: 8 },
  placeholder: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 40, fontWeight: '700', color: colors.primary },
  category: { fontSize: 11, color: colors.muted },
  name: { fontSize: 14, fontWeight: '600', color: colors.text, minHeight: 38, marginTop: 2 },
  price: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 3 },
  minimum: { color: colors.muted, fontSize: 11, marginBottom: 8 },
  add: { height: 36, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  addDisabled: { backgroundColor: colors.border },
  addText: { color: colors.surface, fontWeight: '600' },
  addTextDisabled: { color: colors.muted },
  message: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  messageTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  messageText: { marginTop: 6, textAlign: 'center', color: colors.muted },
  retry: { marginTop: 16, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, backgroundColor: colors.primary },
  retryText: { color: colors.surface, fontWeight: '600' },
});

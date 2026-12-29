import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

type Props = {
  label: string;
  quantity: number;
  max: number;
  onChange: (quantity: number) => void;
};

export default function QuantityStepper({ label, quantity, max, onChange }: Props) {
  const atMax = quantity >= max;
  return (
    <View style={styles.stepper}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${label}`} style={styles.button} onPress={() => onChange(quantity - 1)}>
        <Text style={styles.sign}>−</Text>
      </Pressable>
      <Text style={styles.quantity}>{quantity}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${label}`} disabled={atMax} style={[styles.button, atMax && styles.disabled]} onPress={() => onChange(quantity + 1)}>
        <Text style={styles.sign}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minWidth: 104, height: 36, borderRadius: 8, backgroundColor: colors.primarySoft },
  button: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.35 },
  sign: { fontSize: 20, fontWeight: '600', color: colors.primary },
  quantity: { fontSize: 14, fontWeight: '700', color: colors.text },
});

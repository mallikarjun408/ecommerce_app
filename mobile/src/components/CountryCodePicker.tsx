import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { CountryCode } from 'libphonenumber-js';
import { phoneCountries } from '../phone';
import { colors } from '../theme';

type Props = { country: CountryCode; disabled: boolean; onChange: (country: CountryCode) => void };

export default function CountryCodePicker({ country, disabled, onChange }: Props) {
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState('');
  const selected = phoneCountries.find(item => item.code === country);
  const query = search.trim().toLowerCase();
  const matches = phoneCountries.filter(item =>
    item.name.toLowerCase().includes(query) || item.code.toLowerCase().includes(query) || item.callingCode.includes(query),
  );
  const close = () => { setVisible(false); setSearch(''); };

  return <>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Country code, ${selected?.name ?? country} ${selected?.callingCode ?? ''}`}
      accessibilityState={{ disabled, expanded: visible }}
      disabled={disabled}
      style={[styles.trigger, disabled && styles.disabled]}
      onPress={() => setVisible(true)}
    >
      <Text style={styles.triggerText}>{country} {selected?.callingCode}</Text>
      <Text style={styles.chevron}>v</Text>
    </Pressable>
    <Modal visible={visible} transparent animationType="none" onRequestClose={close}>
      <View style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss country picker" style={StyleSheet.absoluteFill} onPress={close} />
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={styles.heading}>
            <Text style={styles.title}>Select country</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close country picker" onPress={close}><Text style={styles.close}>Close</Text></Pressable>
          </View>
          <TextInput autoFocus accessibilityLabel="Search countries" placeholder="Search name or calling code" placeholderTextColor={colors.muted} style={styles.search} value={search} onChangeText={setSearch} />
          <FlatList
            data={matches}
            keyExtractor={item => item.code}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={styles.empty}>No countries found.</Text>}
            renderItem={({ item }) => <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.name} ${item.callingCode}`}
              accessibilityState={{ selected: item.code === country }}
              style={[styles.option, item.code === country && styles.selected]}
              onPress={() => { onChange(item.code); close(); }}
            >
              <Text style={styles.optionName}>{item.name}</Text>
              <Text style={styles.optionCode}>{item.callingCode}</Text>
            </Pressable>}
          />
        </View>
      </View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  trigger: { minWidth: 104, height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 9, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface },
  triggerText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  chevron: { color: colors.muted, marginLeft: 5, fontSize: 13 },
  disabled: { opacity: 0.6 },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.5)' },
  dialog: { width: '100%', maxWidth: 400, maxHeight: '80%', height: 520, backgroundColor: colors.surface, borderRadius: 16, padding: 18 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  title: { color: colors.text, fontSize: 19, fontWeight: '700' },
  close: { color: colors.primary, fontWeight: '600', padding: 4 },
  search: { height: 44, borderWidth: 1, borderColor: colors.border, borderRadius: 9, paddingHorizontal: 12, marginBottom: 8, color: colors.text },
  option: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, borderRadius: 8 },
  selected: { backgroundColor: colors.primarySoft },
  optionName: { flex: 1, color: colors.text, marginRight: 10 },
  optionCode: { color: colors.muted },
  empty: { color: colors.muted, textAlign: 'center', padding: 24 },
});

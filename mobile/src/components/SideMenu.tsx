import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { CustomerUser } from '../auth';
import { colors } from '../theme';
import type { CustomerProfile } from '../types';
import Avatar from './Avatar';

type Props = {
  visible: boolean;
  user: CustomerUser;
  profile: CustomerProfile | null;
  onClose: () => void;
  onHome: () => void;
  onOrders: () => void;
  onProfile: () => void;
  onSettings: () => void;
  onSignOut: () => void;
};

export default function SideMenu({ visible, user, profile, onClose, onHome, onOrders, onProfile, onSettings, onSignOut }: Props) {
  const identity = profile?.name || user.displayName || user.email || user.phoneNumber || 'Customer';
  const items = [
    { label: 'Home', onPress: onHome },
    { label: 'Order history', onPress: onOrders },
    { label: 'Profile', onPress: onProfile },
    { label: 'Settings', onPress: onSettings },
  ];
  return <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss menu" style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={styles.frame} pointerEvents="box-none">
        <View style={styles.drawer} accessibilityViewIsModal>
          <View style={styles.top}>
            <Text style={styles.brand}>EcommerceApp</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close menu" style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
          <View style={styles.account}>
            <Avatar name={identity} photo={profile?.photo} />
            <View style={styles.accountText}>
              <Text style={styles.welcome}>YOUR ACCOUNT</Text>
              <Text numberOfLines={2} style={styles.identity}>{identity}</Text>
            </View>
          </View>
          <View style={styles.navigation}>
            {items.map(item => <Pressable key={item.label} accessibilityRole="button" style={styles.item} onPress={item.onPress}>
              <Text style={styles.itemLabel}>{item.label}</Text><Text style={styles.arrow}>{'>'}</Text>
            </Pressable>)}
          </View>
          <Pressable accessibilityRole="button" style={styles.signOut} onPress={onSignOut}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  frame: { width: '100%', maxWidth: 392, height: '100%', maxHeight: 830 },
  drawer: { width: '82%', maxWidth: 320, height: '100%', backgroundColor: colors.surface, padding: 20 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  brand: { color: colors.primary, fontSize: 17, fontWeight: '700' },
  closeButton: { padding: 5 },
  closeText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  account: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 24 },
  accountText: { flex: 1 },
  welcome: { color: colors.muted, fontSize: 10, letterSpacing: 0.8, fontWeight: '700' },
  identity: { color: colors.text, marginTop: 4, fontWeight: '600', fontSize: 14 },
  navigation: { flex: 1, borderTopWidth: 1, borderTopColor: colors.border },
  item: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.border },
  itemLabel: { color: colors.text, fontSize: 15, fontWeight: '600' },
  arrow: { color: colors.muted, fontSize: 17 },
  signOut: { paddingVertical: 14 },
  signOutText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
});

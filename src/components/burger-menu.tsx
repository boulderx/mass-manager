import { useRouter } from 'expo-router';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BavColors } from '@/constants/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
};

type NavItem = { label: string; route: string; icon: string };

const NAV_ITEMS: NavItem[] = [
  { label: 'Bestellen', route: '/', icon: '🍺' },
  { label: 'Tische', route: '/tische', icon: '🪑' },
  { label: 'Bonieren', route: '/kasse', icon: '🧾' },
  { label: 'Einnahmen', route: '/einnahmen', icon: '💰' },
  { label: 'Konfiguration', route: '/konfiguration', icon: '⚙️' },
];

export function BurgerMenu({ visible, onClose }: Props) {
  const router = useRouter();

  const navigate = (route: string) => {
    onClose();
    router.push(route as never);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <SafeAreaView style={styles.safeArea} edges={['top', 'right']}>
          <Pressable style={styles.sheet}>
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Mass Manager</Text>
              <TouchableOpacity onPress={onClose} hitSlop={12}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>
            {NAV_ITEMS.map((item) => (
              <TouchableOpacity
                key={item.route}
                style={styles.navItem}
                onPress={() => navigate(item.route)}
                activeOpacity={0.7}>
                <Text style={styles.navIcon}>{item.icon}</Text>
                <Text style={styles.navLabel}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </Pressable>
        </SafeAreaView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'flex-end',
  },
  safeArea: {
    flex: 1,
    alignItems: 'flex-end',
  },
  sheet: {
    width: 260,
    backgroundColor: BavColors.paper,
    borderLeftWidth: 1.5,
    borderLeftColor: BavColors.ink,
    paddingTop: 16,
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1.5,
    borderBottomColor: BavColors.ink,
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: BavColors.ink,
  },
  closeText: {
    fontSize: 18,
    color: BavColors.inkSoft,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.08)',
  },
  navIcon: {
    fontSize: 22,
  },
  navLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: BavColors.ink,
  },
});
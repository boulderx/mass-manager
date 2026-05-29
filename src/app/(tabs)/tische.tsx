import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BurgerMenu } from '@/components/burger-menu';
import { BavColors } from '@/constants/theme';
import { useConfig } from '@/store/config-store';
import { useOrders } from '@/store/order-store';

const fmt = (n: number) => n.toFixed(2).replace('.', ',') + ' €';

export default function TischeScreen() {
  const router = useRouter();
  const { orders, tableTotal } = useOrders();
  const { tables } = useConfig();
  const [menuOpen, setMenuOpen] = useState(false);

  const busyTableIds = Object.keys(orders)
    .filter((id) => (orders[id]?.length ?? 0) > 0)
    .sort((a, b) => {
      const ai = tables.findIndex((t) => t.id === a);
      const bi = tables.findIndex((t) => t.id === b);
      return ai - bi;
    });

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.appBar}>
        <Text style={styles.title}>Tische</Text>
        <View style={styles.appBarRight}>
          {busyTableIds.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{busyTableIds.length} offen</Text>
            </View>
          )}
          <TouchableOpacity style={styles.menuBtn} onPress={() => router.push('/verlauf')}>
            <Text style={styles.menuBtnText}>🕐</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuBtn} onPress={() => setMenuOpen(true)}>
            <Text style={styles.menuBtnText}>≡</Text>
          </TouchableOpacity>
        </View>
      </View>

      {busyTableIds.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🍺</Text>
          <Text style={styles.emptyText}>Keine offenen Tische</Text>
          <Text style={styles.emptyHint}>Bestellungen erscheinen hier sobald ein Tisch aktiv ist</Text>
        </View>
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {busyTableIds.map((tableId) => {
            const label = tables.find((t) => t.id === tableId)?.label ?? tableId;
            const items = orders[tableId] ?? [];
            const itemCount = items.reduce((s, i) => s + i.qty, 0);
            const total = tableTotal(tableId);
            return (
              <TouchableOpacity
                key={tableId}
                style={styles.card}
                onPress={() => router.push(`/tisch/${tableId}`)}
                activeOpacity={0.75}>
                <View style={styles.tableNumBox}>
                  <Text style={styles.tableNum}>{label}</Text>
                </View>
                <View style={styles.cardLeft}>
                  <Text style={styles.cardTitle}>Tisch {label}</Text>
                  <Text style={styles.cardSub}>{itemCount} Artikel</Text>
                </View>
                <View style={styles.cardItemsList}>
                  {items.map((i) => (
                    <Text key={i.name} style={styles.cardItems}>{i.qty}x {i.name}</Text>
                  ))}
                </View>
                <View style={styles.cardRight}>
                  <Text style={styles.cardTotal}>{fmt(total)}</Text>
                  <Text style={styles.arrow}>→</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
      <BurgerMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BavColors.paper },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: BavColors.ink,
    backgroundColor: '#fff',
  },
  title: { fontSize: 22, fontWeight: '700', color: BavColors.ink },
  appBarRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  menuBtn: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: BavColors.paper,
  },
  menuBtnText: { fontSize: 16, fontWeight: '700', color: BavColors.ink },
  badge: {
    backgroundColor: BavColors.blue,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 32,
  },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 18, fontWeight: '700', color: BavColors.ink },
  emptyHint: { fontSize: 14, color: BavColors.inkSoft, textAlign: 'center' },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 10,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 18,
  },
  tableNumBox: {
    minWidth: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    backgroundColor: BavColors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tableNum: { fontSize: 18, fontWeight: '700', color: '#fff' },
  cardLeft: { minWidth: 80 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: BavColors.ink },
  cardSub: { fontSize: 13, color: BavColors.inkSoft, marginTop: 1 },
  cardItemsList: { flex: 1, gap: 1 },
  cardItems: { fontSize: 13, color: BavColors.inkSoft },
  cardRight: { alignItems: 'flex-end', gap: 4 },
  cardTotal: { fontSize: 18, fontWeight: '700', color: BavColors.ink },
  arrow: { fontSize: 18, color: BavColors.inkSoft },
});
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BurgerMenu } from '@/components/burger-menu';
import type { Category } from '@/constants/menu';
import { BavColors } from '@/constants/theme';
import { useConfig } from '@/store/config-store';
import { useOrders } from '@/store/order-store';
import type { OrderItem } from '@/store/order-store';

const fmt = (n: number) => n.toFixed(2).replace('.', ',') + ' €';

export default function KasseScreen() {
  const router = useRouter();
  const { orders, allItemsAggregated, setBoniertPartial } = useOrders();
  const { tables } = useConfig();
  const [selections, setSelections] = useState<Record<string, number>>({});
  const [menuOpen, setMenuOpen] = useState(false);

  const aggregated = allItemsAggregated();
  const pending = aggregated.filter((i) => !i.boniert);
  const boniertRows = aggregated.filter((i) => i.boniert);
  const tableIds = Object.keys(orders).filter((id) => (orders[id]?.length ?? 0) > 0);

  const pendingGroups: { cat: Category; rows: OrderItem[] }[] = [];
  pending.forEach((item) => {
    let g = pendingGroups.find((g) => g.cat === item.cat);
    if (!g) {
      g = { cat: item.cat as Category, rows: [] };
      pendingGroups.push(g);
    }
    g.rows.push(item);
  });

  const grandTotal = aggregated.reduce((s, i) => s + i.qty * i.price, 0);

  const getSel = (name: string) => selections[name] ?? 0;

  const setSel = (name: string, val: number, max: number) =>
    setSelections((prev) => ({ ...prev, [name]: Math.max(0, Math.min(max, val)) }));

  // ☐→✓  ✓→☐  −→✓
  const handleCheckboxTap = (name: string, max: number) =>
    setSel(name, getSel(name) === max ? 0 : max, max);

  const handleBoniert = () => {
    const withQty = Object.fromEntries(Object.entries(selections).filter(([, qty]) => qty > 0));
    setBoniertPartial(withQty);
    setSelections({});
  };

  const hasAnySelection = Object.values(selections).some((v) => v > 0);
  const selectedCount = Object.values(selections).filter((v) => v > 0).length;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* App Bar */}
      <View style={styles.appBar}>
        <Text style={styles.title}>Bonieren</Text>
        <View style={styles.appBarRight}>
          {tableIds.length > 0 && (
            <View style={styles.tablePill}>
              <Text style={styles.tablePillText}>{tableIds.length} Tische</Text>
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

      {/* Tables row */}
      {tableIds.length > 0 && (
        <View style={styles.tablesRow}>
          <Text style={styles.tablesLabel}>Tische:</Text>
          {tableIds.map((id) => (
            <View key={id} style={styles.tableChip}>
              <Text style={styles.tableChipText}>
                {tables.find((t) => t.id === id)?.label ?? id}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Hint */}
      {pending.length > 0 && (
        <View style={styles.hintRow}>
          <Text style={styles.hintText}>Tippe ab beim Eintippen an der Bar</Text>
          <Text style={styles.hintCount}>
            {selectedCount}/{pending.length}
          </Text>
        </View>
      )}

      {/* Content */}
      {aggregated.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🍻</Text>
          <Text style={styles.emptyText}>Keine offenen Bestellungen</Text>
        </View>
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {/* Pending groups */}
          {pendingGroups.map((g, gi) => (
            <View key={g.cat} style={[styles.group, gi > 0 && styles.groupSpaced]}>
              <View style={styles.groupHeader}>
                <Text style={styles.groupTitle}>{g.cat}</Text>
                <Text style={styles.groupCount}>
                  {g.rows.reduce((s, r) => s + r.qty, 0)} Stück
                </Text>
              </View>
              <View style={styles.groupCard}>
                {g.rows.map((row, ri) => {
                  const sel = getSel(row.name);
                  const isFull = sel === row.qty;
                  const isPartial = sel > 0 && !isFull;
                  return (
                    <View
                      key={row.name}
                      style={[
                        styles.row,
                        ri > 0 && styles.rowBorder,
                        isFull && styles.rowDone,
                        isPartial && styles.rowPartial,
                      ]}>
                      {/* Three-state checkbox */}
                      <TouchableOpacity
                        style={[
                          styles.checkbox,
                          isFull && styles.checkboxFull,
                          isPartial && styles.checkboxPartial,
                        ]}
                        onPress={() => handleCheckboxTap(row.name, row.qty)}
                        activeOpacity={0.7}>
                        {isFull && <Text style={styles.checkmark}>✓</Text>}
                        {isPartial && <Text style={styles.checkmark}>−</Text>}
                      </TouchableOpacity>

                      {/* Name + unit price */}
                      <View style={styles.rowMiddle}>
                        <Text style={[styles.rowName, isFull && styles.strikethrough]}>
                          {row.name}
                        </Text>
                        <Text style={styles.rowUnit}>à {fmt(row.price)}</Text>
                      </View>

                      {/* Stepper */}
                      <View style={styles.stepper}>
                        <TouchableOpacity
                          style={[styles.stepBtn, styles.stepBtnLeft]}
                          onPress={() => setSel(row.name, sel - 1, row.qty)}
                          disabled={sel === 0}>
                          <Text style={[styles.stepBtnText, sel === 0 && styles.stepBtnDisabled]}>
                            −
                          </Text>
                        </TouchableOpacity>
                        <Text style={styles.stepVal}>{sel}/{row.qty}</Text>
                        <TouchableOpacity
                          style={[styles.stepBtn, styles.stepBtnRight]}
                          onPress={() => setSel(row.name, sel + 1, row.qty)}
                          disabled={isFull}>
                          <Text style={[styles.stepBtnText, isFull && styles.stepBtnDisabled]}>
                            +
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ))}

          {/* Boniert section */}
          {boniertRows.length > 0 && (
            <View style={[styles.group, pendingGroups.length > 0 && styles.groupSpaced]}>
              <View style={styles.groupHeader}>
                <Text style={styles.groupTitleBoniert}>↑ Boniert</Text>
                <Text style={styles.groupCount}>
                  {boniertRows.reduce((s, r) => s + r.qty, 0)} Stück
                </Text>
              </View>
              <View style={styles.groupCard}>
                {boniertRows.map((row, ri) => (
                  <View
                    key={row.name}
                    style={[styles.row, ri > 0 && styles.rowBorder, styles.rowDone]}>
                    <View style={[styles.checkbox, styles.checkboxBoniert]}>
                      <Text style={styles.checkmark}>↑</Text>
                    </View>
                    <Text style={[styles.rowQty, styles.strikethrough]}>{row.qty}×</Text>
                    <View style={styles.rowMiddle}>
                      <Text style={[styles.rowName, styles.strikethrough]}>{row.name}</Text>
                      <Text style={styles.rowUnit}>à {fmt(row.price)}</Text>
                    </View>
                    <Text style={[styles.rowTotal, styles.strikethrough]}>
                      {fmt(row.qty * row.price)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      )}

      {/* Bottom bar */}
      <View style={styles.bar}>
        <View style={styles.barLeft}>
          <Text style={styles.barLabel}>Gesamt</Text>
          <Text style={styles.barTotal}>{fmt(grandTotal)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.cta, !hasAnySelection && styles.ctaDisabled]}
          onPress={handleBoniert}
          disabled={!hasAnySelection}
          activeOpacity={0.8}>
          <Text style={styles.ctaText}>Boniert</Text>
        </TouchableOpacity>
      </View>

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
  tablePill: {
    backgroundColor: BavColors.blue,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  tablePillText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  menuBtn: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: BavColors.paper,
  },
  menuBtnText: { fontSize: 16, fontWeight: '700', color: BavColors.ink },
  tablesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderBottomWidth: 1.5,
    borderBottomColor: BavColors.ink,
    borderStyle: 'dashed',
  },
  tablesLabel: { fontSize: 13, color: BavColors.inkSoft },
  tableChip: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 1,
    backgroundColor: BavColors.paper,
  },
  tableChipText: { fontSize: 13 },
  hintRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  hintText: { fontSize: 13, color: BavColors.inkSoft },
  hintCount: { fontSize: 13, color: BavColors.inkSoft },
  scroll: { flex: 1 },
  scrollContent: { padding: 10, paddingBottom: 16, gap: 10 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 16, color: BavColors.inkSoft },
  group: {},
  groupSpaced: { marginTop: 6 },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  groupTitle: { fontSize: 20, fontWeight: '700', color: BavColors.ink },
  groupTitleBoniert: { fontSize: 16, fontWeight: '600', color: BavColors.inkSoft },
  groupCount: { fontSize: 12, color: BavColors.inkSoft },
  groupCard: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.12)',
    borderStyle: 'dashed',
  },
  rowDone: { opacity: 0.45, backgroundColor: '#f6f4ec' },
  rowPartial: { backgroundColor: '#fffbe6' },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxFull: { backgroundColor: BavColors.blue, borderColor: BavColors.blue },
  checkboxPartial: { backgroundColor: BavColors.paper, borderColor: BavColors.blue },
  checkboxBoniert: { backgroundColor: BavColors.inkSoft, borderColor: BavColors.inkSoft },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: '700' },
  rowQty: { fontSize: 26, fontWeight: '700', color: BavColors.ink, width: 48, textAlign: 'right' },
  rowMiddle: { flex: 1 },
  rowName: { fontSize: 16, color: BavColors.ink },
  rowUnit: { fontSize: 11, color: BavColors.inkSoft },
  rowTotal: { fontSize: 17, fontWeight: '700', color: BavColors.ink, textAlign: 'right' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 6,
    overflow: 'hidden',
  },
  stepBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BavColors.paper,
  },
  stepBtnLeft: { borderRightWidth: 1, borderRightColor: BavColors.ink },
  stepBtnRight: { borderLeftWidth: 1, borderLeftColor: BavColors.ink },
  stepBtnText: { fontSize: 18, fontWeight: '700', color: BavColors.ink },
  stepBtnDisabled: { color: BavColors.inkSoft },
  stepVal: {
    minWidth: 40,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    color: BavColors.ink,
  },
  strikethrough: { textDecorationLine: 'line-through' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1.5,
    borderTopColor: BavColors.ink,
    backgroundColor: '#fff',
  },
  barLeft: { flex: 1 },
  barLabel: { fontSize: 13, color: BavColors.inkSoft },
  barTotal: { fontSize: 26, fontWeight: '700', color: BavColors.ink },
  cta: {
    backgroundColor: BavColors.blue,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  ctaDisabled: { opacity: 0.4 },
  ctaText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
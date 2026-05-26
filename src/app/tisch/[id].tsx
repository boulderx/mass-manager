import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { TableStrip } from '@/components/table-strip';
import { BavColors } from '@/constants/theme';
import { useConfig } from '@/store/config-store';
import { useOrders } from '@/store/order-store';
import type { OrderItem } from '@/store/order-store';

const fmt = (n: number) => n.toFixed(2).replace('.', ',') + ' €';

type Selection = Record<string, number>;

export default function TischDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { orders, setActiveTable } = useOrders();
  const { tables } = useConfig();

  const tableId = id;
  const tableLabel = tables.find((t) => t.id === tableId)?.label ?? tableId;
  const CAT_ORDER: Record<string, number> = { 'Getränke': 0, 'Essen': 1, 'Andere': 2 };
  const tableItems: OrderItem[] = (orders[tableId] ?? [])
    .slice()
    .sort((a, b) => (CAT_ORDER[a.cat] ?? 99) - (CAT_ORDER[b.cat] ?? 99));
  const busyTables = Object.keys(orders).filter((t) => (orders[t]?.length ?? 0) > 0);

  const [selection, setSelection] = useState<Selection>({});

  const setQty = (name: string, qty: number) => {
    setSelection((prev) => ({ ...prev, [name]: qty }));
  };

  const selectionTotal = tableItems.reduce((s, item) => {
    const sel = selection[item.name] ?? 0;
    return s + sel * item.price;
  }, 0);
  const selectionCount = Object.values(selection).reduce((a, b) => a + b, 0);
  const tableTotal = tableItems.reduce((s, i) => s + i.qty * i.price, 0);

  const boniertQtyOf = (item: OrderItem) => item.boniertQty ?? (item.boniert ? item.qty : 0);

  const selectAll = () => {
    const next: Selection = {};
    tableItems.forEach((i) => {
      const bon = boniertQtyOf(i);
      if (bon > 0) next[i.name] = bon;
    });
    setSelection(next);
  };

  const selectCategory = (cat: string) => {
    const next: Selection = { ...selection };
    tableItems.filter((i) => i.cat === cat).forEach((i) => {
      const bon = boniertQtyOf(i);
      if (bon > 0) next[i.name] = bon;
    });
    setSelection(next);
  };

  const reset = () => setSelection({});

  const handleTableSwitch = (newId: string) => {
    setSelection({});
    router.replace(`/tisch/${newId}`);
  };

  const handleNachbestellen = () => {
    setActiveTable(tableId);
    router.push('/');
  };

  const handleBezahlen = () => {
    const selectedItems = tableItems
      .filter((i) => (selection[i.name] ?? 0) > 0)
      .map((i) => ({ name: i.name, qty: selection[i.name], price: i.price }));
    router.push({
      pathname: '/bezahlen',
      params: {
        due: selectionTotal.toFixed(2),
        tableId,
        selectedItems: JSON.stringify(selectedItems),
      },
    });
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* App Bar */}
      <View style={styles.appBar}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.appBarTitle}>Tisch {tableLabel}</Text>
        <TouchableOpacity style={styles.nachbestellenPill} onPress={handleNachbestellen}>
          <Text style={styles.nachbestellenText}>+ Nachbestellen</Text>
        </TouchableOpacity>
      </View>

      {/* Table Strip */}
      <TableStrip
        tables={tables}
        selected={tableId}
        busyTables={busyTables}
        onSelect={handleTableSwitch}
      />

      {/* Quick select pills */}
      <View style={styles.quickRow}>
        <Text style={styles.quickHint}>Wieviel wird gezahlt?</Text>
        <View style={styles.pills}>
          {(['Alle', 'Getränke', 'Essen', '↻'] as const).map((label) => (
            <TouchableOpacity
              key={label}
              style={styles.pill}
              onPress={() => {
                if (label === 'Alle') selectAll();
                else if (label === '↻') reset();
                else selectCategory(label);
              }}>
              <Text style={styles.pillText}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Items list */}
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {tableItems.length === 0 ? (
          <Text style={styles.empty}>Keine Bestellungen an diesem Tisch</Text>
        ) : (
          <View style={styles.card}>
            {tableItems.map((item, ri) => {
              const sel = selection[item.name] ?? 0;
              const partial = sel > 0 && sel < item.qty;
              const lineTotal = sel * item.price;
              const isSelected = sel > 0;

              const bonQty = boniertQtyOf(item);
              const payable = bonQty > 0;
              const maxSel = bonQty;
              return (
                <View
                  key={item.name}
                  style={[
                    styles.row,
                    ri > 0 && styles.rowBorder,
                    isSelected && styles.rowSelected,
                  ]}>
                  {/* Stepper */}
                  <View style={[styles.stepper, sel === maxSel && maxSel > 0 && styles.stepperFull, !payable && styles.stepperDisabled]}>
                    <TouchableOpacity
                      style={[styles.stepBtn, styles.stepBtnLeft]}
                      onPress={() => setQty(item.name, Math.max(0, sel - 1))}
                      disabled={sel === 0 || !payable}>
                      <Text style={[styles.stepBtnText, (sel === 0 || !payable) && styles.stepBtnDisabled]}>
                        −
                      </Text>
                    </TouchableOpacity>
                    <Text style={[styles.stepValue, sel === maxSel && maxSel > 0 && styles.stepValueFull]}>
                      {sel}
                      <Text style={styles.stepMax}>/{item.qty}</Text>
                    </Text>
                    <TouchableOpacity
                      style={[styles.stepBtn, styles.stepBtnRight]}
                      onPress={() => setQty(item.name, Math.min(maxSel, sel + 1))}
                      disabled={sel === maxSel || !payable}>
                      <Text style={[styles.stepBtnText, (sel === maxSel || !payable) && styles.stepBtnDisabled]}>
                        +
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Name + status */}
                  <View style={styles.middle}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text
                      style={[
                        styles.itemStatus,
                        bonQty > 0 ? styles.statusBoniert : styles.statusOrdered,
                      ]}>
                      {bonQty === item.qty ? '↑ boniert' : bonQty > 0 ? `↑ ${bonQty}/${item.qty} boniert` : '· bestellt'}
                      {partial && (
                        <Text style={styles.partialHint}>
                          {' '}· {item.qty - sel} bleibt offen
                        </Text>
                      )}
                    </Text>
                  </View>

                  {/* Line total */}
                  <View style={styles.totals}>
                    <Text style={[styles.lineTotal, sel === 0 && styles.lineTotalMuted]}>
                      {fmt(lineTotal)}
                    </Text>
                    {partial && (
                      <Text style={styles.lineTotalFull}>v. {fmt(item.qty * item.price)}</Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Table summary */}
        <View style={styles.tableSummary}>
          <Text style={styles.tableSummaryLabel}>Tisch-Summe gesamt</Text>
          <Text style={styles.tableSummaryValue}>{fmt(tableTotal)}</Text>
        </View>
      </ScrollView>

      {/* Bottom bar */}
      <View style={[styles.bar, { paddingBottom: 10 + insets.bottom }]}>
        <View style={styles.barLeft}>
          <Text style={styles.barCount}>{selectionCount} ausgewählt</Text>
          <Text style={styles.barTotal}>{fmt(selectionTotal)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.cta, selectionCount === 0 && styles.ctaDisabled]}
          onPress={handleBezahlen}
          disabled={selectionCount === 0}
          activeOpacity={0.8}>
          <Text style={styles.ctaText}>Bezahlen →</Text>
        </TouchableOpacity>
      </View>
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
  back: { fontSize: 24, color: BavColors.ink },
  appBarTitle: { fontSize: 20, fontWeight: '700', color: BavColors.ink },
  nachbestellenPill: {
    backgroundColor: BavColors.blue,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  nachbestellenText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexWrap: 'wrap',
    gap: 6,
  },
  quickHint: { fontSize: 13, color: BavColors.inkSoft },
  pills: { flexDirection: 'row', gap: 5 },
  pill: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: BavColors.paper,
  },
  pillText: { fontSize: 12 },
  scroll: { flex: 1 },
  scrollContent: { padding: 10, paddingBottom: 16 },
  empty: { textAlign: 'center', color: BavColors.inkSoft, marginTop: 24 },
  card: {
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
  rowSelected: { backgroundColor: 'rgba(37,99,174,0.06)' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 6,
    height: 32,
    backgroundColor: '#fff',
  },
  stepperFull: { backgroundColor: BavColors.blue },
  stepperDisabled: { opacity: 0.25 },
  stepBtn: {
    width: 26,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnLeft: {
    borderRightWidth: 1.5,
    borderRightColor: BavColors.ink,
  },
  stepBtnRight: {
    borderLeftWidth: 1.5,
    borderLeftColor: BavColors.ink,
  },
  stepBtnText: { fontSize: 18, fontWeight: '700', color: BavColors.ink },
  stepBtnDisabled: { opacity: 0.3 },
  stepValue: {
    width: 48,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: BavColors.ink,
  },
  stepValueFull: { color: '#fff' },
  stepMax: { fontSize: 12, fontWeight: '400', opacity: 0.6 },
  middle: { flex: 1 },
  itemName: { fontSize: 15, color: BavColors.ink },
  itemStatus: { fontSize: 11, marginTop: 1 },
  statusBoniert: { color: BavColors.green },
  statusOrdered: { color: BavColors.inkSoft },
  partialHint: { color: BavColors.blue },
  totals: { alignItems: 'flex-end' },
  lineTotal: { fontSize: 17, fontWeight: '700', color: BavColors.ink },
  lineTotalMuted: { color: BavColors.inkSoft },
  lineTotalFull: { fontSize: 10, color: BavColors.inkSoft, marginTop: 1 },
  tableSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  tableSummaryLabel: { fontSize: 13, color: BavColors.inkSoft },
  tableSummaryValue: { fontSize: 13, color: BavColors.inkSoft },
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
  barCount: { fontSize: 13, color: BavColors.inkSoft },
  barTotal: { fontSize: 24, fontWeight: '700', color: BavColors.ink },
  cta: {
    backgroundColor: BavColors.blue,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  ctaDisabled: { opacity: 0.4 },
  ctaText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
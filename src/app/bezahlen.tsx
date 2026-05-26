import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BavColors } from '@/constants/theme';
import { useConfig } from '@/store/config-store';
import { useHistory } from '@/store/history-store';
import { useOrders } from '@/store/order-store';

const fmt = (n: number) => (n < 0 ? '0,00' : n.toFixed(2).replace('.', ',')) + ' €';

type Field = 'customerPays' | 'received';

const NUMPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'] as const;

export default function BezahlenScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { due: dueStr, tableId, selectedItems: selectedItemsStr } = useLocalSearchParams<{
    due: string;
    tableId: string;
    selectedItems: string;
  }>();
  const { clearTable, removeItem } = useOrders();
  const { tables } = useConfig();
  const { addEntry } = useHistory();
  const tableLabel = tables.find((t) => t.id === tableId)?.label ?? tableId;

  const due = parseFloat(dueStr ?? '0');

  const [customerPays, setCustomerPays] = useState('');
  const [received, setReceived] = useState('');
  const [focused, setFocused] = useState<Field>('customerPays');

  const customerPaysNum = parseFloat(customerPays.replace(',', '.')) || 0;
  const receivedNum = parseFloat(received.replace(',', '.')) || 0;
  const tip = Math.max(0, customerPaysNum - due);
  const change = Math.max(0, receivedNum - customerPaysNum);

  const setFocusedValue = (val: string) => {
    if (focused === 'customerPays') setCustomerPays(val);
    else setReceived(val);
  };

  const getFocusedValue = () => (focused === 'customerPays' ? customerPays : received);

  const handleNumpad = (key: string) => {
    const current = getFocusedValue();
    if (key === '⌫') {
      setFocusedValue(current.slice(0, -1));
    } else if (key === ',') {
      if (!current.includes(',')) setFocusedValue(current + ',');
    } else {
      // Prevent more than 2 decimal places
      const commaIdx = current.indexOf(',');
      if (commaIdx !== -1 && current.length - commaIdx > 2) return;
      setFocusedValue(current + key);
    }
  };

  const setQuickAmount = (amount: number) => {
    const str = amount.toFixed(2).replace('.', ',');
    setFocusedValue(str);
  };

  const handleBezahlt = () => {
    try {
      const selectedItems: { name: string; qty: number; price: number }[] = JSON.parse(selectedItemsStr ?? '[]');
      addEntry({
        tableLabel,
        timestamp: Date.now(),
        items: selectedItems,
        due,
        customerPays: customerPaysNum,
        received: receivedNum,
        change,
        tip,
      });
      selectedItems.forEach(({ name, qty }) => {
        for (let i = 0; i < qty; i++) {
          removeItem(tableId, name);
        }
      });
    } catch {
      clearTable(tableId);
    }
    router.dismissAll();
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* App Bar */}
      <View style={styles.appBar}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.appBarTitle}>Bezahlen</Text>
        <View style={styles.tablePill}>
          <Text style={styles.tablePillText}>Tisch {tableLabel}</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* Amounts panel */}
        <View style={styles.panel}>
          {/* Zu zahlen — fixed */}
          <View style={styles.amountRow}>
            <Text style={styles.amountLabel}>Zu zahlen</Text>
            <Text style={styles.amountFixed}>{fmt(due)}</Text>
          </View>

          {/* Kunde zahlt — editable */}
          <TouchableOpacity
            style={styles.amountRow}
            onPress={() => setFocused('customerPays')}
            activeOpacity={0.8}>
            <View style={styles.amountLabelGroup}>
              <Text style={styles.amountLabel}>Kunde zahlt</Text>
              {tip > 0 && (
                <Text style={styles.tipHint}>+ {fmt(tip)} Trinkgeld</Text>
              )}
            </View>
            <View style={[styles.inputBox, focused === 'customerPays' && styles.inputBoxFocused]}>
              <Text style={[styles.inputText, focused === 'customerPays' && styles.inputTextFocused]}>
                {customerPays ? customerPays + ' €' : '0,00 €'}
              </Text>
              {focused === 'customerPays' && <View style={styles.cursor} />}
            </View>
          </TouchableOpacity>

          {/* Erhalten — editable */}
          <TouchableOpacity
            style={styles.amountRow}
            onPress={() => setFocused('received')}
            activeOpacity={0.8}>
            <Text style={styles.amountLabel}>Erhalten</Text>
            <View style={[styles.inputBox, focused === 'received' && styles.inputBoxFocused]}>
              <Text style={[styles.inputText, focused === 'received' && styles.inputTextFocused]}>
                {received ? received + ' €' : '0,00 €'}
              </Text>
              {focused === 'received' && <View style={styles.cursor} />}
            </View>
          </TouchableOpacity>

          {/* Wechselgeld */}
          <View style={[styles.amountRow, styles.changeRow]}>
            <Text style={styles.changeLabel}>Wechselgeld</Text>
            <Text style={[styles.changeValue, change > 0 && styles.changePositive]}>
              {fmt(change)}
            </Text>
          </View>
        </View>

        {/* Quick cash */}
        <View style={styles.quickSection}>
          <Text style={styles.quickLabel}>
            Schnellauswahl {focused === 'customerPays' ? 'Kunde zahlt' : 'Erhalten'}
          </Text>
          <View style={styles.quickRow}>
            {[
              { label: 'Passend', value: due },
              { label: '50 €', value: 50 },
              { label: '100 €', value: 100 },
              { label: '200 €', value: 200 },
            ].map((b) => {
              const currentNum = focused === 'customerPays' ? customerPaysNum : receivedNum;
              const isActive = Math.abs(currentNum - b.value) < 0.01 && currentNum > 0;
              return (
                <TouchableOpacity
                  key={b.label}
                  style={[styles.quickBtn, isActive && styles.quickBtnActive]}
                  onPress={() => setQuickAmount(b.value)}
                  activeOpacity={0.7}>
                  <Text style={[styles.quickBtnText, isActive && styles.quickBtnTextActive]}>
                    {b.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Numpad */}
        <View style={styles.numpad}>
          {NUMPAD_KEYS.map((k) => (
            <TouchableOpacity
              key={k}
              style={styles.numKey}
              onPress={() => handleNumpad(k)}
              activeOpacity={0.65}>
              <Text style={styles.numKeyText}>{k}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Bottom bar */}
      <View style={[styles.bar, { paddingBottom: 10 + insets.bottom }]}>
        <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()}>
          <Text style={styles.cancelText}>Abbrechen</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }} />
        <TouchableOpacity
          style={styles.cta}
          onPress={handleBezahlt}
          activeOpacity={0.8}>
          <Text style={styles.ctaText}>Bezahlt ✓</Text>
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
  tablePill: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: BavColors.paper,
  },
  tablePillText: { fontSize: 13 },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, gap: 12, paddingBottom: 16 },
  panel: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    padding: 12,
    gap: 10,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  amountLabelGroup: { gap: 2 },
  amountLabel: { fontSize: 15, color: BavColors.inkSoft },
  amountFixed: { fontSize: 26, fontWeight: '700', color: BavColors.ink },
  tipHint: { fontSize: 11, color: BavColors.green },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    minWidth: 130,
    justifyContent: 'flex-end',
    backgroundColor: BavColors.paper,
  },
  inputBoxFocused: {
    borderWidth: 2,
    borderColor: BavColors.blue,
    shadowColor: BavColors.blue,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  inputText: { fontSize: 22, fontWeight: '700', color: BavColors.ink },
  inputTextFocused: { color: BavColors.blue },
  cursor: {
    width: 2,
    height: 20,
    backgroundColor: BavColors.blue,
    marginLeft: 2,
  },
  changeRow: {
    borderTopWidth: 1.5,
    borderTopColor: BavColors.ink,
    paddingTop: 10,
    marginTop: 2,
  },
  changeLabel: { fontSize: 18, fontWeight: '700', color: BavColors.ink },
  changeValue: { fontSize: 32, fontWeight: '700', color: BavColors.ink },
  changePositive: { color: BavColors.green },
  quickSection: { gap: 6 },
  quickLabel: { fontSize: 13, color: BavColors.inkSoft },
  quickRow: { flexDirection: 'row', gap: 6 },
  quickBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 6,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: BavColors.paper,
  },
  quickBtnActive: { backgroundColor: BavColors.blue },
  quickBtnText: { fontSize: 14, fontWeight: '600', color: BavColors.ink },
  quickBtnTextActive: { color: '#fff' },
  numpad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  numKey: {
    width: '30%',
    flexGrow: 1,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 6,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#fff',
    minHeight: 52,
    justifyContent: 'center',
  },
  numKeyText: { fontSize: 24, fontWeight: '700', color: BavColors.ink },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1.5,
    borderTopColor: BavColors.ink,
    backgroundColor: '#fff',
  },
  cancelBtn: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: BavColors.paper,
  },
  cancelText: { fontSize: 15, color: BavColors.ink },
  cta: {
    backgroundColor: BavColors.blue,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  ctaText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});

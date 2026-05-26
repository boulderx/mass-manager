import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { BavColors } from '@/constants/theme';
import type { OrderItem } from '@/store/order-store';

type Props = {
  items: OrderItem[];
  onConfirm: () => void;
  label?: string;
};

export function OrderBar({ items, onConfirm, label = 'Fertig' }: Props) {
  const count = items.reduce((s, i) => s + i.qty, 0);
  const total = items.reduce((s, i) => s + i.qty * i.price, 0);
  const fmt = (n: number) => n.toFixed(2).replace('.', ',') + ' €';

  return (
    <View style={styles.bar}>
      {items.length > 0 && (
        <View style={styles.itemList}>
          {items.map((item) => (
            <View key={item.name} style={styles.itemRow}>
              <Text style={styles.itemName}>
                {item.qty}× {item.name}
              </Text>
              <Text style={styles.itemTotal}>{fmt(item.qty * item.price)}</Text>
            </View>
          ))}
        </View>
      )}
      <View style={styles.bottom}>
        <View style={styles.info}>
          <Text style={styles.count}>{count} Artikel</Text>
          <Text style={styles.total}>{fmt(total)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.cta, count === 0 && styles.ctaDisabled]}
          onPress={onConfirm}
          disabled={count === 0}
          activeOpacity={0.8}>
          <Text style={styles.ctaText}>{label}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderTopWidth: 1.5,
    borderTopColor: BavColors.ink,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 10,
  },
  itemList: {
    paddingBottom: 6,
    marginBottom: 6,
    borderBottomWidth: 1.5,
    borderBottomColor: BavColors.ink,
    borderStyle: 'dashed',
    gap: 2,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 1,
  },
  itemName: {
    fontSize: 14,
    color: BavColors.ink,
  },
  itemTotal: {
    fontSize: 14,
    color: BavColors.ink,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  info: {
    flex: 1,
  },
  count: {
    fontSize: 13,
    color: BavColors.inkSoft,
  },
  total: {
    fontSize: 22,
    fontWeight: '700',
    color: BavColors.ink,
  },
  cta: {
    backgroundColor: BavColors.blue,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  ctaDisabled: {
    opacity: 0.4,
  },
  ctaText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});
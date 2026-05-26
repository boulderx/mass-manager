import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';

import { BavColors } from '@/constants/theme';

type Props = {
  name: string;
  price: number;
  qty: number;
  isBeer?: boolean;
  big?: boolean;
  style?: ViewStyle;
  onAdd: () => void;
  onRemove: () => void;
};

export function ItemTile({ name, price, qty, isBeer = false, big = false, style, onAdd, onRemove }: Props) {
  const fmt = (n: number) => n.toFixed(2).replace('.', ',') + ' €';

  return (
    <TouchableOpacity
      style={[styles.tile, isBeer && styles.tileBeer, big && styles.tileBig, style]}
      onPress={onAdd}
      activeOpacity={0.75}>
      <Text style={[styles.name, big && styles.nameBig]} numberOfLines={2}>
        {name}
      </Text>
      <View style={styles.bottomRow}>
        <Text style={styles.price}>{fmt(price)}</Text>
        {qty > 0 && (
          <View style={styles.controls}>
            <TouchableOpacity
              style={[styles.minusBtn, big ? styles.minusBtnBig : styles.minusBtnSmall]}
              onPress={onRemove}
              hitSlop={4}>
              <Text style={[styles.minusBtnText, !big && styles.minusBtnTextSmall]}>−</Text>
            </TouchableOpacity>
            <View style={[styles.qtyPill, big ? styles.qtyPillBig : styles.qtyPillSmall]}>
              <Text style={[styles.qtyText, !big && styles.qtyTextSmall]}>{qty}</Text>
            </View>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    backgroundColor: '#fff',
    padding: 8,
    minHeight: 68,
    justifyContent: 'space-between',
  },
  tileBeer: {
    backgroundColor: BavColors.beerTile,
  },
  tileBig: {
    minHeight: 96,
  },
  name: {
    fontSize: 14,
    color: BavColors.ink,
    lineHeight: 18,
  },
  nameBig: {
    fontSize: 18,
    fontWeight: '700',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 4,
  },
  price: {
    fontSize: 12,
    color: BavColors.inkSoft,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 4,
  },
  minusBtn: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 6,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  minusBtnBig: {
    width: 30,
    minHeight: 28,
  },
  minusBtnSmall: {
    width: 24,
    minHeight: 24,
  },
  minusBtnText: {
    fontSize: 20,
    fontWeight: '700',
    color: BavColors.ink,
    lineHeight: 22,
  },
  minusBtnTextSmall: {
    fontSize: 17,
    lineHeight: 19,
  },
  qtyPill: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 6,
    backgroundColor: BavColors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyPillBig: {
    minWidth: 32,
    minHeight: 28,
    paddingHorizontal: 7,
  },
  qtyPillSmall: {
    minWidth: 24,
    minHeight: 24,
    paddingHorizontal: 5,
  },
  qtyText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  qtyTextSmall: {
    fontSize: 14,
  },
});
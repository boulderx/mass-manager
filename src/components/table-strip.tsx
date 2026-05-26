import { useRef } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { BavColors } from '@/constants/theme';
import type { TableConfig } from '@/store/config-store';

type Props = {
  tables: TableConfig[];
  selected: string | null;
  busyTables?: string[];
  onSelect: (tableId: string) => void;
};

export function TableStrip({ tables, selected, busyTables = [], onSelect }: Props) {
  const listRef = useRef<FlatList>(null);

  const scrollToSelected = (index: number) => {
    listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.3 });
  };

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={tables}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: table, index }) => {
          const isSelected = table.id === selected;
          const isBusy = busyTables.includes(table.id);
          return (
            <TouchableOpacity
              style={[styles.tile, isBusy && styles.tileBusy, isSelected && styles.tileSelected]}
              onPress={() => {
                onSelect(table.id);
                scrollToSelected(index);
              }}
              activeOpacity={0.7}>
              <Text style={[styles.label, isSelected && styles.labelSelected]}>{table.label}</Text>
              {isBusy && <View style={styles.busyDot} />}
            </TouchableOpacity>
          );
        }}
      />
      <View style={styles.fadeRight} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: 1.5,
    borderBottomColor: BavColors.ink,
    borderStyle: 'dashed',
    position: 'relative',
  },
  list: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  tile: {
    minWidth: 38,
    height: 38,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tileBusy: {
    backgroundColor: BavColors.beerTile,
    borderColor: BavColors.blue,
  },
  tileSelected: {
    borderColor: BavColors.blue,
    borderWidth: 2.5,
  },
  busyDot: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: BavColors.blue,
  },
  label: {
    fontWeight: '700',
    fontSize: 14,
    color: BavColors.ink,
  },
  labelSelected: {
    color: BavColors.ink,
  },
  fadeRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 32,
    backgroundColor: 'transparent',
  },
});
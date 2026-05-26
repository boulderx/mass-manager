import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BurgerMenu } from '@/components/burger-menu';
import { ItemTile } from '@/components/item-tile';
import { OrderBar } from '@/components/order-bar';
import { TableStrip } from '@/components/table-strip';
import type { Category } from '@/constants/menu';
import { BavColors } from '@/constants/theme';
import { menuItemsByCategory, useConfig } from '@/store/config-store';
import { useOrders } from '@/store/order-store';

const CATEGORIES: Category[] = ['Getränke', 'Essen', 'Andere'];

export default function BestellenScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { orders, activeTable, setActiveTable, addItem, removeItem } = useOrders();
  const { menuItems, tables } = useConfig();
  const [category, setCategory] = useState<Category>('Getränke');
  const [menuOpen, setMenuOpen] = useState(false);

  const pad = 20;
  const gap2 = 8;
  const gap3 = 7;
  const tileW2 = (width - pad - gap2) / 2;
  const tileW3 = (width - pad - gap3 * 2) / 3;

  const tableItems = activeTable ? (orders[activeTable] ?? []) : [];
  const busyTables = Object.keys(orders).filter((id) => (orders[id]?.length ?? 0) > 0);

  const handleTablePress = (tableId: string) => {
    setActiveTable(tableId);
  };

  const getQty = (name: string) => tableItems.find((i) => i.name === name)?.qty ?? 0;

  const handleConfirm = () => {
    if (!activeTable) return;
    setActiveTable(null);
  };

  const activeTableLabel = tables.find((t) => t.id === activeTable)?.label ?? null;

  const drinksItems = menuItemsByCategory(menuItems, 'Getränke');
  const heroItems = drinksItems.slice(0, 4);
  const otherDrinks = drinksItems.slice(4);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* App Bar */}
      <View style={styles.appBar}>
        <TouchableOpacity
          style={[styles.tablePill, !activeTable && styles.tablePillEmpty]}
          onPress={() => activeTable && router.push(`/tisch/${activeTable}`)}>
          <Text style={[styles.tablePillText, !activeTable && styles.tablePillTextEmpty]}>
            {activeTableLabel ? `T ${activeTableLabel}` : 'Kein Tisch'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.appBarTitle}>Mass Manager</Text>
        <TouchableOpacity style={styles.menuBtn} onPress={() => setMenuOpen(true)}>
          <Text style={styles.menuBtnText}>≡</Text>
        </TouchableOpacity>
      </View>

      {/* Table Strip */}
      <TableStrip
        tables={tables}
        selected={activeTable}
        busyTables={busyTables}
        onSelect={handleTablePress}
      />

      {/* Segment Control */}
      <View style={styles.segmentRow}>
        {CATEGORIES.map((cat, i) => (
          <TouchableOpacity
            key={cat}
            style={[
              styles.segment,
              category === cat && styles.segmentActive,
              i === 0 && styles.segmentFirst,
              i === CATEGORIES.length - 1 && styles.segmentLast,
            ]}
            onPress={() => setCategory(cat)}>
            <Text style={[styles.segmentText, category === cat && styles.segmentTextActive]}>
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Item Grid */}
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {category === 'Getränke' ? (
          <>
            {/* Hero 2-col Maß tiles */}
            <View style={styles.grid2}>
              {heroItems.map((item) => (
                <ItemTile
                  key={item.id}
                  name={item.name}
                  price={item.price}
                  qty={activeTable ? getQty(item.name) : 0}
                  isBeer
                  big
                  style={{ width: tileW2 }}
                  onAdd={() => activeTable && addItem(activeTable, item)}
                  onRemove={() => activeTable && removeItem(activeTable, item.name)}
                />
              ))}
            </View>
            {/* 3-col smaller drink tiles */}
            <View style={styles.grid3}>
              {otherDrinks.map((item) => (
                <ItemTile
                  key={item.id}
                  name={item.name}
                  price={item.price}
                  qty={activeTable ? getQty(item.name) : 0}
                  style={{ width: tileW3 }}
                  onAdd={() => activeTable && addItem(activeTable, item)}
                  onRemove={() => activeTable && removeItem(activeTable, item.name)}
                />
              ))}
            </View>
          </>
        ) : (
          <View style={styles.grid2}>
            {menuItemsByCategory(menuItems, category).map((item) => (
              <ItemTile
                key={item.id}
                name={item.name}
                price={item.price}
                qty={activeTable ? getQty(item.name) : 0}
                style={{ width: tileW2 }}
                onAdd={() => activeTable && addItem(activeTable, item)}
                onRemove={() => activeTable && removeItem(activeTable, item.name)}
              />
            ))}
          </View>
        )}

        {!activeTable && (
          <Text style={styles.noTableHint}>Wähle zuerst einen Tisch aus</Text>
        )}
      </ScrollView>

      {/* Order Bar */}
      <OrderBar items={tableItems} onConfirm={handleConfirm} />

      <BurgerMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: BavColors.paper,
  },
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
  tablePill: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: BavColors.blue,
  },
  tablePillEmpty: {
    backgroundColor: BavColors.paper,
  },
  tablePillText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  tablePillTextEmpty: {
    color: BavColors.inkSoft,
  },
  appBarTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: BavColors.ink,
  },
  menuBtn: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: BavColors.paper,
  },
  menuBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: BavColors.ink,
  },
  segmentRow: {
    flexDirection: 'row',
    marginHorizontal: 10,
    marginVertical: 8,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderRightWidth: 1.5,
    borderRightColor: BavColors.ink,
  },
  segmentFirst: {},
  segmentLast: {
    borderRightWidth: 0,
  },
  segmentActive: {
    backgroundColor: BavColors.blue,
  },
  segmentText: {
    fontSize: 15,
    fontWeight: '700',
    color: BavColors.ink,
  },
  segmentTextActive: {
    color: '#fff',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 10,
    gap: 8,
    paddingBottom: 16,
  },
  grid2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  grid3: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 8,
  },
  noTableHint: {
    textAlign: 'center',
    color: BavColors.inkSoft,
    fontSize: 14,
    marginTop: 24,
  },
});
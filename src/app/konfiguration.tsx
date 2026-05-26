import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { SortableList } from '@/components/sortable-list';
import type { SortableRenderItemParams } from '@/components/sortable-list';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BavColors } from '@/constants/theme';
import type { Category } from '@/constants/menu';
import { menuItemsByCategory, useConfig } from '@/store/config-store';
import type { MenuItemConfig, TableConfig } from '@/store/config-store';
import { useOrders } from '@/store/order-store';

const fmt = (n: number) =>
  n.toFixed(2).replace('.', ',') + ' €';

const DANGER = '#c14a3a';

// ---------- Artikel Tab ----------

type ArtikelModalState =
  | { mode: 'add' }
  | { mode: 'edit'; item: MenuItemConfig };

function ArtikelTab() {
  const {
    menuItems,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    deleteAllMenuItemsByCategory,
    reorderMenuItems,
  } = useConfig();
  const { orders } = useOrders();
  const insets = useSafeAreaInsets();
  const [selectedCat, setSelectedCat] = useState<Category>('Getränke');
  const [modal, setModal] = useState<ArtikelModalState | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');

  const CATS: Category[] = ['Getränke', 'Essen', 'Andere'];

  const allOrderedNames = new Set(
    Object.values(orders).flatMap((items) => items.map((i) => i.name))
  );
  const isItemLocked = (item: MenuItemConfig) => allOrderedNames.has(item.name);

  const openAdd = () => {
    setEditName('');
    setEditPrice('');
    setModal({ mode: 'add' });
  };

  const openEdit = (item: MenuItemConfig) => {
    setEditName(item.name);
    setEditPrice(item.price.toFixed(2).replace('.', ','));
    setModal({ mode: 'edit', item });
  };

  const handleSave = () => {
    const name = editName.trim();
    const price = parseFloat(editPrice.replace(',', '.'));
    if (!name) {
      Alert.alert('Fehler', 'Name darf nicht leer sein.');
      return;
    }
    if (isNaN(price) || price < 0) {
      Alert.alert('Fehler', 'Ungültiger Preis.');
      return;
    }
    if (modal?.mode === 'add') {
      addMenuItem({ name, price, cat: selectedCat });
    } else if (modal?.mode === 'edit') {
      updateMenuItem(modal.item.id, { name, price });
    }
    setModal(null);
  };

  const handleDelete = (item: MenuItemConfig) => {
    Alert.alert(
      'Artikel löschen',
      `"${item.name}" wirklich löschen?`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Löschen', style: 'destructive', onPress: () => deleteMenuItem(item.id) },
      ]
    );
  };

  const handleDeleteAll = () => {
    const deletable = menuItemsByCategory(menuItems, selectedCat).filter(
      (item) => !isItemLocked(item)
    );
    if (deletable.length === 0) {
      Alert.alert('Nichts zu löschen', 'Alle Artikel dieser Kategorie sind derzeit in Verwendung.');
      return;
    }
    Alert.alert(
      'Alle löschen',
      `${deletable.length} Artikel aus "${selectedCat}" löschen? (In Verwendung bleiben erhalten.)`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Alle löschen',
          style: 'destructive',
          onPress: () => {
            const lockedIds = new Set(
              menuItemsByCategory(menuItems, selectedCat)
                .filter((item) => isItemLocked(item))
                .map((item) => item.id)
            );
            if (lockedIds.size === 0) {
              deleteAllMenuItemsByCategory(selectedCat);
            } else {
              deletable.forEach((item) => deleteMenuItem(item.id));
            }
          },
        },
      ]
    );
  };

  const catItems = menuItemsByCategory(menuItems, selectedCat);

  return (
    <View style={styles.tabContent}>
      {/* Category pills */}
      <View style={styles.pillRow}>
        {CATS.map((cat) => {
          const count = menuItemsByCategory(menuItems, cat).length;
          const active = cat === selectedCat;
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.catPill, active && styles.catPillActive]}
              onPress={() => setSelectedCat(cat)}>
              <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                {cat} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <SortableList
        style={styles.listScroll}
        contentContainerStyle={styles.listContent}
        data={catItems}
        keyExtractor={(item) => item.id}
        onDragEnd={({ data: newCatItems }) => {
          const next = [...menuItems];
          let catIdx = 0;
          for (let i = 0; i < next.length; i++) {
            if (next[i].cat === selectedCat) next[i] = newCatItems[catIdx++];
          }
          reorderMenuItems(next);
        }}
        ItemSeparatorComponent={() => <View style={{ height: 6 }} />}
        ListEmptyComponent={<Text style={styles.emptyHint}>Keine Artikel in dieser Kategorie</Text>}
        renderItem={({ item, drag, isActive }: SortableRenderItemParams<MenuItemConfig>) => {
          const locked = isItemLocked(item);
          return (
            <View style={[styles.row, locked && styles.rowLocked, isActive && styles.rowDragging]}>
              <TouchableOpacity
                style={styles.dragHandle}
                onLongPress={locked ? undefined : drag}
                delayLongPress={200}
                disabled={locked}>
                <Text style={styles.dragIcon}>≡</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.rowMain}
                onPress={() => !locked && openEdit(item)}
                disabled={locked}>
                <Text style={styles.rowName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.rowPrice}>{fmt(item.price)}</Text>
              </TouchableOpacity>
              {locked ? (
                <Text style={styles.lockIcon}>🔒</Text>
              ) : (
                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                  <Text style={styles.deleteBtnText}>×</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        }}
      />

      {/* Footer buttons */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Text style={styles.addBtnText}>+ Artikel hinzufügen</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteAllBtn} onPress={handleDeleteAll}>
          <Text style={styles.deleteAllBtnText}>Alle löschen</Text>
        </TouchableOpacity>
      </View>

      {/* Add / Edit Modal */}
      <Modal
        visible={modal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setModal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {modal?.mode === 'add' ? 'Artikel hinzufügen' : 'Artikel bearbeiten'}
            </Text>
            <Text style={styles.modalLabel}>Name</Text>
            <TextInput
              style={styles.modalInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="z.B. Maß Hell"
              placeholderTextColor={BavColors.inkSoft}
              autoFocus
              returnKeyType="next"
            />
            <Text style={styles.modalLabel}>Preis</Text>
            <TextInput
              style={styles.modalInput}
              value={editPrice}
              onChangeText={setEditPrice}
              placeholder="z.B. 14,80"
              placeholderTextColor={BavColors.inkSoft}
              keyboardType="decimal-pad"
              returnKeyType="done"
              onSubmitEditing={handleSave}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setModal(null)}>
                <Text style={styles.modalCancelText}>Abbrechen</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={handleSave}>
                <Text style={styles.modalSaveText}>Speichern</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ---------- Tische Tab ----------

function TischeTab() {
  const { tables, addTable, updateTable, deleteTable, reorderTables } = useConfig();
  const { orders } = useOrders();
  const insets = useSafeAreaInsets();
  const [modal, setModal] = useState<{ mode: 'add' } | { mode: 'edit'; table: TableConfig } | null>(null);
  const [editLabel, setEditLabel] = useState('');

  const isTableLocked = (table: TableConfig) => (orders[table.id]?.length ?? 0) > 0;

  const openAdd = () => {
    setEditLabel('');
    setModal({ mode: 'add' });
  };

  const openEdit = (table: TableConfig) => {
    setEditLabel(table.label);
    setModal({ mode: 'edit', table });
  };

  const handleSave = () => {
    const label = editLabel.trim();
    if (!label) {
      Alert.alert('Fehler', 'Bezeichnung darf nicht leer sein.');
      return;
    }
    if (modal?.mode === 'add') {
      addTable(label);
    } else if (modal?.mode === 'edit') {
      updateTable(modal.table.id, label);
    }
    setModal(null);
  };

  const handleDelete = (table: TableConfig) => {
    Alert.alert(
      'Tisch löschen',
      `Tisch "${table.label}" wirklich löschen?`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Löschen', style: 'destructive', onPress: () => deleteTable(table.id) },
      ]
    );
  };

  const handleDeleteAll = () => {
    const deletable = tables.filter((t) => !isTableLocked(t));
    if (deletable.length === 0) {
      Alert.alert('Nichts zu löschen', 'Alle Tische haben noch offene Bestellungen.');
      return;
    }
    Alert.alert(
      'Alle löschen',
      `${deletable.length} Tische ohne Bestellungen löschen?`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Alle löschen',
          style: 'destructive',
          onPress: () => deletable.forEach((t) => deleteTable(t.id)),
        },
      ]
    );
  };

  return (
    <View style={styles.tabContent}>
      <SortableList
        style={styles.listScroll}
        contentContainerStyle={styles.listContent}
        data={tables}
        keyExtractor={(t) => t.id}
        onDragEnd={({ data }) => reorderTables(data)}
        ItemSeparatorComponent={() => <View style={{ height: 6 }} />}
        ListEmptyComponent={<Text style={styles.emptyHint}>Keine Tische konfiguriert</Text>}
        renderItem={({ item: table, drag, isActive }: SortableRenderItemParams<TableConfig>) => {
          const locked = isTableLocked(table);
          return (
            <View style={[styles.row, locked && styles.rowLocked, isActive && styles.rowDragging]}>
              <TouchableOpacity
                style={styles.dragHandle}
                onLongPress={locked ? undefined : drag}
                delayLongPress={200}
                disabled={locked}>
                <Text style={styles.dragIcon}>≡</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.rowMain}
                onPress={() => !locked && openEdit(table)}
                disabled={locked}>
                <Text style={[styles.rowName, styles.rowNameLarge]}>{table.label}</Text>
              </TouchableOpacity>
              {locked ? (
                <Text style={styles.lockIcon}>🔒</Text>
              ) : (
                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(table)}>
                  <Text style={styles.deleteBtnText}>×</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        }}
      />

      {/* Footer buttons */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Text style={styles.addBtnText}>+ Tisch hinzufügen</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteAllBtn} onPress={handleDeleteAll}>
          <Text style={styles.deleteAllBtnText}>Alle löschen</Text>
        </TouchableOpacity>
      </View>

      {/* Add / Edit Modal */}
      <Modal
        visible={modal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setModal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {modal?.mode === 'add' ? 'Tisch hinzufügen' : 'Tisch bearbeiten'}
            </Text>
            <Text style={styles.modalLabel}>Bezeichnung</Text>
            <TextInput
              style={styles.modalInput}
              value={editLabel}
              onChangeText={setEditLabel}
              placeholder="z.B. 1 oder A1"
              placeholderTextColor={BavColors.inkSoft}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSave}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setModal(null)}>
                <Text style={styles.modalCancelText}>Abbrechen</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={handleSave}>
                <Text style={styles.modalSaveText}>Speichern</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ---------- Root Screen ----------

type MainTab = 'artikel' | 'tische';

export default function KonfigurationScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<MainTab>('artikel');

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* App Bar */}
      <View style={styles.appBar}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Einstellungen</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Main tab selector */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'artikel' && styles.tabBtnActive]}
          onPress={() => setTab('artikel')}>
          <Text style={[styles.tabBtnText, tab === 'artikel' && styles.tabBtnTextActive]}>
            Artikel
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, styles.tabBtnLast, tab === 'tische' && styles.tabBtnActive]}
          onPress={() => setTab('tische')}>
          <Text style={[styles.tabBtnText, tab === 'tische' && styles.tabBtnTextActive]}>
            Tische
          </Text>
        </TouchableOpacity>
      </View>

      {tab === 'artikel' ? <ArtikelTab /> : <TischeTab />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BavColors.paper },

  // App bar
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
  back: { fontSize: 24, color: BavColors.ink, width: 40 },
  title: { fontSize: 20, fontWeight: '700', color: BavColors.ink },

  // Main tab selector
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 12,
    marginVertical: 10,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    overflow: 'hidden',
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderRightWidth: 1.5,
    borderRightColor: BavColors.ink,
  },
  tabBtnLast: { borderRightWidth: 0 },
  tabBtnActive: { backgroundColor: BavColors.blue },
  tabBtnText: { fontSize: 15, fontWeight: '700', color: BavColors.ink },
  tabBtnTextActive: { color: '#fff' },

  // Tab content
  tabContent: { flex: 1 },

  // Category pills (Artikel tab)
  pillRow: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  catPill: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#fff',
  },
  catPillActive: { backgroundColor: BavColors.blue },
  catPillText: { fontSize: 13, fontWeight: '600', color: BavColors.ink },
  catPillTextActive: { color: '#fff' },

  // List
  listScroll: { flex: 1 },
  listContent: { paddingHorizontal: 12, paddingBottom: 12 },
  emptyHint: { color: BavColors.inkSoft, textAlign: 'center', marginTop: 24, fontSize: 14 },

  // Row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  rowLocked: { opacity: 0.45 },
  rowDragging: {
    backgroundColor: BavColors.beerTile,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 6,
  },
  dragHandle: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragIcon: { fontSize: 20, color: BavColors.inkSoft },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowName: { fontSize: 15, color: BavColors.ink, flex: 1 },
  rowNameLarge: { fontSize: 18, fontWeight: '700' },
  rowPrice: { fontSize: 14, color: BavColors.inkSoft, flexShrink: 0 },
  lockIcon: { fontSize: 16, marginLeft: 2 },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: DANGER,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  deleteBtnText: { fontSize: 20, color: DANGER, lineHeight: 22 },

  // Footer
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,
    borderTopWidth: 1.5,
    borderTopColor: BavColors.ink,
    backgroundColor: '#fff',
  },
  addBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: BavColors.blue,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: BavColors.blue,
  },
  addBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  deleteAllBtn: {
    borderWidth: 1.5,
    borderColor: DANGER,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  deleteAllBtnText: { fontSize: 15, fontWeight: '600', color: DANGER },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    padding: 20,
    gap: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: BavColors.ink, marginBottom: 4 },
  modalLabel: { fontSize: 13, color: BavColors.inkSoft },
  modalInput: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: BavColors.ink,
    backgroundColor: BavColors.paper,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  modalCancel: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: BavColors.paper,
  },
  modalCancelText: { fontSize: 15, color: BavColors.ink },
  modalSave: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: BavColors.blue,
  },
  modalSaveText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});
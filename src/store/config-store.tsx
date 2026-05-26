import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { ANDERE, DRINKS, FOOD } from '@/constants/menu';
import type { Category } from '@/constants/menu';

export type { Category };

export type MenuItemConfig = { id: string; name: string; price: number; cat: Category };
export type TableConfig = { id: string; label: string };

type ConfigStore = {
  menuItems: MenuItemConfig[];
  tables: TableConfig[];
  addMenuItem: (item: Omit<MenuItemConfig, 'id'>) => void;
  updateMenuItem: (id: string, updates: { name?: string; price?: number }) => void;
  deleteMenuItem: (id: string) => void;
  deleteAllMenuItemsByCategory: (cat: Category) => void;
  reorderMenuItems: (newOrder: MenuItemConfig[]) => void;
  addTable: (label: string) => void;
  updateTable: (id: string, label: string) => void;
  deleteTable: (id: string) => void;
  clearAllTables: () => void;
  reorderTables: (newOrder: TableConfig[]) => void;
};

const STORAGE_KEY = 'mass-manager-config';

const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

const defaultMenuItems = (): MenuItemConfig[] =>
  [...DRINKS, ...FOOD, ...ANDERE].map((item) => ({ ...item, id: genId() }));

const defaultTables = (): TableConfig[] =>
  Array.from({ length: 30 }, (_, i) => ({ id: genId(), label: String(i + 1) }));

const ConfigContext = createContext<ConfigStore | null>(null);

export function ConfigProvider({ children }: { children: React.ReactNode }) {
  const [menuItems, setMenuItems] = useState<MenuItemConfig[]>([]);
  const [tables, setTables] = useState<TableConfig[]>([]);
  const hydrated = useRef(false);
  // Mirrors of state for use inside callbacks without stale closure issues
  const menuItemsRef = useRef<MenuItemConfig[]>([]);
  const tablesRef = useRef<TableConfig[]>([]);

  const syncMenuItems = (next: MenuItemConfig[]) => {
    menuItemsRef.current = next;
    setMenuItems(next);
  };
  const syncTables = (next: TableConfig[]) => {
    tablesRef.current = next;
    setTables(next);
  };

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed.menuItems && parsed.tables) {
            syncMenuItems(parsed.menuItems);
            syncTables(parsed.tables);
            hydrated.current = true;
            return;
          }
        } catch {}
      }
      const items = defaultMenuItems();
      const tbls = defaultTables();
      syncMenuItems(items);
      syncTables(tbls);
      hydrated.current = true;
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useCallback((items: MenuItemConfig[], tbls: TableConfig[]) => {
    if (hydrated.current) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ menuItems: items, tables: tbls }));
    }
  }, []);

  const addMenuItem = useCallback(
    (item: Omit<MenuItemConfig, 'id'>) => {
      const next = [...menuItemsRef.current, { ...item, id: genId() }];
      syncMenuItems(next);
      save(next, tablesRef.current);
    },
    [save]
  );

  const updateMenuItem = useCallback(
    (id: string, updates: { name?: string; price?: number }) => {
      const next = menuItemsRef.current.map((m) => (m.id === id ? { ...m, ...updates } : m));
      syncMenuItems(next);
      save(next, tablesRef.current);
    },
    [save]
  );

  const deleteMenuItem = useCallback(
    (id: string) => {
      const next = menuItemsRef.current.filter((m) => m.id !== id);
      syncMenuItems(next);
      save(next, tablesRef.current);
    },
    [save]
  );

  const deleteAllMenuItemsByCategory = useCallback(
    (cat: Category) => {
      const next = menuItemsRef.current.filter((m) => m.cat !== cat);
      syncMenuItems(next);
      save(next, tablesRef.current);
    },
    [save]
  );

  const reorderMenuItems = useCallback(
    (newOrder: MenuItemConfig[]) => {
      syncMenuItems(newOrder);
      save(newOrder, tablesRef.current);
    },
    [save]
  );

  const addTable = useCallback(
    (label: string) => {
      const next = [...tablesRef.current, { id: genId(), label }];
      syncTables(next);
      save(menuItemsRef.current, next);
    },
    [save]
  );

  const updateTable = useCallback(
    (id: string, label: string) => {
      const next = tablesRef.current.map((t) => (t.id === id ? { ...t, label } : t));
      syncTables(next);
      save(menuItemsRef.current, next);
    },
    [save]
  );

  const deleteTable = useCallback(
    (id: string) => {
      const next = tablesRef.current.filter((t) => t.id !== id);
      syncTables(next);
      save(menuItemsRef.current, next);
    },
    [save]
  );

  const clearAllTables = useCallback(() => {
    syncTables([]);
    save(menuItemsRef.current, []);
  }, [save]);

  const reorderTables = useCallback(
    (newOrder: TableConfig[]) => {
      syncTables(newOrder);
      save(menuItemsRef.current, newOrder);
    },
    [save]
  );

  return (
    <ConfigContext.Provider
      value={{
        menuItems,
        tables,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        deleteAllMenuItemsByCategory,
        reorderMenuItems,
        addTable,
        updateTable,
        deleteTable,
        clearAllTables,
        reorderTables,
      }}>
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig() {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error('useConfig must be used inside ConfigProvider');
  return ctx;
}

export function menuItemsByCategory(items: MenuItemConfig[], cat: Category): MenuItemConfig[] {
  return items.filter((i) => i.cat === cat);
}
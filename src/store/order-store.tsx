import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { MenuItem } from '@/constants/menu';

export type OrderItem = MenuItem & { qty: number; boniert?: boolean; boniertQty?: number };

export type TableOrders = Record<string, OrderItem[]>;

type OrderStore = {
  orders: TableOrders;
  activeTable: string | null;
  setActiveTable: (tableId: string | null) => void;
  addItem: (tableId: string, item: MenuItem) => void;
  removeItem: (tableId: string, itemName: string) => void;
  setBoniertPartial: (selections: Record<string, number>) => void;
  clearTable: (tableId: string) => void;
  clearAll: () => void;
  tableTotal: (tableId: string) => number;
  allItemsAggregated: () => OrderItem[];
};

const STORAGE_KEY = 'mass-manager-orders';

const OrderContext = createContext<OrderStore | null>(null);

export function OrderProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<TableOrders>({});
  const [activeTable, setActiveTable] = useState<string | null>(null);
  const hydrated = useRef(false);
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingWrite = useRef<TableOrders | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setOrders(JSON.parse(raw));
        } catch {}
      }
      hydrated.current = true;
    });
  }, []);

  const flushWrite = useCallback((data: TableOrders) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, []);

  const persist = useCallback((next: TableOrders) => {
    if (!hydrated.current) return;
    pendingWrite.current = next;
    if (persistTimer.current) clearTimeout(persistTimer.current);
    persistTimer.current = setTimeout(() => {
      if (pendingWrite.current) flushWrite(pendingWrite.current);
      pendingWrite.current = null;
    }, 500);
  }, [flushWrite]);

  // Flush immediately when the app goes to background so no writes are lost
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        if (persistTimer.current) {
          clearTimeout(persistTimer.current);
          persistTimer.current = null;
        }
        if (pendingWrite.current) {
          flushWrite(pendingWrite.current);
          pendingWrite.current = null;
        }
      }
    });
    return () => sub.remove();
  }, [flushWrite]);

  const addItem = useCallback(
    (tableId: string, item: MenuItem) => {
      setOrders((prev) => {
        const tableItems = prev[tableId] ?? [];
        const existing = tableItems.find((i) => i.name === item.name);
        const next: TableOrders = {
          ...prev,
          [tableId]: existing
            ? tableItems.map((i) => (i.name === item.name ? { ...i, qty: i.qty + 1 } : i))
            : [...tableItems, { ...item, qty: 1 }],
        };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const removeItem = useCallback(
    (tableId: string, itemName: string) => {
      setOrders((prev) => {
        const tableItems = prev[tableId] ?? [];
        const existing = tableItems.find((i) => i.name === itemName);
        if (!existing) return prev;
        const updated =
          existing.qty <= 1
            ? tableItems.filter((i) => i.name !== itemName)
            : tableItems.map((i) => {
                if (i.name !== itemName) return i;
                const newQty = i.qty - 1;
                const newBoniertQty = Math.min(i.boniertQty ?? 0, newQty);
                return { ...i, qty: newQty, boniertQty: newBoniertQty, boniert: newBoniertQty >= newQty };
              });
        const next: TableOrders = updated.length === 0 ? { ...prev } : { ...prev, [tableId]: updated };
        if (updated.length === 0) delete next[tableId];
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const setBoniertPartial = useCallback(
    (selections: Record<string, number>) => {
      setOrders((prev) => {
        const next: TableOrders = {};
        const remaining = { ...selections };
        Object.entries(prev).forEach(([tableId, items]) => {
          next[tableId] = items.map((item) => {
            const toMark = remaining[item.name];
            if (!toMark || toMark <= 0) return item;
            const currentBoniert = item.boniertQty ?? (item.boniert ? item.qty : 0);
            const available = item.qty - currentBoniert;
            if (available <= 0) return item;
            const actualMark = Math.min(available, toMark);
            remaining[item.name] -= actualMark;
            const newBoniertQty = currentBoniert + actualMark;
            return { ...item, boniertQty: newBoniertQty, boniert: newBoniertQty >= item.qty };
          });
        });
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const clearTable = useCallback(
    (tableId: string) => {
      setOrders((prev) => {
        const next = { ...prev };
        delete next[tableId];
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const clearAll = useCallback(() => {
    setOrders({});
    AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  const tableTotal = useCallback(
    (tableId: string) => {
      return (orders[tableId] ?? []).reduce((s, i) => s + i.qty * i.price, 0);
    },
    [orders]
  );

  const allItemsAggregated = useCallback((): OrderItem[] => {
    const pendingMap = new Map<string, OrderItem>();
    const boniertMap = new Map<string, OrderItem>();
    Object.values(orders).forEach((items) => {
      items.forEach((item) => {
        const bonQty = item.boniertQty ?? (item.boniert ? item.qty : 0);
        const pendQty = item.qty - bonQty;
        if (pendQty > 0) {
          const ex = pendingMap.get(item.name);
          pendingMap.set(item.name, { ...item, qty: (ex?.qty ?? 0) + pendQty, boniertQty: 0, boniert: false });
        }
        if (bonQty > 0) {
          const ex = boniertMap.get(item.name);
          const newBonQty = (ex?.qty ?? 0) + bonQty;
          boniertMap.set(item.name, { ...item, qty: newBonQty, boniertQty: newBonQty, boniert: true });
        }
      });
    });
    return [
      ...Array.from(pendingMap.values()).sort((a, b) => b.qty - a.qty),
      ...Array.from(boniertMap.values()).sort((a, b) => b.qty - a.qty),
    ];
  }, [orders]);

  return (
    <OrderContext.Provider
      value={{
        orders,
        activeTable,
        setActiveTable,
        addItem,
        removeItem,
        setBoniertPartial,
        clearTable,
        clearAll,
        tableTotal,
        allItemsAggregated,
      }}>
      {children}
    </OrderContext.Provider>
  );
}

export function useOrders() {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error('useOrders must be used inside OrderProvider');
  return ctx;
}
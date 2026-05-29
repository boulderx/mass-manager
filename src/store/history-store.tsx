import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'mass-manager-history';
const TIP_RESET_KEY = 'mass-manager-tip-reset';
const MAX_ENTRIES = 20;

export type HistoryItem = { name: string; qty: number; price: number };

export type HistoryEntry = {
  id: string;
  tableLabel: string;
  timestamp: number;
  items: HistoryItem[];
  due: number;
  customerPays: number;
  received: number;
  change: number;
  tip: number;
};

type HistoryStore = {
  history: HistoryEntry[];
  totalTips: number;
  tipResetAt: number;
  addEntry: (entry: Omit<HistoryEntry, 'id'>) => void;
  resetTips: () => void;
};

const HistoryContext = createContext<HistoryStore | null>(null);

export function HistoryProvider({ children }: { children: React.ReactNode }) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [tipResetAt, setTipResetAt] = useState(0);
  const hydrated = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setHistory(JSON.parse(raw));
        } catch {}
      }
      hydrated.current = true;
    });
    AsyncStorage.getItem(TIP_RESET_KEY).then((raw) => {
      if (raw) setTipResetAt(parseInt(raw, 10));
    });
  }, []);

  const addEntry = useCallback((entry: Omit<HistoryEntry, 'id'>) => {
    setHistory((prev) => {
      const next = [
        { ...entry, id: Date.now().toString(36) + Math.random().toString(36).slice(2) },
        ...prev,
      ].slice(0, MAX_ENTRIES);
      if (hydrated.current) {
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const resetTips = useCallback(() => {
    const now = Date.now();
    setTipResetAt(now);
    AsyncStorage.setItem(TIP_RESET_KEY, String(now));
  }, []);

  const totalTips = history
    .filter((e) => e.timestamp > tipResetAt)
    .reduce((sum, e) => sum + e.tip, 0);

  return (
    <HistoryContext.Provider value={{ history, totalTips, tipResetAt, addEntry, resetTips }}>
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistory() {
  const ctx = useContext(HistoryContext);
  if (!ctx) throw new Error('useHistory must be used inside HistoryProvider');
  return ctx;
}
import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HistoryProvider, useHistory } from '../history-store';
import type { HistoryEntry } from '../history-store';

function wrapper({ children }: { children: React.ReactNode }) {
  return <HistoryProvider>{children}</HistoryProvider>;
}

async function setup() {
  const hook = renderHook(() => useHistory(), { wrapper });
  await act(async () => {});
  return hook.result;
}

const BASE_ENTRY: Omit<HistoryEntry, 'id'> = {
  tableLabel: '5',
  timestamp: 1000000,
  items: [
    { name: 'Maß Hell', qty: 2, price: 14.8 },
    { name: 'Brezn', qty: 1, price: 5.0 },
  ],
  due: 34.6,
  customerPays: 40.0,
  received: 40.0,
  change: 0,
  tip: 5.4,
};

// ─── addEntry ────────────────────────────────────────────────────────────────

describe('addEntry', () => {
  test('history starts empty', async () => {
    const result = await setup();
    expect(result.current.history).toHaveLength(0);
  });

  test('adds an entry with all expected fields', async () => {
    const result = await setup();
    act(() => { result.current.addEntry(BASE_ENTRY); });

    expect(result.current.history).toHaveLength(1);
    const entry = result.current.history[0];
    expect(entry).toMatchObject(BASE_ENTRY);
    expect(typeof entry.id).toBe('string');
    expect(entry.id.length).toBeGreaterThan(0);
  });

  test('newest entry appears first', async () => {
    const result = await setup();
    act(() => { result.current.addEntry({ ...BASE_ENTRY, tableLabel: 'A', timestamp: 1000 }); });
    act(() => { result.current.addEntry({ ...BASE_ENTRY, tableLabel: 'B', timestamp: 2000 }); });

    expect(result.current.history[0].tableLabel).toBe('B');
    expect(result.current.history[1].tableLabel).toBe('A');
  });

  test('each entry gets a unique id', async () => {
    const result = await setup();
    act(() => { result.current.addEntry(BASE_ENTRY); });
    act(() => { result.current.addEntry(BASE_ENTRY); });

    const [first, second] = result.current.history;
    expect(first.id).not.toBe(second.id);
  });

  test('caps at 20 entries, dropping the oldest', async () => {
    const result = await setup();

    act(() => {
      for (let i = 0; i < 22; i++) {
        result.current.addEntry({ ...BASE_ENTRY, tableLabel: String(i), timestamp: i });
      }
    });

    expect(result.current.history).toHaveLength(20);
    // Newest 20 are kept — label '21' should be first, label '2' should be last
    expect(result.current.history[0].tableLabel).toBe('21');
    expect(result.current.history[19].tableLabel).toBe('2');
  });

  test('persists to AsyncStorage after adding an entry', async () => {
    const result = await setup();
    act(() => { result.current.addEntry(BASE_ENTRY); });

    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      'mass-manager-history',
      expect.stringContaining('"tableLabel":"5"')
    );
  });
});

// ─── hydration ───────────────────────────────────────────────────────────────

describe('hydration', () => {
  test('loads persisted entries from AsyncStorage on mount', async () => {
    const stored: HistoryEntry[] = [
      { ...BASE_ENTRY, id: 'abc', tableLabel: '7', timestamp: 9999 },
    ];
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(JSON.stringify(stored));

    const hook = renderHook(() => useHistory(), { wrapper });
    await act(async () => {});

    expect(hook.result.current.history).toHaveLength(1);
    expect(hook.result.current.history[0].tableLabel).toBe('7');
  });

  test('starts empty when AsyncStorage returns null', async () => {
    const result = await setup();
    expect(result.current.history).toHaveLength(0);
  });

  test('starts empty when AsyncStorage contains invalid JSON', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce('not-valid-json{{{');
    const hook = renderHook(() => useHistory(), { wrapper });
    await act(async () => {});
    expect(hook.result.current.history).toHaveLength(0);
  });
});

// ─── totalTips ───────────────────────────────────────────────────────────────

describe('totalTips', () => {
  test('starts at 0 with no entries', async () => {
    const result = await setup();
    expect(result.current.totalTips).toBe(0);
  });

  test('sums tips from all entries', async () => {
    const result = await setup();
    act(() => {
      result.current.addEntry({ ...BASE_ENTRY, tip: 5.4 });
      result.current.addEntry({ ...BASE_ENTRY, tip: 2.0 });
    });
    expect(result.current.totalTips).toBeCloseTo(7.4, 5);
  });

  test('entries with tip 0 do not affect total', async () => {
    const result = await setup();
    act(() => {
      result.current.addEntry({ ...BASE_ENTRY, tip: 3.0 });
      result.current.addEntry({ ...BASE_ENTRY, tip: 0 });
    });
    expect(result.current.totalTips).toBeCloseTo(3.0, 5);
  });
});

// ─── resetTips ───────────────────────────────────────────────────────────────

describe('resetTips', () => {
  test('resets totalTips to 0', async () => {
    const result = await setup();
    act(() => { result.current.addEntry({ ...BASE_ENTRY, tip: 5.4 }); });
    act(() => { result.current.resetTips(); });
    expect(result.current.totalTips).toBe(0);
  });

  test('entries added before reset are excluded from totalTips', async () => {
    const result = await setup();
    act(() => { result.current.addEntry({ ...BASE_ENTRY, timestamp: 1000, tip: 5.0 }); });
    act(() => { result.current.resetTips(); });
    act(() => { result.current.addEntry({ ...BASE_ENTRY, timestamp: Date.now() + 1000, tip: 2.0 }); });
    expect(result.current.totalTips).toBeCloseTo(2.0, 5);
  });

  test('updates tipResetAt to a recent timestamp', async () => {
    const before = Date.now();
    const result = await setup();
    act(() => { result.current.resetTips(); });
    expect(result.current.tipResetAt).toBeGreaterThanOrEqual(before);
    expect(result.current.tipResetAt).toBeLessThanOrEqual(Date.now());
  });

  test('persists tipResetAt to AsyncStorage', async () => {
    const result = await setup();
    act(() => { result.current.resetTips(); });
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      'mass-manager-tip-reset',
      expect.stringMatching(/^\d+$/)
    );
  });

  test('tipResetAt starts at 0', async () => {
    const result = await setup();
    expect(result.current.tipResetAt).toBe(0);
  });
});

// ─── tipResetAt hydration ─────────────────────────────────────────────────────

describe('tipResetAt hydration', () => {
  test('loads persisted tipResetAt from AsyncStorage on mount', async () => {
    (AsyncStorage.getItem as jest.Mock)
      .mockResolvedValueOnce(null)          // history key
      .mockResolvedValueOnce('1700000000000'); // tip-reset key

    const hook = renderHook(() => useHistory(), { wrapper });
    await act(async () => {});

    expect(hook.result.current.tipResetAt).toBe(1700000000000);
  });

  test('entries older than persisted tipResetAt are excluded from totalTips', async () => {
    const stored = [
      { ...BASE_ENTRY, id: 'old', timestamp: 500, tip: 10.0 },
      { ...BASE_ENTRY, id: 'new', timestamp: 2000, tip: 3.0 },
    ];
    (AsyncStorage.getItem as jest.Mock)
      .mockResolvedValueOnce(JSON.stringify(stored)) // history key
      .mockResolvedValueOnce('1000');                // tip-reset key: only entries > 1000 count

    const hook = renderHook(() => useHistory(), { wrapper });
    await act(async () => {});

    expect(hook.result.current.totalTips).toBeCloseTo(3.0, 5);
  });
});
import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MenuItem } from '@/constants/menu';
import { OrderProvider, useOrders } from '../order-store';

const BEER: MenuItem = { name: 'Maß Hell', price: 14.8, cat: 'Getränke' };
const FOOD: MenuItem = { name: 'Brezn', price: 5.0, cat: 'Essen' };

function wrapper({ children }: { children: React.ReactNode }) {
  return <OrderProvider>{children}</OrderProvider>;
}

async function setup() {
  const hook = renderHook(() => useOrders(), { wrapper });
  // Flush the AsyncStorage.getItem useEffect promise
  await act(async () => {});
  return hook.result;
}

// ─── addItem / removeItem ────────────────────────────────────────────────────

describe('addItem', () => {
  test('adds a new item with qty 1', async () => {
    const result = await setup();
    act(() => { result.current.addItem('t1', BEER); });
    expect(result.current.orders['t1']).toHaveLength(1);
    expect(result.current.orders['t1'][0]).toMatchObject({ name: 'Maß Hell', qty: 1 });
  });

  test('increments qty when same item added again', async () => {
    const result = await setup();
    act(() => { result.current.addItem('t1', BEER); });
    act(() => { result.current.addItem('t1', BEER); });
    expect(result.current.orders['t1']).toHaveLength(1);
    expect(result.current.orders['t1'][0].qty).toBe(2);
  });

  test('adds to separate tables independently', async () => {
    const result = await setup();
    act(() => { result.current.addItem('t1', BEER); });
    act(() => { result.current.addItem('t2', FOOD); });
    expect(result.current.orders['t1'][0].name).toBe('Maß Hell');
    expect(result.current.orders['t2'][0].name).toBe('Brezn');
  });
});

describe('removeItem', () => {
  test('decrements qty', async () => {
    const result = await setup();
    act(() => { result.current.addItem('t1', BEER); });
    act(() => { result.current.addItem('t1', BEER); });
    act(() => { result.current.removeItem('t1', 'Maß Hell'); });
    expect(result.current.orders['t1'][0].qty).toBe(1);
  });

  test('removes item entirely when qty reaches 0', async () => {
    const result = await setup();
    act(() => { result.current.addItem('t1', BEER); });
    act(() => { result.current.removeItem('t1', 'Maß Hell'); });
    expect(result.current.orders['t1']).toBeUndefined();
  });
});

// ─── allItemsAggregated ──────────────────────────────────────────────────────

describe('allItemsAggregated', () => {
  test('returns empty array when there are no orders', async () => {
    const result = await setup();
    expect(result.current.allItemsAggregated()).toEqual([]);
  });

  test('returns a single pending entry for an unboniert item', async () => {
    const result = await setup();
    act(() => { result.current.addItem('t1', BEER); });
    act(() => { result.current.addItem('t1', BEER); });

    const agg = result.current.allItemsAggregated();
    expect(agg).toHaveLength(1);
    expect(agg[0]).toMatchObject({ name: 'Maß Hell', qty: 2, boniert: false });
  });

  test('returns a single boniert entry when item is fully boniert', async () => {
    const result = await setup();
    act(() => { result.current.addItem('t1', BEER); });
    act(() => { result.current.addItem('t1', BEER); });
    act(() => { result.current.setBoniertPartial({ 'Maß Hell': 2 }); });

    const agg = result.current.allItemsAggregated();
    expect(agg).toHaveLength(1);
    expect(agg[0]).toMatchObject({ name: 'Maß Hell', qty: 2, boniert: true });
  });

  test('splits into pending and boniert entries when partially boniert', async () => {
    const result = await setup();
    act(() => {
      result.current.addItem('t1', BEER);
      result.current.addItem('t1', BEER);
      result.current.addItem('t1', BEER); // qty = 3
    });
    act(() => { result.current.setBoniertPartial({ 'Maß Hell': 2 }); });

    const agg = result.current.allItemsAggregated();
    expect(agg).toHaveLength(2);

    const pending = agg.find((i) => !i.boniert);
    const boniert = agg.find((i) => i.boniert);
    expect(pending).toMatchObject({ name: 'Maß Hell', qty: 1 });
    expect(boniert).toMatchObject({ name: 'Maß Hell', qty: 2 });
  });

  test('aggregates the same item across two tables', async () => {
    const result = await setup();
    act(() => {
      result.current.addItem('t1', BEER); // t1: qty 1
      result.current.addItem('t2', BEER); // t2: qty 1
      result.current.addItem('t2', BEER); // t2: qty 2
    });

    const agg = result.current.allItemsAggregated();
    expect(agg).toHaveLength(1);
    expect(agg[0]).toMatchObject({ name: 'Maß Hell', qty: 3, boniert: false });
  });

  test('handles multiple different items', async () => {
    const result = await setup();
    act(() => {
      result.current.addItem('t1', BEER);
      result.current.addItem('t1', FOOD);
    });

    const agg = result.current.allItemsAggregated();
    expect(agg).toHaveLength(2);
    expect(agg.map((i) => i.name)).toContain('Maß Hell');
    expect(agg.map((i) => i.name)).toContain('Brezn');
  });

  test('backward compat: old boniert:true without boniertQty is treated as fully boniert', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(
      JSON.stringify({
        t1: [{ name: 'Maß Hell', price: 14.8, cat: 'Getränke', qty: 3, boniert: true }],
      })
    );
    const hook = renderHook(() => useOrders(), { wrapper });
    await act(async () => {});

    const agg = hook.result.current.allItemsAggregated();
    expect(agg).toHaveLength(1);
    expect(agg[0]).toMatchObject({ name: 'Maß Hell', qty: 3, boniert: true });
  });
});

// ─── setBoniertPartial ───────────────────────────────────────────────────────

describe('setBoniertPartial', () => {
  test('marks exact requested qty as boniert', async () => {
    const result = await setup();
    act(() => {
      result.current.addItem('t1', BEER);
      result.current.addItem('t1', BEER);
      result.current.addItem('t1', BEER); // qty 3
    });
    act(() => { result.current.setBoniertPartial({ 'Maß Hell': 2 }); });

    expect(result.current.orders['t1'][0].boniertQty).toBe(2);
  });

  test('clamps to available qty when requesting more than exists', async () => {
    const result = await setup();
    act(() => {
      result.current.addItem('t1', BEER);
      result.current.addItem('t1', BEER); // qty 2
    });
    act(() => { result.current.setBoniertPartial({ 'Maß Hell': 10 }); });

    expect(result.current.orders['t1'][0].boniertQty).toBe(2);
  });

  test('distributes across two tables, draining the first before the second', async () => {
    const result = await setup();
    act(() => {
      result.current.addItem('t1', BEER);
      result.current.addItem('t1', BEER); // t1: qty 2
      result.current.addItem('t2', BEER);
      result.current.addItem('t2', BEER); // t2: qty 2
    });
    act(() => { result.current.setBoniertPartial({ 'Maß Hell': 3 }); });

    const t1 = result.current.orders['t1'][0];
    const t2 = result.current.orders['t2'][0];
    expect(t1.boniertQty).toBe(2); // t1 fully consumed first
    expect(t2.boniertQty).toBe(1); // t2 gets the remainder
  });

  test('does not affect items not in the selections map', async () => {
    const result = await setup();
    act(() => {
      result.current.addItem('t1', BEER);
      result.current.addItem('t1', FOOD);
    });
    act(() => { result.current.setBoniertPartial({ 'Maß Hell': 1 }); });

    const food = result.current.orders['t1'].find((i) => i.name === 'Brezn');
    expect(food?.boniertQty ?? 0).toBe(0);
  });

  test('sets boniert:true only when boniertQty equals qty', async () => {
    const result = await setup();
    act(() => {
      result.current.addItem('t1', BEER);
      result.current.addItem('t1', BEER);
      result.current.addItem('t1', BEER); // qty 3
    });

    act(() => { result.current.setBoniertPartial({ 'Maß Hell': 2 }); });
    expect(result.current.orders['t1'][0].boniert).toBe(false);

    act(() => { result.current.setBoniertPartial({ 'Maß Hell': 1 }); });
    expect(result.current.orders['t1'][0].boniert).toBe(true);
  });
});
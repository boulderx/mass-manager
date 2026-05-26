import { menuItemsByCategory } from '../config-store';
import type { MenuItemConfig } from '../config-store';

const ITEMS: MenuItemConfig[] = [
  { id: '1', name: 'Maß Hell', price: 14.8, cat: 'Getränke' },
  { id: '2', name: 'Halbe Hell', price: 7.6, cat: 'Getränke' },
  { id: '3', name: 'Brezn', price: 5.0, cat: 'Essen' },
  { id: '4', name: 'Hendl ½', price: 15.5, cat: 'Essen' },
  { id: '5', name: 'Kaffee', price: 4.2, cat: 'Andere' },
];

describe('menuItemsByCategory', () => {
  test('returns only items matching the given category', () => {
    const result = menuItemsByCategory(ITEMS, 'Getränke');
    expect(result).toHaveLength(2);
    expect(result.every((i) => i.cat === 'Getränke')).toBe(true);
  });

  test('returns all three categories correctly', () => {
    expect(menuItemsByCategory(ITEMS, 'Essen')).toHaveLength(2);
    expect(menuItemsByCategory(ITEMS, 'Andere')).toHaveLength(1);
  });

  test('preserves original order within the category', () => {
    const result = menuItemsByCategory(ITEMS, 'Getränke');
    expect(result[0].name).toBe('Maß Hell');
    expect(result[1].name).toBe('Halbe Hell');
  });

  test('returns empty array when no items match', () => {
    expect(menuItemsByCategory([], 'Getränke')).toEqual([]);
  });

  test('returns empty array when category has no items', () => {
    const onlyDrinks = ITEMS.filter((i) => i.cat === 'Getränke');
    expect(menuItemsByCategory(onlyDrinks, 'Essen')).toEqual([]);
  });

  test('does not mutate the input array', () => {
    const copy = [...ITEMS];
    menuItemsByCategory(ITEMS, 'Getränke');
    expect(ITEMS).toEqual(copy);
  });
});
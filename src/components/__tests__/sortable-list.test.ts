import { moveItem } from '../sortable-list';

describe('moveItem', () => {
  test('moves item forward', () => {
    expect(moveItem([1, 2, 3, 4], 0, 2)).toEqual([2, 3, 1, 4]);
  });

  test('moves item backward', () => {
    expect(moveItem([1, 2, 3, 4], 3, 1)).toEqual([1, 4, 2, 3]);
  });

  test('moving to same index is a no-op', () => {
    expect(moveItem([1, 2, 3], 1, 1)).toEqual([1, 2, 3]);
  });

  test('moves first item to last', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
  });

  test('moves last item to first', () => {
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
  });

  test('does not mutate the original array', () => {
    const arr = [1, 2, 3, 4];
    moveItem(arr, 0, 3);
    expect(arr).toEqual([1, 2, 3, 4]);
  });

  test('works with single-element array', () => {
    expect(moveItem(['x'], 0, 0)).toEqual(['x']);
  });
});
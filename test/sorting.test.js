import { test } from 'node:test';                          // leave as is
import assert from 'node:assert/strict';                   // leave as is
import { mergeSort } from '../src/domain/sorting.js';      // change this one
test('sorts an unsorted array', () => {
  assert.deepEqual(mergeSort([5, 2, 9, 1, 3], (a, b) => a - b), [1, 2, 3, 5, 9]);
});

test('empty and single-item arrays', () => {
  assert.deepEqual(mergeSort([], (a, b) => a - b), []);
  assert.deepEqual(mergeSort([7], (a, b) => a - b), [7]);
});

test('already sorted and reverse sorted', () => {
  assert.deepEqual(mergeSort([1, 2, 3], (a, b) => a - b), [1, 2, 3]);
  assert.deepEqual(mergeSort([3, 2, 1], (a, b) => a - b), [1, 2, 3]);
});

test('does not change the original array', () => {
  const original = [3, 1, 2];
  mergeSort(original, (a, b) => a - b);
  assert.deepEqual(original, [3, 1, 2]);
});

test('is stable: equal prices keep their original order', () => {
  const events = [
    { name: 'A', price: 50 },
    { name: 'B', price: 20 },
    { name: 'C', price: 50 },
    { name: 'D', price: 20 },
  ];
  const sorted = mergeSort(events, (a, b) => a.price - b.price);
  assert.deepEqual(sorted.map(e => e.name), ['B', 'D', 'A', 'C']);
});

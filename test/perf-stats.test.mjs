// The start-up baseline's statistics (test/perf/stats.mjs): median and p75 as docs/initium-maxima/baseline.md
// describes them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { quantile, median, p75, summary } from './perf/stats.mjs';

test('median: the middle sample, or the mean of the two middle ones', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([10, 1, 9, 2, 8, 3, 7, 4, 6, 5]), 5.5);
  assert.equal(median([7]), 7);
});

test('p75: interpolated between the sorted samples (type 7)', () => {
  assert.equal(p75([1, 2, 3, 4, 5]), 4);
  assert.equal(p75([10, 1, 9, 2, 8, 3, 7, 4, 6, 5]), 7.75);
  assert.equal(p75([5, 5, 5]), 5);
  assert.equal(quantile([1, 2], 0), 1);
  assert.equal(quantile([1, 2], 1), 2);
});

test('samples that are not numbers are left out; none left gives null', () => {
  assert.equal(median([null, 4, undefined, NaN, 2, Infinity]), 3);
  assert.equal(median([]), null);
  assert.equal(p75([null, undefined]), null);
  assert.deepEqual(summary([3, null, 1, 2]), { n: 3, median: 2, p75: 2.5, min: 1, max: 3 });
  assert.deepEqual(summary([]), { n: 0, median: null, p75: null, min: null, max: null });
  assert.throws(() => quantile([1], 2), RangeError);
});

test('the input is not reordered', () => {
  const xs = [3, 1, 2];
  median(xs);
  assert.deepEqual(xs, [3, 1, 2]);
});

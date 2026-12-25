import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bagTotal,
  completeLevel,
  expandBag,
  formatFraction,
  formatPercent,
  probability,
  simulateDraws
} from '../src/game.js';

test('probability calculates matching outcomes over total outcomes', () => {
  assert.equal(probability(2, 4), 0.5);
  assert.equal(probability(0, 3), 0);
  assert.equal(probability(3, 3), 1);
});

test('probability rejects invalid outcome counts', () => {
  for (const args of [[-1, 2], [3, 2], [1, 0], [1.5, 2], [1, 2.5]]) {
    assert.throws(() => probability(...args), RangeError);
  }
});

test('bag helpers count and expand counters', () => {
  const bag = { blue: 2, yellow: 1 };
  assert.equal(bagTotal(bag), 3);
  assert.deepEqual(expandBag(bag), ['blue', 'blue', 'yellow']);
  assert.throws(() => bagTotal({ blue: -1 }), RangeError);
  assert.throws(() => bagTotal({ blue: 1.5 }), RangeError);
  assert.throws(() => bagTotal(null), TypeError);
});

test('simulateDraws uses the supplied random source', () => {
  const samples = [0.1, 0.9, 0.2, 0.8];
  const result = simulateDraws({ blue: 1, yellow: 1 }, 'blue', 4, () => samples.shift());
  assert.deepEqual(result.counts, { blue: 2, yellow: 2 });
  assert.equal(result.total, 4);
  assert.equal(result.targetCount, 2);
  assert.equal(result.experimentalProbability, 0.5);
});

test('simulateDraws supports zero draws and targets absent from the bag', () => {
  const empty = simulateDraws({ blue: 1 }, 'blue', 0, () => {
    throw new Error('Random source should not be called');
  });
  assert.equal(empty.total, 0);
  assert.equal(empty.experimentalProbability, 0);

  const absent = simulateDraws({ red: 2 }, 'blue', 2, () => 0);
  assert.deepEqual(absent.counts, { red: 2, blue: 0 });
  assert.equal(absent.targetCount, 0);
  assert.equal(absent.experimentalProbability, 0);
});

test('simulateDraws rejects invalid bags, counts, and random values', () => {
  assert.throws(() => simulateDraws({}, 'blue', 1), RangeError);
  assert.throws(() => simulateDraws({ blue: 1 }, 'blue', -1), RangeError);
  assert.throws(() => simulateDraws({ blue: 1 }, 'blue', 1.5), RangeError);
  assert.throws(() => simulateDraws({ blue: 1 }, 'blue', 1, () => 1), RangeError);
  assert.throws(() => simulateDraws({ blue: 1 }, 'blue', 1, () => Number.NaN), RangeError);
});

test('formatFraction simplifies fractions and handles zero', () => {
  assert.equal(formatFraction(2, 4), '1/2');
  assert.equal(formatFraction(4, 8), '1/2');
  assert.equal(formatFraction(0, 4), '0');
  assert.equal(formatFraction(4, 4), '1');
  assert.equal(formatFraction(2, 7), '2/7');
  assert.equal(formatFraction(0, 0), '—');
  assert.throws(() => formatFraction(3, 2), RangeError);
});

test('formatPercent rounds probabilities for readable labels', () => {
  assert.equal(formatPercent(0.5), '50%');
  assert.equal(formatPercent(0.25), '25%');
  assert.equal(formatPercent(2 / 7), '29%');
  assert.throws(() => formatPercent(-0.1), RangeError);
  assert.throws(() => formatPercent(1.1), RangeError);
});

test('completeLevel saves unique completions without mutating prior progress', () => {
  const original = { completedLevels: ['likelihood'], retained: true };
  const updated = completeLevel(original, 'bags');
  assert.deepEqual(updated, { completedLevels: ['likelihood', 'bags'], retained: true });
  assert.deepEqual(original, { completedLevels: ['likelihood'], retained: true });
  assert.deepEqual(completeLevel(updated, 'bags').completedLevels, ['likelihood', 'bags']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { bagTotal, probability } from '../src/game.js';
import {
  LAB_BAGS,
  LEVELS,
  describeBag,
  getNextLevelIndex,
  getQuestion
} from '../src/levels.js';

function validateVisual(visual) {
  if (!visual) return;
  if (visual.type === 'bag') {
    assert.ok(bagTotal(visual.bag) > 0, 'bag visuals need counters');
  }
  if (visual.type === 'compare') {
    assert.equal(visual.bags.length, 2);
    for (const item of visual.bags) assert.ok(bagTotal(item.bag) > 0);
  }
}

test('activity data has short rounds and a lab', () => {
  assert.equal(LEVELS.length, 4);
  for (const level of LEVELS.slice(0, 3)) assert.equal(level.questions.length, 3);
  assert.equal(LEVELS[3].type, 'lab');
  assert.equal(LEVELS[3].questions.length, 0);
});

test('every question variant has one valid answer and unique choices', () => {
  for (let levelIndex = 0; levelIndex < LEVELS.length; levelIndex += 1) {
    const level = LEVELS[levelIndex];
    for (let questionIndex = 0; questionIndex < level.questions.length; questionIndex += 1) {
      for (const support of ['guided', 'core', 'stretch']) {
        const question = getQuestion(levelIndex, questionIndex, support);
        assert.ok(question.prompt.length > 0);
        assert.ok(question.hint.length > 0);
        assert.ok(question.explanation.length > 0);
        assert.equal(new Set(question.choices.map((choice) => choice.id)).size, question.choices.length);
        assert.ok(question.choices.some((choice) => choice.id === question.answer), `${question.id} has a valid answer`);
        validateVisual(question.visual);
      }
    }
  }
});

test('stretch questions add challenge without changing the base question', () => {
  const core = getQuestion(0, 0, 'core');
  const stretch = getQuestion(0, 0, 'stretch');
  assert.equal(core.answer, 'impossible');
  assert.equal(stretch.answer, 'zero');
  assert.equal(core.prompt.includes('What is the chance'), true);
  assert.equal(stretch.prompt.includes('What number'), true);
  assert.equal(getQuestion(99, 0), null);
});

test('lab bags have valid predictions and theoretical probabilities', () => {
  assert.equal(LAB_BAGS.length, 3);
  for (const lab of LAB_BAGS) {
    const total = bagTotal(lab.bag);
    const matching = lab.bag[lab.target] || 0;
    assert.ok(total > 0);
    assert.ok(probability(matching, total) >= 0);
    assert.ok(lab.predictions.some((choice) => choice.id === lab.answer));
    assert.equal(new Set(lab.predictions.map((choice) => choice.id)).size, lab.predictions.length);
  }
  assert.equal(probability(LAB_BAGS[0].bag.blue, bagTotal(LAB_BAGS[0].bag)), 0.5);
  assert.equal(probability(LAB_BAGS[1].bag.blue, bagTotal(LAB_BAGS[1].bag)), 0.25);
});

test('describeBag includes counts, names, and singular forms', () => {
  assert.equal(describeBag({ blue: 1, yellow: 2 }), '1 blue counter, 2 yellow counters');
  assert.equal(describeBag({ red: 2 }), '2 red counters');
});

test('getNextLevelIndex recommends the first incomplete activity', () => {
  assert.equal(getNextLevelIndex({ completedLevels: [] }), 0);
  assert.equal(getNextLevelIndex({ completedLevels: ['likelihood'] }), 1);
  assert.equal(getNextLevelIndex({ completedLevels: LEVELS.map((level) => level.id) }), -1);
});

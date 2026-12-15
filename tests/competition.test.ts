import { expect, test } from 'bun:test';
import { defaultRules, outcome, standings, summarize, validRules } from '../src/lib/domain/competition';
import type { ScoreEvent } from '../src/lib/types';

test('no points, penalties and adjustments never count as a win', () => {
  const scores: ScoreEvent[] = [{ name: 'A', points: -1, reason: 'Penalty' }, { name: 'A', points: 3, reason: 'Correction' }];
  expect(outcome([], false)).toBe('unanswered');
  expect(outcome([], true)).toBe('skipped');
  expect(outcome(scores, false)).toBe('unanswered');
  scores.push({ name: 'B', points: 5, reason: 'Bonus' });
  expect(outcome(scores, false)).toBe('awarded');
  expect(standings(['A', 'B', 'C'], scores).map((p) => p.score)).toEqual([2, 5, 0]);
  const card = { answer: 'A', questions: [{ text: 'Q', order: 1 }] };
  const rounds = summarize([{ card, question: 'Q', result: 'awarded', kind: 'Bonus', scores }]);
  expect(rounds[0].bonuses).toBe(1);
});

test('rejects missing, fractional and negative scoring settings', () => {
  expect(validRules(defaultRules)).toBeTrue();
  for (const value of [NaN, Infinity, -1, 1.2]) {
    expect(validRules({ ...defaultRules, seconds: value })).toBeFalse();
  }
  expect(validRules({ ...defaultRules, bonus: 0 })).toBeFalse();
});

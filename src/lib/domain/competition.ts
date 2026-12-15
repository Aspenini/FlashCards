import type { CardResult, Player, Rules, ScoreEvent } from '../types';

export const defaultRules: Rules = { teams: false, seconds: 0, tossup: 1, bonus: 1, penalty: 1 };

export function validRules(rules: Rules) {
  const within = (value: number, min: number, max: number) =>
    Number.isInteger(value) && value >= min && value <= max;
  return within(rules.seconds, 0, 3600) && within(rules.tossup, 1, 1000) &&
    within(rules.bonus, 1, 1000) && within(rules.penalty, 0, 1000);
}

export function winner(events: ScoreEvent[]) {
  return events.find((e) => e.reason === 'Toss-up' || e.reason === 'Bonus')?.name;
}

export function outcome(events: ScoreEvent[], skip: boolean): CardResult['result'] {
  if (winner(events)) return 'awarded';
  return skip ? 'skipped' : 'unanswered';
}

export function standings(names: string[], events: ScoreEvent[]): Player[] {
  const scores = new Map(names.map((name) => [name, 0]));
  for (const event of events) scores.set(event.name, (scores.get(event.name) ?? 0) + event.points);
  return Array.from(scores, ([name, score]) => ({ name, score }));
}

export function summarize(cards: CardResult[]) {
  const rounds = new Map<string, CardResult[]>();
  for (const card of cards) {
    const round = card.round ?? 'All cards';
    if (!rounds.has(round)) rounds.set(round, []);
    rounds.get(round)!.push(card);
  }
  return Array.from(rounds, ([name, entries]) => ({
    name, count: entries.length,
    awarded: entries.filter((c) => c.result === 'awarded').length,
    unanswered: entries.filter((c) => c.result === 'unanswered').length,
    skipped: entries.filter((c) => c.result === 'skipped').length,
    bonuses: entries.filter((c) => c.kind === 'Bonus' && c.result === 'awarded').length,
    scores: standings([], entries.flatMap((c) => c.scores ?? [])),
  }));
}

export const resultLabels = {
  awarded: 'Awarded', skipped: 'Skipped', unanswered: 'Unanswered',
  correct: '✓ Correct', wrong: '✗ Wrong',
};

export interface AudienceView {
  heading: string;
  question: string;
  image?: string;
  seconds: number | null;
  players: Player[];
  teams: boolean;
}

export const channelName = 'flashcards-audience-v1';

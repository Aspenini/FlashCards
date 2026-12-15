import { defaultRules, outcome, standings, winner, validRules, type AudienceView } from '$lib/domain/competition';
import { getRecord, saveRecord } from '$lib/data/storage';
import { expandAnswerVariations } from '$lib/domain/answers';
import { shuffle, tryGamepadVibration } from '$lib/domain/utils';
import type {
  FlashCard,
  FlashCardQuestion,
  ScoreEvent,
  StudyResults,
  StudySetupState,
} from '$lib/types';
import { setsStore } from './sets.svelte';
import { roundLabel } from '$lib/types';

/** Card transition timings — keep in sync with the card-stage animations in app.css. */
const EXIT_MS = 260;
const ENTER_MS = 340;

function normalizeQuestions(card: FlashCard): FlashCardQuestion[] {
  const raw = Array.isArray(card.questions) && card.questions.length ? card.questions : [{ text: '', order: 1 }];
  return raw.map((q, i) =>
    typeof q === 'string'
      ? { text: q as string, order: i + 1 }
      : { text: q.text || '', order: q.order || i + 1 },
  );
}

class StudyStore {
  cards = $state<FlashCard[]>([]);
  index = $state(0);
  questionIndex = $state(0);
  results = $state<StudyResults>({ correct: 0, wrong: 0, points: 0, cards: [] });
  progressive = $state(false);
  moderator = $state(false);

  names = $state<string[]>([]);
  scores = $state<ScoreEvent[]>([]);
  bonusFor = $state('');
  rounds = $state<Record<string, string>>({});
  setName = $state('');
  remainingMs = $state(0);
  deadline = $state(0);
  saveStatus = $state('');
  #revision = 0;

  get rules() { return this.lastSetup.rules ?? defaultRules; }
  get kind() { return this.bonusFor ? 'Bonus' : 'Toss-up'; }
  get round() { return this.rounds[this.current?.roundId ?? ''] ?? 'Unassigned'; }
  get recipient() { return winner(this.scores); }
  get players() {
    return standings(this.names, [...this.results.cards.flatMap((c) => c.scores ?? []), ...this.scores]);
  }
  get canBonus() {
    const next = this.cards[this.index + 1];
    return !this.bonusFor && !!this.recipient && !!next && this.current?.roundId === next.roundId;
  }
  shownQuestions = $state<FlashCardQuestion[]>([]);
  currentQuestions = $state<FlashCardQuestion[]>([]);
  questionsForIndex = $state(-1);
  flipped = $state(false);
  animating = $state<'none' | 'out' | 'in'>('none');
  reviewIndex = $state<number | null>(null);
  lastSetup = $state<StudySetupState>({
    setId: '',
    roundId: '',
    progressive: false,
    moderator: false,
  });
  newPlayerName = $state('');
  transitioning = $state(false);

  get current(): FlashCard | undefined {
    return this.cards[this.index];
  }

  get done(): boolean {
    return this.index >= this.cards.length && this.cards.length > 0;
  }

  get questionText(): string {
    if (this.progressive) {
      return this.shownQuestions.map((q, i) => `[Q${i + 1}] ${q.text}`).join(' ');
    }
    return this.shownQuestions[0]?.text ?? '';
  }

  get expandedAnswers(): string[] {
    const card = this.current;
    if (!card) return [];
    return expandAnswerVariations(card.answer || '');
  }

  get primaryAnswer(): string {
    const expanded = this.expandedAnswers;
    return expanded.length > 0 ? expanded[0] : this.current?.answer || '';
  }

  get canHint(): boolean {
    return this.progressive && this.questionIndex < this.currentQuestions.length && !this.flipped;
  }

  get progress(): number {
    if (!this.cards.length) return 0;
    return Math.round(((Math.min(this.index, this.cards.length - 1) + 1) / this.cards.length) * 100);
  }

  rememberSetup(setup: StudySetupState): void {
    this.lastSetup = setup;
  }

  start(setup: StudySetupState): string | null {
    const set = setsStore.byId(setup.setId);
    if (!set) return 'Please select a set';

    if (setup.moderator && !validRules(setup.rules ?? defaultRules)) return 'Check timer and scoring values';
    let cards = [...set.cards];
    if (setup.roundId) {
      cards = cards.filter((c) => c.roundId === setup.roundId);
      if (cards.length === 0) return 'No cards found in the selected round';
    }

    this.rounds = Object.fromEntries((set.rounds ?? []).map((r) => [r.id, roundLabel(r)]));
    this.setName = set.name;
    this.scores = [];
    this.bonusFor = '';
    this.newPlayerName = '';
    if (setup.rules?.teams !== this.lastSetup.rules?.teams) this.names = [];
    this.rememberSetup(setup);
    this.progressive = setup.progressive;
    this.moderator = setup.moderator;
    this.cards = shuffle(cards);

    if (setup.moderator && set.rounds?.length) {
      const order = new Map(set.rounds.map((r) => [r.id, r.number]));
      const rank = (card: FlashCard) => order.get(card.roundId ?? '') ?? Infinity;
      this.cards.sort((a, b) => rank(a) - rank(b));
    }
    this.resetTimer();
    this.transitioning = false;
    this.index = 0;
    this.questionIndex = setup.progressive ? 1 : 0;
    this.shownQuestions = [];
    this.currentQuestions = [];
    this.questionsForIndex = -1;
    this.results = { correct: 0, wrong: 0, points: 0, cards: [] };
    this.flipped = false;
    this.animating = 'none';
    this.reviewIndex = null;

    this.prepareCard();
    return null;
  }

  prepareCard(): void {
    const card = this.current;
    if (!card) return;
    const questions = normalizeQuestions(card);

    if (this.progressive) {
      if (this.questionsForIndex !== this.index) {
        this.currentQuestions = [...questions]
          .sort((a, b) => a.order - b.order)
          .map((q, i) => ({ ...q, order: i + 1 }));
        this.questionsForIndex = this.index;
      }
      this.shownQuestions = this.currentQuestions.slice(0, this.questionIndex);
    } else {
      const q = questions[Math.floor(Math.random() * questions.length)];
      this.shownQuestions = [q];
      this.currentQuestions = questions;
    }
    this.flipped = false;
  }

  flip(): void {
    this.flipped = true;
    tryGamepadVibration({ duration: 40, weak: 0.3, strong: 0.3 });
  }

  hint(): void {
    if (!this.canHint) return;
    this.questionIndex += 1;
    this.shownQuestions = this.currentQuestions.slice(0, this.questionIndex);
  }

  mark(isCorrect: boolean): void {

    if (this.moderator) return;
    if (this.transitioning) return;
    const card = this.current;
    if (!card) return;
    this.reviewIndex = null;
    this.results = {
      ...this.results,
      correct: this.results.correct + (isCorrect ? 1 : 0),
      wrong: this.results.wrong + (isCorrect ? 0 : 1),
      points: this.results.points + (isCorrect ? 1 : 0),
      cards: [...this.results.cards, { card, result: isCorrect ? 'correct' : 'wrong', question: this.questionText }],
    };
    tryGamepadVibration(
      isCorrect ? { duration: 80, weak: 0.5, strong: 0.5 } : { duration: 180, weak: 1, strong: 1 },
    );
    this.advance();
  }

  moderatorNext(skip = false, bonus = false) {
    const card = this.current;
    if (!card || !this.moderator || (bonus && !this.canBonus) || (skip && this.scores.length)) return;
    this.reviewIndex = null;
    const recipient = this.recipient;
    this.results.cards.push({
      card, question: this.questionText, result: outcome(this.scores, skip),
      round: Object.keys(this.rounds).length ? this.round : 'All cards',
      kind: this.kind, recipient, scores: this.scores,
    });
    this.index++;
    this.bonusFor = bonus ? recipient! : '';
    this.scores = [];
    this.resetTimer();
    this.questionIndex = this.progressive ? 1 : 0;
    this.prepareCard();
  }

  resetTimer() {
    this.deadline = 0;
    this.remainingMs = this.rules.seconds * 1000;
  }

  timeLeft(now = Date.now()) {
    return this.deadline ? Math.max(0, this.deadline - now) : this.remainingMs;
  }

  pauseTimer() {
    this.remainingMs = this.timeLeft();
    this.deadline = 0;
  }

  score(name: string, reason: ScoreEvent['reason'], correction = 0) {
    if (!this.moderator || !this.current || !this.names.includes(name)) return;
    let points: number;
    if (reason === 'Correction') {
      if (!Number.isSafeInteger(correction) || !correction || Math.abs(correction) > 10000) return;
      points = correction;
    } else {
      if (this.recipient || (this.bonusFor && name !== this.bonusFor)) return;
      if (reason === 'Penalty') {
        if (!this.rules.penalty) return;
        points = -this.rules.penalty;
      } else {
        if (reason !== this.kind) return;
        points = this.bonusFor ? this.rules.bonus : this.rules.tossup;
        this.pauseTimer();
      }
    }
    this.scores.push({ name, points, reason });
  }

  audience(seconds: number | null): AudienceView {
    return {
      heading: this.done ? 'Final standings' : [this.rounds[this.current?.roundId ?? ''],
        'Card ' + (this.index + 1) + ' of ' + this.cards.length,
        this.bonusFor ? 'Bonus for ' + this.bonusFor : 'Toss-up'].filter(Boolean).join(' · '),
      question: this.done ? '' : this.questionText,
      image: this.current?.image, players: this.players, seconds: this.done ? null : seconds,
      teams: this.rules.teams,
    };
  }

  snapshot() {
    return $state.snapshot({
      cards: this.cards, index: this.index, questionIndex: this.questionIndex,
      results: this.results, lastSetup: this.lastSetup, names: this.names,
      scores: this.scores, bonusFor: this.bonusFor, rounds: this.rounds, setName: this.setName,
      remainingMs: this.remainingMs, deadline: this.deadline, shownQuestions: this.shownQuestions,
    });
  }

  async checkpoint(data: Match | undefined) {
    const revision = ++this.#revision;
    this.saveStatus = 'Saving…';
    try {
      await saveRecord('competition', data);
      if (revision === this.#revision) this.saveStatus = 'Saved on this device';
      return true;
    } catch {
      if (revision === this.#revision) this.saveStatus = 'Save failed. Check browser storage.';
      return false;
    }
  }

  resume(data: Match) {
    Object.assign(this, data);
    this.moderator = true;
    this.progressive = data.lastSetup.progressive;
    this.transitioning = false;
    this.animating = 'none';
    this.questionsForIndex = -1;
    this.reviewIndex = null;
    this.newPlayerName = '';
    this.pauseTimer();
    this.prepareCard();
    this.shownQuestions = data.shownQuestions;
  }

  private advance(): void {
    if (this.transitioning) return;
    const session = this.cards;
    this.transitioning = true;
    this.animating = 'out';

    setTimeout(() => {
      if (session !== this.cards) return;
      this.index += 1;
      this.questionIndex = this.progressive ? 1 : 0;
      this.shownQuestions = [];
      this.currentQuestions = [];
      this.questionsForIndex = -1;
      if (this.index < this.cards.length) {
        // prepareCard() clears `flipped`; doing it here means the answer stays
        // visible for the whole exit instead of flipping back under the user.
        this.prepareCard();
        this.animating = 'in';
        setTimeout(() => {
          if (session !== this.cards) return;
          this.animating = 'none';
          this.transitioning = false;
        }, ENTER_MS);
      } else {
        this.flipped = false;
        this.animating = 'none';
        this.transitioning = false;
      }
    }, EXIT_MS);
  }

  addPlayer(name: string): string | null {
    const trimmed = name.trim();
    if (!trimmed) return 'Enter a name';
    if (this.names.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      return 'Name already added';
    }
    this.names.push(trimmed);
    this.newPlayerName = '';
    return null;
  }

  canRemove(name: string) {
    return !this.scores.some((e) => e.name === name) &&
      !this.results.cards.some((c) => c.scores?.some((e) => e.name === name));
  }

  removePlayer(name: string) {
    if (this.canRemove(name)) this.names = this.names.filter((n) => n !== name);
  }

  openReview(idx: number): void {
    if (idx < 0 || idx >= this.results.cards.length) return;
    this.reviewIndex = idx;
  }

  closeReview(): void {
    this.reviewIndex = null;
  }
}

export const study = new StudyStore();

export type Match = ReturnType<StudyStore['snapshot']>;
export async function savedMatch() {
  const data = await getRecord<Match>('competition');
  if (data?.lastSetup?.moderator && data.cards?.[data.index] && Array.isArray(data.names)) return data;
}

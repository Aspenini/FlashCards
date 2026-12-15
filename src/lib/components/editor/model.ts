import { normalizeSetCategory, type FlashCardRound, type FlashCardSet, type CategoryFilter } from '$lib/types';
import { uid } from '$lib/domain/utils';

export interface EditorQuestion {
  id: string;
  text: string;
  order: number;
}
export interface EditorCard {
  id: string;
  questions: EditorQuestion[];
  answer: string;
  hint: string;
  otherHints: string[];
  doNotAccept: string;
  image: string;
  roundId: string;
}

export function emptyCard(): EditorCard {
  return {
    id: uid('card'), questions: [{ id: uid('q'), text: '', order: 1 }],
    answer: '', hint: '', otherHints: [], doNotAccept: '', image: '', roundId: '',
  };
}

export function createDraft(set: FlashCardSet | null, category: CategoryFilter) {
  const rounds: FlashCardRound[] = [...(set?.rounds ?? [])].sort((a, b) => a.number - b.number);
  const cards: EditorCard[] = (set?.cards ?? []).map((card) => ({
    ...emptyCard(),
    questions: [...card.questions].sort((a, b) => a.order - b.order)
      .map((q, i) => ({ id: uid('q'), text: q.text, order: i + 1 })),
    answer: card.answer,
    hint: card.hints?.[0] ?? '',
    otherHints: card.hints?.slice(1) ?? [],
    doNotAccept: card.doNotAccept ?? '',
    image: card.image ?? '',
    roundId: card.roundId ?? '',
  }));
  return {
    name: set?.name ?? '', year: String(set?.year ?? ''), creator: set?.creator ?? '',
    subject: set?.subject ?? '', grade: set?.grade ?? '', category: normalizeSetCategory(set?.category ?? category),
    color: set?.color ?? '#6b7280', colorText: set?.color ?? '',
    roundsEnabled: !!rounds.length, rounds, cards,
  };
}

export type Draft = ReturnType<typeof createDraft>;
export function missingField(card: EditorCard) {
  if (!card.questions.some((q) => q.text.trim())) return 'question';
  if (!card.answer.trim()) return 'answer';
  return '';
}

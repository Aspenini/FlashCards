export interface FlashCardQuestion {
  text: string;
  order: number;
}

export interface FlashCard {
  questions: FlashCardQuestion[];
  answer: string;
  hints?: string[];
  doNotAccept?: string;
  image?: string;
  roundId?: string | null;
}

export interface FlashCardRound {
  id: string;
  number: number;
  title?: string;
}

export function roundLabel(round: FlashCardRound): string {
  return 'Round ' + round.number + (round.title ? ' – ' + round.title : '');
}

export const SET_CATEGORIES = ['academics', 'literature', 'biology', 'social studies'] as const;
export type SetCategory = (typeof SET_CATEGORIES)[number];
export const DEFAULT_SET_CATEGORY: SetCategory = 'academics';
export const SET_CATEGORY_LABELS: Record<SetCategory, string> = {
  academics: 'Academics',
  literature: 'Literature',
  biology: 'Biology',
  'social studies': 'Social Studies',
};

export const CATEGORY_FILTERS = ['all', ...SET_CATEGORIES] as const;
export type CategoryFilter = (typeof CATEGORY_FILTERS)[number];
export const DEFAULT_CATEGORY_FILTER: CategoryFilter = 'all';
export const CATEGORY_FILTER_LABELS: Record<CategoryFilter, string> = {
  all: 'All',
  ...SET_CATEGORY_LABELS,
};

export function normalizeSetCategory(value: unknown): SetCategory {
  return SET_CATEGORIES.find((category) => category === value) ?? DEFAULT_SET_CATEGORY;
}

export function normalizeCategoryFilter(value: unknown): CategoryFilter {
  if (value === 'high-school') return 'biology';
  return CATEGORY_FILTERS.find((category) => category === value) ?? DEFAULT_CATEGORY_FILTER;
}

export interface FlashCardSet {
  id: string;
  name: string;
  cards: FlashCard[];
  year?: number | string | null;
  creator?: string | null;
  subject?: string | null;
  grade?: string;
  category?: SetCategory;
  color?: string | null;
  rounds?: FlashCardRound[];
  bundled?: boolean;
  bundledFileName?: string;
}

export interface CardResult {
  card: FlashCard;
  result: 'correct' | 'wrong' | 'awarded' | 'unanswered' | 'skipped';
  round?: string;
  kind?: 'Toss-up' | 'Bonus';
  recipient?: string;
  scores?: ScoreEvent[];
  question: string;
}

export interface StudyResults {
  correct: number;
  wrong: number;
  points: number;
  cards: CardResult[];
}

export interface Player {
  name: string;
  score: number;
}

export interface ScoreEvent {
  name: string;
  points: number;
  reason: 'Toss-up' | 'Bonus' | 'Penalty' | 'Correction';
}

export interface Rules {
  teams: boolean;
  seconds: number;
  tossup: number;
  bonus: number;
  penalty: number;
}

export interface StudySetupState {
  setId: string;
  roundId: string;
  progressive: boolean;
  moderator: boolean;
  rules?: Rules;
}

export interface GamepadState {
  connected: boolean;
  gamepad: Gamepad | null;
  previousButtons: boolean[];
  previousAxes: number[];
  lastButtonPress: number;
  buttonDebounceDelay: number;
  navigationIndex: number;
  navigationElements: HTMLElement[];
  wiiu: boolean;
  wiiuLastDpad: number;
}

export type ThemeName = 'dark' | 'light' | 'ocean' | 'forest' | 'sunset';

export const THEMES: ThemeName[] = ['dark', 'light', 'ocean', 'forest', 'sunset'];

export const THEME_META_COLORS: Record<ThemeName, string> = {
  dark: '#08080b',
  light: '#f6f7f9',
  ocean: '#05131f',
  forest: '#07140d',
  sunset: '#170e1e',
};

export const APP_VERSION = 'v3.0.0';

declare global {
  interface Window {
    jspdf?: { jsPDF: typeof import('jspdf').jsPDF };
    wiiu?: { gamepad?: WiiUGamepad };
  }
}

export interface WiiUGamepad {
  update?: () => void;
  leftStickX?: number;
  leftStickY?: number;
}

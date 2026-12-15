import { getRecord, saveRecord } from '$lib/data/storage';
import {
  DEFAULT_CATEGORY_FILTER,
  normalizeCategoryFilter,
  THEMES,
  THEME_META_COLORS,
  type CategoryFilter,
  type ThemeName,
} from '$lib/types';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

class UiStore {
  toasts = $state<ToastItem[]>([]);
  confirmOpen = $state(false);
  confirmMessage = $state('');
  printOpen = $state(false);
  theme = $state<ThemeName>('dark');
  category = $state<CategoryFilter>(DEFAULT_CATEGORY_FILTER);
  standalone = $state(false);

  #toastSeq = 0;
  #confirmResolver: ((value: boolean) => void) | null = null;

  #preferences?: Promise<void>;
  #themeChanged = false;
  #categoryChanged = false;

  loadPreferences(): Promise<void> {
    return this.#preferences ??= this.#readPreferences();
  }

  async #readPreferences() {
    try {
      const [theme, category] = await Promise.all([
        getRecord<ThemeName>('theme'),
        getRecord<CategoryFilter>('category'),
      ]);
      if (!this.#themeChanged && theme && THEMES.includes(theme)) this.#applyTheme(theme);
      if (!this.#categoryChanged) this.category = normalizeCategoryFilter(category);
    } catch {
      // Keep the defaults. The library reports IndexedDB availability on the home page.
    }
  }

  #applyTheme(theme: ThemeName) {
    this.theme = theme;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_META_COLORS[theme]);
  }

  setTheme(theme: ThemeName): void {
    this.#themeChanged = true;
    this.#applyTheme(theme);
    void saveRecord('theme', theme).catch(() => this.showToast('Could not save theme.', 'warning'));
  }

  setCategory(category: CategoryFilter): void {
    this.#categoryChanged = true;
    this.category = normalizeCategoryFilter(category);
    void saveRecord('category', this.category).catch(() => this.showToast('Could not save category.', 'warning'));
  }

  showToast(message: string, type: ToastType = 'info', duration = 3500): void {
    const id = ++this.#toastSeq;
    this.toasts = [...this.toasts, { id, message, type }];
    if (duration > 0) {
      setTimeout(() => this.dismissToast(id), duration);
    }
  }

  dismissToast(id: number): void {
    this.toasts = this.toasts.filter((t) => t.id !== id);
  }

  showConfirm(message: string): Promise<boolean> {
    this.confirmMessage = message;
    this.confirmOpen = true;
    return new Promise((resolve) => {
      this.#confirmResolver = resolve;
    });
  }

  resolveConfirm(result: boolean): void {
    this.confirmOpen = false;
    this.#confirmResolver?.(result);
    this.#confirmResolver = null;
  }
}

export const ui = new UiStore();

import { commitSet, loadLibrary } from '$lib/data/storage';
import { loadBundledSets } from '$lib/data/bundled';
import { validateImportedSet } from '$lib/domain/import-validation';
import { uid } from '$lib/domain/utils';
import { normalizeSetCategory, type CategoryFilter, type FlashCardSet } from '$lib/types';
import { ui } from './ui.svelte';

function ensureSet(set: FlashCardSet): FlashCardSet {
  return {
    ...set,
    id: set.id || uid('set'),
    category: normalizeSetCategory(set.category),
  };
}

class SetsStore {
  sets = $state<FlashCardSet[]>([]);
  loaded = $state(false);

  get bundled(): FlashCardSet[] {
    return this.sets.filter((s) => s.bundled);
  }

  get user(): FlashCardSet[] {
    return this.sets.filter((s) => !s.bundled);
  }

  byId(id: string): FlashCardSet | undefined {
    return this.sets.find((s) => s.id === id);
  }

  forCategory(filter: CategoryFilter): FlashCardSet[] {
    if (filter === 'all') return this.sets;
    return this.sets.filter((s) => normalizeSetCategory(s.category) === filter);
  }

  backups = $state<FlashCardSet[]>([]);
  warning = $state('');
  unavailable = $state(false);
  private loading?: Promise<void>;

  load() {
    return this.loading ??= this.initialize();
  }

  private async initialize() {
    const bundled = loadBundledSets();
    try {
      const library = await loadLibrary();
      this.sets = library.user;
      this.backups = library.backups;
      if (library.skipped) this.warning = 'Some saved sets could not be read. Previous versions are shown where available.';
    } catch (error) {
      console.warn('Could not open the FlashCards library.', error);
      this.unavailable = true;
      const reason = error instanceof Error ? ' (' + error.name + ')' : '';
      this.warning = 'Could not open IndexedDB' + reason + '. Saving sets is unavailable. You can still study bundled sets.';
    }
    this.sets = [...await bundled, ...this.user];
    this.loaded = true;
  }

  async save(set: FlashCardSet, draftId = set.id): Promise<boolean> {
    await this.load();
    if (set.bundled || this.byId(set.id)?.bundled) return false;
    const next = ensureSet($state.snapshot(set));
    return this.change(next.id, next, draftId);
  }

  private async change(id: string, next?: FlashCardSet, draftId = id) {
    try {
      if (this.unavailable) {
        ui.showToast('Your library is unavailable. Changes were not saved.', 'error');
        return false;
      }
      const previous = await commitSet(id, next, draftId);
      if (previous && validateImportedSet(previous).valid) {
        this.backups = [...this.backups.filter((s) => s.id !== id), previous];
      }
      if (!next) this.sets = this.sets.filter((s) => s.id !== id);
      else if (this.byId(id)) this.sets = this.sets.map((s) => s.id === id ? next : s);
      else this.sets = [...this.sets, next];
      return true;
    } catch {
      ui.showToast('Could not save changes. Check your browser storage and try again.', 'error');
      return false;
    }
  }

  async remove(id: string) {
    const set = this.byId(id);
    if (!set || set.bundled) return false;
    return this.change(id);
  }

  exportSet(id: string): void {
    const set = this.byId(id);
    if (!set) return;
    const data: Record<string, unknown> = {
      name: set.name,
      cards: set.cards,
      exportedAt: new Date().toISOString(),
    };
    if (set.year != null && set.year !== '') data.year = set.year;
    if (set.creator) data.creator = set.creator;
    if (set.subject) data.subject = set.subject;
    if (set.grade) data.grade = set.grade;
    data.category = normalizeSetCategory(set.category);
    if (set.color) data.color = set.color;
    if (set.rounds?.length) data.rounds = set.rounds;

    this.download(JSON.stringify(data, null, 2), set.name.replace(/[^a-z0-9]/gi, '_') + '.json');
  }

  private download(contents: string, fileName: string) {
    const blob = new Blob([contents], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  async importFile(file: File) {
    try {
      const result = validateImportedSet(JSON.parse(await file.text()));
      if (!result.valid) {
        ui.showToast(result.error, 'error');
        return;
      }
      if (await this.save({ ...result.data, id: uid('set') })) {
        ui.showToast('Set imported successfully!', 'success');
      }
    } catch {
      ui.showToast('Could not read this file. Please choose a valid JSON file.', 'error');
    }
  }

  async copyBundled(id: string): Promise<FlashCardSet | null> {
    const set = this.byId(id);
    if (!set?.bundled) return null;
    // structuredClone cannot clone the $state proxy; snapshot it to a plain object first.
    const copy: FlashCardSet = $state.snapshot(set) as FlashCardSet;
    delete copy.bundled;
    delete copy.bundledFileName;
    copy.id = uid('set');

    const names = new Set(this.sets.map((s) => s.name));
    let name = copy.name;
    let n = 0;
    while (names.has(name)) {
      n++;
      name = `${set.name} (${n})`;
    }
    copy.name = name;

    if (!await this.save(copy)) return null;
    ui.showToast(`Copied “${copy.name}”`, 'success');
    return copy;
  }
}

export const setsStore = new SetsStore();

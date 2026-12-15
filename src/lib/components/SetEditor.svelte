<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { parseYearInput, uid } from '$lib/domain/utils';
  import { getRecord, saveRecord } from '$lib/data/storage';
  import { setsStore } from '$lib/state/sets.svelte';
  import { ui } from '$lib/state/ui.svelte';
  import { normalizeSetCategory, type FlashCard, type FlashCardSet } from '$lib/types';
  import { createDraft, emptyCard, missingField, type Draft } from './editor/model';
  import Metadata from './editor/Metadata.svelte';
  import Rounds from './editor/Rounds.svelte';
  import Card from './editor/Card.svelte';

  let { existing = null }: { existing?: FlashCardSet | null } = $props();
  const draftId = $derived(existing?.id ?? 'new');
  let draft = $state<Draft>();
  let busy = $state(false);
  let uploading = $state(0);
  let validate = $state(false);
  let status = $state('');
  let baseline = '';
  let revision = 0;

  onMount(async () => {
    await ui.loadPreferences();
    const initial = createDraft(existing, ui.category);
    try {
      const saved = await getRecord<Draft>('draft:' + draftId);
      if (saved) status = 'Draft restored';
      draft = saved ?? initial;
    } catch {
      draft = initial;
      status = 'Draft storage unavailable';
    }
    baseline = JSON.stringify(draft);
  });

  $effect(() => {
    if (!draft || busy) return;
    const json = JSON.stringify(draft);
    if (json === baseline) return;
    baseline = json;
    const current = ++revision;
    status = 'Saving draft…';
    saveRecord('draft:' + draftId, JSON.parse(json)).then(() => {
      if (current === revision) status = 'Draft saved';
    }).catch(() => {
      if (current === revision) status = 'Draft could not be saved. Check browser storage.';
    });
  });

  async function discard() {
    if (!await ui.showConfirm('Discard this draft and return to the saved version?')) return;
    busy = true;
    try {
      await saveRecord('draft:' + draftId, undefined);
      revision++;
      draft = createDraft(existing, ui.category);
      baseline = JSON.stringify(draft);
      validate = false;
      status = '';
    } catch {
      ui.showToast('Could not discard draft', 'error');
    } finally { busy = false; }
  }

  async function save() {
    if (busy || !draft || uploading) return;
    const { name, year, category, creator, subject, color, colorText, roundsEnabled, rounds, cards } = draft;
    validate = true;
    const pending = cards.find((card) => missingField(card));
    if (pending) {
      await tick();
      document.getElementById(pending.id)?.querySelector<HTMLTextAreaElement>(
        missingField(pending) === 'question' ? '.card-question' : '.card-answer',
      )?.focus();
      ui.showToast('Complete or remove the highlighted cards. Your draft stays open.', 'warning');
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) {
      ui.showToast('Please enter a set name', 'warning');
      return;
    }
    const parsedYear = parseYearInput(year);
    if (year.trim() && parsedYear === null) {
      ui.showToast('Please enter a valid year (e.g. 2024) or range (e.g. 2024-2025)', 'warning');
      return;
    }
    const resolvedColor = /^#[0-9A-Fa-f]{6}$/.test(colorText.trim()) ? colorText.trim() : color;

    const savedCards: FlashCard[] = [];
    for (const c of cards) {
      const questions = c.questions
        .map((q) => ({ text: q.text.trim(), order: q.order }))
        .filter((q) => q.text)
        .map((q, i) => ({ ...q, order: i + 1 }));
      const answer = c.answer.trim();
      const card: FlashCard = { questions, answer };
      const hints = [c.hint.trim(), ...c.otherHints].filter(Boolean);
      if (hints.length) card.hints = hints;
      if (c.doNotAccept.trim()) card.doNotAccept = c.doNotAccept.trim();
      if (c.image.trim()) card.image = c.image.trim();
      if (roundsEnabled && c.roundId) card.roundId = c.roundId;
      savedCards.push(card);
    }

    if (!savedCards.length) {
      ui.showToast('Please add at least one card with a question and answer', 'warning');
      return;
    }

    const setData: FlashCardSet = {
      id: existing?.id ?? uid('set'),
      name: trimmed,
      cards: savedCards,
    };
    const savedCategory = normalizeSetCategory(category);
    if (parsedYear) setData.year = parsedYear;
    if (creator.trim()) setData.creator = creator.trim();
    if (subject.trim()) setData.subject = subject.trim();
    setData.category = savedCategory;
    if (savedCategory === 'high-school' && draft.grade?.trim()) setData.grade = draft.grade.trim();
    if (resolvedColor && resolvedColor !== '#6b7280') setData.color = resolvedColor;
    if (roundsEnabled && rounds.length) setData.rounds = [...rounds];

    busy = true;
    if (await setsStore.save(setData, draftId)) {
      ui.showToast('Set saved', 'success');
      await goto('/');
    } else busy = false;
  }

  async function removeSet() {
    if (!existing || busy || !await ui.showConfirm('Delete this set and its draft?')) return;
    busy = true;
    if (await setsStore.remove(existing.id)) {
      ui.showToast('Set deleted', 'success');
      await goto('/');
    } else busy = false;
  }
</script>

<div class="editor-header">
  <a href="/" id="backToMainBtn" class="btn btn-secondary">← Back</a>
  <h2 id="editorTitle">{existing ? 'Edit Set' : 'Create New Set'}</h2>
  <a href="/create" id="newSetBtn" class="btn btn-secondary btn-small">New set</a>
</div>

{#if draft}
  <fieldset class="editor-grid" disabled={busy}>
    <aside class="editor-meta">
      <Metadata bind:draft />
      <Rounds bind:draft />
    </aside>
    <div class="editor-cards">
      <div class="cards-editor">
        <div class="cards-header">
          <h3>Cards</h3>
          <div class="cards-header-actions">
            <button id="addCardBtn" class="btn btn-small" type="button" onclick={() => (draft?.cards.push(emptyCard()))}>+ Add Card</button>
          </div>
        </div>
        <div id="cardsList" class="cards-list">

          {#each draft.cards as card, i (card.id)}
            <Card bind:card={draft.cards[i]} {i} {validate} bind:uploading
              rounds={draft.roundsEnabled ? draft.rounds : []}
              remove={() => draft?.cards.splice(i, 1)} />
          {/each}
        </div>
      </div>
      <div class="editor-actions">
        <button id="saveSetBtn" class="btn btn-primary" type="button" disabled={!!uploading} onclick={save}>Save Set</button>
        {#if status}
          <button type="button" class="btn btn-secondary" onclick={discard}>Discard draft</button>
          <span role="status">{status}</span>
        {/if}
        {#if existing && !existing.bundled}
          <button id="deleteSetBtn" class="btn btn-danger" type="button" onclick={removeSet}>Delete Set</button>
        {/if}
      </div>
    </div>

  </fieldset>
{:else}
  <p>Loading editor…</p>
{/if}

<style>
  fieldset { border: 0; padding: 0; min-width: 0; }
  .editor-actions { align-items: center; }
  [role="status"] { color: var(--text-muted); font-size: .875rem; }
/* Wide screens split the editor: a sticky metadata rail beside the card list. */
.editor-grid {
    display: grid;
    grid-template-columns: minmax(280px, 360px) minmax(0, 1fr);
    gap: clamp(24px, 2.6vw, 48px);
    align-items: start;
}

.editor-meta {
    position: sticky;
    top: var(--gutter-y);
    max-height: calc(100vh - var(--gutter-y) * 2);
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-gutter: stable;
}

.editor-meta :global(.form-group),
.editor-meta :global(.rounds-section) {
    max-width: none;
}

.editor-cards {
    min-width: 0;
}

.cards-editor {
    margin-bottom: 28px;
}

@media (max-width: 1023px) {
    .editor-grid {
        grid-template-columns: minmax(0, 1fr);
    }

    .editor-meta {
        position: static;
        max-height: none;
        overflow: visible;
        max-width: var(--content-wide);
    }
}

.cards-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    margin-bottom: 16px;
}

.cards-header h3 {
    margin: 0;
}

.cards-header {
    padding-bottom: 16px;
    border-bottom: 1px solid var(--border);
}

.cards-header-actions {
    display: flex;
    gap: 8px;
}

.cards-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(440px, 1fr));
    align-content: start;
    gap: 14px;
    margin-top: 18px;
}

@media (max-width: 620px) {
    .cards-list {
        grid-template-columns: minmax(0, 1fr);
    }
}

.editor-actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 8px;
    padding-top: 24px;
    border-top: 1px solid var(--border);
}

.editor-actions .btn {
    padding: 12px 24px;
}

  @media (max-width: 600px) { .editor-actions .btn { flex: 1; } }
</style>

<script lang="ts">
  import { processImageFile } from '$lib/domain/image';
  import { ui } from '$lib/state/ui.svelte';
  import { roundLabel, type FlashCardRound } from '$lib/types';
  import { missingField, type EditorCard } from './model';
  import Questions from './Questions.svelte';

  let { card = $bindable(), i, rounds, remove, validate, uploading = $bindable() }: {
    card: EditorCard; i: number; rounds: FlashCardRound[]; remove: () => void;
    validate: boolean; uploading: number;
  } = $props();
  const missing = $derived(validate && missingField(card));
  async function onImageFile(card: EditorCard, e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    uploading++;
    try {
      const result = await processImageFile(file);
      card.image = result.dataURI;

      if (result.message) ui.showToast(result.message, 'info');
    } catch (err) {
      ui.showToast(err instanceof Error ? err.message : 'Error loading image.', 'error');
    }
    uploading--;
    input.value = '';
  }

</script>
<div class="card-item" class:invalid={missing} id={card.id}>
  <div class="card-item-header">
    <span class="card-item-number">Card {i + 1}</span>
    <button class="btn btn-danger btn-small" type="button" onclick={remove}>Remove</button>
  </div>
  {#if missing}<p role="alert">Card {i + 1} needs {missing === 'answer' ? 'an answer' : 'a question'}.</p>{/if}
  <div class="card-item-inputs">
    {#if rounds.length}
      <div class="card-round-select-wrapper">
        <label for="round-{card.id}">Round:</label>
        <select id="round-{card.id}" class="card-round-select" bind:value={card.roundId}>
          <option value="">No Round</option>
          {#each rounds as r}
            <option value={r.id}>{roundLabel(r)}</option>
          {/each}
        </select>
      </div>
    {/if}

    <Questions bind:card />
    <textarea aria-label="Answer" placeholder="Answer" class="card-answer" bind:value={card.answer}></textarea>
    <div class="answer-syntax-hint">
      <small>Tip: Use (option1/option2) for interchangeable words, [optional] for optional prefixes or suffixes</small>
      <small>Examples: Conservation of (mass/matter), [Law of] Conservation of (mass/matter)</small>
    </div>
    <div class="hints-section">
      <label for="hint-{card.id}">Hint (optional, always visible)</label>
      <input id="hint-{card.id}" type="text" placeholder="Hint (e.g., multi-word answer)" class="card-hint" maxlength="100" bind:value={card.hint} />
    </div>
    <div class="hints-section">
      <label for="dna-{card.id}">DO NOT ACCEPT (optional, always visible)</label>
      <input id="dna-{card.id}" type="text" placeholder="DO NOT ACCEPT (e.g., incorrect answer variation)" class="card-do-not-accept" maxlength="100" bind:value={card.doNotAccept} />
    </div>
    <div class="hints-section">
      <label for="img-{card.id}">Image (optional – SVG, JPG, PNG, or WebP)</label>
      <div class="image-input-wrapper">
        <textarea id="img-{card.id}" placeholder="Paste SVG code or base64 data URI here, or use file upload below" class="card-image-svg" rows="4" bind:value={card.image}></textarea>
        <input type="file" disabled={uploading > 0} accept=".svg,.jpg,.jpeg,.png,.webp,image/svg+xml,image/jpeg,image/png,image/webp" class="card-image-file" onchange={(e) => onImageFile(card, e)} />
        <button type="button" class="btn btn-secondary btn-tiny card-image-clear" onclick={() => (card.image = '')}>Clear Image</button>
      </div>
    </div>
  </div>
</div>

<style>
.card-item {
    padding: 20px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-card);
    transition: border-color var(--dur) var(--ease);
}

.card-item:focus-within {
    border-color: var(--border-strong);
}

.card-item-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--border);
}

.card-item-number {
    font-size: 0.72rem;
    font-weight: 650;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--text-muted);
}

.card-item-header .btn-danger {
    background: transparent;
    border-color: var(--border);
    color: var(--text-muted);
}

.card-item-header .btn-danger:hover {
    background: var(--color-wrong-soft);
    border-color: var(--color-wrong);
    color: var(--color-wrong);
}

.card-item-inputs {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.card-item-inputs textarea {
    width: 100%;
}

.card-round-select-wrapper {
    display: flex;
    align-items: center;
    gap: 10px;
}

.card-round-select-wrapper label {
    margin-bottom: 0;
}

.card-round-select-wrapper select {
    width: auto;
    min-width: 150px;
    padding: 8px 34px 8px 12px;
    font-size: 0.86rem;
}
.answer-syntax-hint {

    display: flex;
    flex-direction: column;
    gap: 3px;
    margin-top: -8px;
    padding-left: 2px;
}

.answer-syntax-hint small {
    font-size: 0.755rem;
    line-height: 1.5;
    color: var(--text-dim);
}

.hints-section {
    display: block;
}

.hints-section input.card-hint {
    border-left: 3px solid var(--color-warning);
}

.hints-section input.card-do-not-accept {
    border-left: 3px solid var(--color-wrong);
}

.image-input-wrapper {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.image-input-wrapper textarea.card-image-svg {
    min-height: 84px;
    font-family: var(--font-mono);
    font-size: 0.8rem;
    line-height: 1.5;
}

.card-image-clear {
    align-self: flex-start;
}

  .invalid, .invalid:focus-within { border-color: var(--color-wrong); }
  [role="alert"] { color: var(--color-wrong); }
</style>

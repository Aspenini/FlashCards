<script lang="ts">
  import { uid } from '$lib/domain/utils';
  import { ui } from '$lib/state/ui.svelte';
  import { roundLabel, type FlashCardRound } from '$lib/types';
  import type { Draft } from './model';
  let { draft = $bindable() }: { draft: Draft } = $props();
  function toggleRounds(e: Event) {
    if (!(e.currentTarget as HTMLInputElement).checked) {
      const assigned = draft.cards.some((c) => c.roundId);
      if (assigned) {
        ui.showToast('Cannot disable rounds. Remove round assignments from all cards first.', 'warning');
        (e.currentTarget as HTMLInputElement).checked = true;
      }
    }
  }

  function addRound() {
    const existingNums = draft.rounds.map((r) => r.number);
    let suggested = 1;
    while (existingNums.includes(suggested)) suggested++;
    const input = prompt('Enter round number:', String(suggested));
    if (input === null) return;
    const num = Number(input);
    if (!Number.isSafeInteger(num) || num < 1) {
      ui.showToast('Please enter a valid positive number', 'warning');
      return;
    }
    if (existingNums.includes(num)) {
      ui.showToast(`Round ${num} already exists.`, 'warning');
      return;
    }
    draft.rounds = [...draft.rounds, { id: uid('round'), number: num }].sort((a, b) => a.number - b.number);
  }

  function editRound(round: FlashCardRound) {
    const others = draft.rounds.filter((r) => r.id !== round.id).map((r) => r.number);
    const input = prompt(`Enter new number for Round ${round.number}:`, String(round.number));
    if (input === null) return;
    const num = Number(input);
    if (!Number.isSafeInteger(num) || num < 1) {
      ui.showToast('Please enter a valid positive number', 'warning');
      return;
    }
    if (others.includes(num)) {
      ui.showToast(`Round ${num} already exists.`, 'warning');
      return;
    }
    draft.rounds = draft.rounds.map((r) => (r.id === round.id ? { ...r, number: num } : r)).sort((a, b) => a.number - b.number);
  }

  function removeRound(id: string) {
    if (draft.rounds.length <= 1) {
      ui.showToast('You must have at least one round', 'warning');
      return;
    }
    draft.rounds = draft.rounds.filter((r) => r.id !== id);
    draft.cards = draft.cards.map((c) => (c.roundId === id ? { ...c, roundId: '' } : c));
  }

</script>
<div class="form-group">
  <label class="checkbox-label">
    <input type="checkbox" id="roundsEnabled" bind:checked={draft.roundsEnabled} onchange={toggleRounds} />
    <span>Enable Rounds (group cards into rounds)</span>
  </label>
</div>

{#if draft.roundsEnabled}
  <div id="roundsSection" class="rounds-section">
    <div class="rounds-header">
      <h3>Rounds</h3>
      <button id="addRoundBtn" class="btn btn-secondary btn-small" type="button" onclick={addRound}>+ Add Round</button>
    </div>
    <div id="roundsList" class="rounds-list">
      {#each draft.rounds as r (r.id)}
        <div class="round-item">
          <span>{roundLabel(r)}</span>
          <button class="btn btn-secondary btn-tiny" type="button" onclick={() => editRound(r)}>Edit</button>
          <button class="btn btn-danger btn-tiny" type="button" onclick={() => removeRound(r.id)}>×</button>
        </div>
      {/each}
    </div>
  </div>
{/if}

<style>

.rounds-section {
    padding: 20px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
}

.rounds-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    margin-bottom: 16px;
}

.rounds-header h3 {
    margin: 0;
}

.rounds-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.round-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 8px 7px 14px;
    background: var(--bg-inset);
    border: 1px solid var(--border);
    border-radius: var(--radius-pill);
    font-size: 0.85rem;
    color: var(--text-secondary);
}

</style>

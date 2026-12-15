<script lang="ts">
  import { study } from '$lib/state/study.svelte';
  import { ui } from '$lib/state/ui.svelte';
  const label = $derived(study.rules.teams ? 'Team' : 'Player');
  let editing = $state('');
  let adjustment = $state(0);

  function add(e: SubmitEvent) {
    e.preventDefault();
    const error = study.addPlayer(study.newPlayerName);
    if (error) ui.showToast(error, 'warning');
  }
</script>

<section class="mod-players-section">
  <div class="mod-players-header">
    <h3>{label}s</h3>
    <form class="mod-player-add-row" onsubmit={add}>
      <input type="text" class="text-input" aria-label="{label} name" placeholder="Add {label.toLowerCase()}…" maxlength="40" bind:value={study.newPlayerName} />
      <button class="btn btn-primary btn-small" type="submit">Add</button>
    </form>
  </div>

  <div class="mod-players-list">
    {#each study.players as p (p.name)}
      {@const eligible = !study.recipient && (!study.bonusFor || study.bonusFor === p.name)}
      <div class="mod-player-row" class:just-scored={study.recipient === p.name}>
        <span class="mod-player-name">{p.name}</span>
        <span class="mod-player-score-badge">{p.score}</span>
        <div class="mod-player-actions">
          {#if study.rules.penalty}
            <button disabled={!eligible} aria-label="Penalize {p.name}" onclick={() => study.score(p.name, 'Penalty')}>−{study.rules.penalty}</button>
          {/if}
          <button disabled={!eligible} class="mod-award-btn" aria-label="Award {p.name}" onclick={() => study.score(p.name, study.kind)}>+{study.bonusFor ? study.rules.bonus : study.rules.tossup}</button>
          <button aria-label="Adjust {p.name}" onclick={() => { editing = editing === p.name ? '' : p.name; adjustment = 0; }}>Edit</button>
        </div>
        {#if editing === p.name}
          <form class="adjust" onsubmit={(e) => {
            e.preventDefault();
            study.score(p.name, 'Correction', adjustment);
            editing = '';
          }}>
            <label>Score adjustment (±)<input type="number" min="-10000" max="10000" required bind:value={adjustment} /></label>
            <button class="btn btn-secondary btn-small" disabled={!adjustment}>Apply</button>
            {#if study.canRemove(p.name)}
              <button class="btn btn-danger btn-small" type="button" onclick={() => { study.removePlayer(p.name); editing = ''; }}>Remove</button>
            {/if}
          </form>
        {/if}
      </div>
    {:else}
      <p class="hint">Add a {label.toLowerCase()} to start scoring.</p>
    {/each}
  </div>
  {#each study.scores as event, i}
    <div class="event">
      <span>{event.name} · {event.reason} {event.points > 0 ? '+' : ''}{event.points}</span>
      <button class="btn btn-secondary btn-tiny" onclick={() => study.scores.splice(i, 1)}>Undo</button>
    </div>
  {/each}
</section>

<style>
.mod-players-section {
    padding: 22px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
}

.mod-players-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 16px;
}

.mod-players-header h3 {
    margin: 0;
}

.mod-player-add-row {
    display: flex;
    gap: 8px;
}

.mod-player-add-row .text-input {
    width: 190px;
    padding: 8px 12px;
    font-size: 0.88rem;
}

.mod-players-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.mod-player-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px 10px 16px;
    background: var(--bg-inset);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    transition: border-color var(--dur) var(--ease), background-color var(--dur) var(--ease);
}

.mod-player-row.just-scored {
    border-color: var(--color-correct);
    background: var(--color-correct-soft);
}

.mod-player-name {
    flex: 1;
    font-weight: 550;
    color: var(--text-primary);
}

.mod-player-score-badge {
    min-width: 38px;
    padding: 3px 10px;
    background: var(--accent-soft);
    border-radius: var(--radius-pill);
    text-align: center;
    font-weight: 650;
    color: var(--accent);
    font-variant-numeric: tabular-nums;
}

.mod-player-actions {
    display: flex;
    gap: 6px;
}

.mod-player-actions button {
    padding: 5px 11px;
    background: none;
    border: 1px solid var(--border);
    border-radius: var(--radius-xs);
    color: var(--text-muted);
    font-size: 0.83rem;
    font-weight: 600;
    cursor: pointer;
    transition: background-color var(--dur) var(--ease), color var(--dur) var(--ease), border-color var(--dur) var(--ease);
}

.mod-player-actions .mod-award-btn {
    background: var(--color-correct);
    border-color: var(--color-correct);
    color: var(--color-correct-ink);
}

.mod-player-actions .mod-award-btn:hover,
.mod-player-actions .mod-award-btn:focus-visible {
    background: var(--color-correct-hover);
    border-color: var(--color-correct-hover);
}

  .mod-players-section { grid-area: players; min-width: 0; }
  .mod-player-add-row { width: 100%; }
  .mod-player-add-row .text-input { min-width:0; flex:1; }
  .mod-player-row, .adjust { flex-wrap:wrap; }
  .mod-player-name, .event span { overflow-wrap:anywhere; }
  .mod-player-actions button:disabled { opacity:.4; cursor:default; }
  .adjust, .event { display:flex; align-items:center; gap:8px; width:100%; }
  .adjust input { width: 100%; }
  .event { margin-top:12px; justify-content:space-between; font-size:.85rem; }
</style>

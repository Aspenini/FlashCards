<script lang="ts">
  import { goto } from '$app/navigation';
  import CategorySelect from '$lib/components/CategorySelect.svelte';
  import { setsStore } from '$lib/state/sets.svelte';
  import { onMount } from 'svelte';
  import { defaultRules } from '$lib/domain/competition';
  import { study, savedMatch, type Match } from '$lib/state/study.svelte';
  import { ui } from '$lib/state/ui.svelte';
  import { roundLabel } from '$lib/types';

  let setId = $state(study.lastSetup.setId);
  let roundId = $state(study.lastSetup.roundId);
  let progressive = $state(study.lastSetup.progressive);
  let moderator = $state(study.lastSetup.moderator);

  let rules = $state({ ...(study.lastSetup.rules ?? defaultRules) });
  let saved = $state<Match>();
  let ready = $state(false);

  onMount(async () => {
    try { saved = await savedMatch(); }
    catch { ui.showToast('Competition storage unavailable', 'warning'); }
    ready = true;
  });

  function resume(match: Match) {
    study.resume(match);
    goto('/study/play');
  }

  const categorySets = $derived(setsStore.forCategory(ui.category));
  const selected = $derived(setsStore.byId(setId));
  const rounds = $derived(selected?.rounds?.length ? [...selected.rounds].sort((a, b) => a.number - b.number) : []);

  $effect(() => {
    if (!setsStore.loaded) return;
    const inCategory = categorySets.some((s) => s.id === setId);
    if (setId && !inCategory) {
      setId = categorySets[0]?.id ?? '';
      roundId = '';
    } else if (!setId && categorySets.length) {
      setId = study.lastSetup.setId && categorySets.some((s) => s.id === study.lastSetup.setId)
        ? study.lastSetup.setId
        : categorySets[0].id;
    }
  });

  async function start() {
    if (moderator && saved && !await ui.showConfirm('Replace the saved competition with a new one?')) return;
    const err = study.start({ setId, roundId, progressive, moderator, rules: { ...rules } });
    if (err) {
      ui.showToast(err, 'warning');
      return;
    }
    goto('/study/play');
  }
</script>

<div id="studySetupView" class="view active page-enter" role="region" aria-label="Study setup">
  <div class="setup-header">
    <a href="/" id="backToMainFromSetupBtn" class="btn btn-secondary">← Back</a>
    <h2>Study Setup</h2>
  </div>
  {#if saved}
    <section class="resume">
      <div><strong>{saved.setName}</strong>
        <p>Card {saved.index + 1} of {saved.cards.length} · {saved.names.length} {saved.lastSetup.rules?.teams ? 'teams' : 'players'}</p>
      </div>
      <button type="button" class="btn btn-primary" onclick={() => saved && resume(saved)}>Resume competition</button>
    </section>
  {/if}
  <div class="setup-content">
    <div class="form-group">
      <label for="categorySelectSetup">Category</label>
      <CategorySelect
        id="categorySelectSetup"
        class="select-input category-select"
        allowAll
        bind:value={() => ui.category, (category) => ui.setCategory(category)}
      />
    </div>
    <div class="form-group">
      <label for="selectedSet">Select Set</label>
      <select id="selectedSet" class="select-input" bind:value={setId} onchange={() => (roundId = '')}>
        <option value="">Select a set...</option>
        {#each categorySets as set}
          <option value={set.id}>{set.name} ({set.cards.length} {set.cards.length === 1 ? "card" : "cards"})</option>
        {/each}
      </select>
    </div>
    {#if rounds.length}
      <div class="form-group" id="roundSelectGroup">
        <label for="selectedRound">Select Round</label>
        <select id="selectedRound" class="select-input" bind:value={roundId}>
          <option value="">All Rounds</option>
          {#each rounds as r}
            <option value={r.id}>{roundLabel(r)}</option>
          {/each}
        </select>
      </div>
    {/if}
    <div class="form-group">
      <label class="checkbox-label">
        <input type="checkbox" id="progressiveMode" bind:checked={progressive} />
        <span>Progressive Mode (questions shown in order, can add more before answering)</span>
      </label>
    </div>
    <div class="form-group">
      <label class="checkbox-label">
        <input type="checkbox" id="moderatorMode" bind:checked={moderator} />
        <span>Moderator Mode (show question &amp; answer together, manage players &amp; points)</span>
      </label>
    </div>
    {#if moderator}
      <fieldset>
        <legend>Competition rules</legend>
        <label class="checkbox-label"><input type="checkbox" bind:checked={rules.teams} />Score teams instead of individual players</label>
        <div class="rules">
          <label>Timer in seconds<input type="number" min="0" max="3600" bind:value={rules.seconds} /></label>
          <label>Toss-up points<input type="number" min="1" max="1000" bind:value={rules.tossup} /></label>
          <label>Bonus points<input type="number" min="1" max="1000" bind:value={rules.bonus} /></label>
          <label>Penalty points<input type="number" min="0" max="1000" bind:value={rules.penalty} /></label>
        </div>
        <p class="hint">Use 0 to disable the timer or penalties. After a toss-up, you can give the winner the next card as a bonus.</p>
      </fieldset>
    {/if}
    <button disabled={!ready || !setsStore.loaded || !setId} id="startStudyBtn" class="btn btn-primary" type="button" onclick={start}>{moderator ? 'Start competition' : 'Start Studying'}</button>
  </div>
</div>

<style>
  .resume, fieldset {
    max-width: var(--content-narrow);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    padding: 18px;
    margin-bottom: 16px;
    min-width: 0;
  }
  .resume { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; background:var(--accent-soft); }
  .resume p { color:var(--text-secondary); font-size:.85rem; }
  legend { padding-inline: 6px; font-weight:600; }
  .rules { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr)); gap:14px; margin-block:16px; }
  .rules input { width:100%; margin-top:6px; }
</style>

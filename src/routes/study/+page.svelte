<script lang="ts">
  import { goto } from '$app/navigation';
  import CategorySelect from '$lib/components/CategorySelect.svelte';
  import { setsStore } from '$lib/state/sets.svelte';
  import { study } from '$lib/state/study.svelte';
  import { ui } from '$lib/state/ui.svelte';

  let setId = $state(study.lastSetup.setId);
  let roundId = $state(study.lastSetup.roundId);
  let progressive = $state(study.lastSetup.progressive);
  let moderator = $state(study.lastSetup.moderator);

  const categorySets = $derived(setsStore.forCategory(ui.category));
  const selected = $derived(setsStore.byId(setId));
  const rounds = $derived(selected?.rounds?.length ? [...selected.rounds].sort((a, b) => a.number - b.number) : []);

  $effect(() => {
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

  function start() {
    const err = study.start({ setId, roundId, progressive, moderator });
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
  <div class="setup-content">
    <div class="form-group">
      <label for="categorySelectSetup">Category</label>
      <CategorySelect
        id="categorySelectSetup"
        class="select-input category-select"
        allowAll
        bind:value={ui.category}
        onchange={() => ui.setCategory(ui.category)}
      />
    </div>
    <div class="form-group">
      <label for="selectedSet">Select Set</label>
      <select id="selectedSet" class="select-input" bind:value={setId} onchange={() => (roundId = '')}>
        <option value="">Select a set...</option>
        {#each categorySets as set}
          <option value={set.id}>{set.name} ({set.cards.length} cards)</option>
        {/each}
      </select>
    </div>
    {#if rounds.length}
      <div class="form-group" id="roundSelectGroup">
        <label for="selectedRound">Select Round</label>
        <select id="selectedRound" class="select-input" bind:value={roundId}>
          <option value="">All Rounds</option>
          {#each rounds as r}
            <option value={r.id}>Round {r.number}</option>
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
    <button id="startStudyBtn" class="btn btn-primary" type="button" onclick={start}>Start Studying</button>
  </div>
</div>

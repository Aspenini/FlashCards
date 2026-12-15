<script lang="ts">
  import { uid } from '$lib/domain/utils';
  import CategorySelect from '$lib/components/CategorySelect.svelte';
  import SetCard from '$lib/components/SetCard.svelte';
  import ThemeSelect from '$lib/components/ThemeSelect.svelte';
  import { setsStore } from '$lib/state/sets.svelte';
  import { ui } from '$lib/state/ui.svelte';
  import { APP_VERSION, SET_CATEGORY_LABELS, normalizeSetCategory, type FlashCardSet } from '$lib/types';

  let query = $state('');
  let importInput: HTMLInputElement | undefined = $state();
  let logoFailed = $state(false);

  const q = $derived(query.trim().toLowerCase());
  function matchesQuery(set: FlashCardSet) {
    if (!q) return true;
    const fields = [
      set.name, set.subject, SET_CATEGORY_LABELS[normalizeSetCategory(set.category)],
      set.grade && set.grade + ' Grade',
      ...(set.rounds ?? []).map((round) => round.title),
    ];
    return fields.some((value) => value?.toLowerCase().includes(q));
  }
  const bundled = $derived(
    setsStore.forCategory(ui.category).filter((s) => s.bundled && matchesQuery(s)),
  );
  const user = $derived(setsStore.user.filter(matchesQuery));
</script>

<div id="mainView" class="view active page-enter" role="region" aria-label="Home">
  <div class="main-header">
    <div class="header-top">
      <div class="site-logo">
        <img
          id="siteLogo"
          src="/img/logo.png"
          alt="FlashCards"
          class:failed={logoFailed}
          onerror={() => (logoFailed = true)}
        />
        <h1 id="siteLogoFallback" class="site-logo-fallback" class:visible={logoFailed}>FlashCards</h1>
      </div>
      <div class="theme-select-row theme-select-row-main">
        <label for="themeSelectMain">Theme</label>
        <ThemeSelect id="themeSelectMain" />
      </div>
    </div>
    <div class="button-group">
      <a href="/create" id="createSetBtn" class="btn btn-primary">Create New Set</a>
      <a href="/study" id="studyBtn" class="btn btn-primary" class:disabled={setsStore.sets.length === 0} aria-disabled={setsStore.sets.length === 0}>Study</a>
      <button id="importSetBtn" class="btn btn-secondary" type="button" onclick={() => importInput?.click()}>Import Set</button>
      <button id="printBtn" class="btn btn-secondary" type="button" onclick={() => (ui.printOpen = true)}>Print</button>
    </div>
  </div>
  <input
    type="file"
    id="importFileInput"
    accept=".json"
    hidden
    bind:this={importInput}
    onchange={(e) => {
      const file = (e.currentTarget as HTMLInputElement).files?.[0];
      if (file) setsStore.importFile(file);
      (e.currentTarget as HTMLInputElement).value = '';
    }}
  />

  {#if setsStore.sets.length > 4}
    <div class="library-toolbar">
      <div class="search-row">
        <input type="search" placeholder="Search sets…" bind:value={query} aria-label="Search sets" />
      </div>
    </div>
  {/if}

  <div class="sets-container">
    {#if setsStore.bundled.length}
      <div id="bundledSetsContainer">
        <div class="bundled-sets-header">
          <h2>Bundled Sets {#if bundled.length}<span class="count">{bundled.length}</span>{/if}</h2>
          <div class="category-select-row">
            <label for="categorySelectMain">Category</label>
            <CategorySelect
              id="categorySelectMain"
              allowAll
              bind:value={() => ui.category, (category) => ui.setCategory(category)}
            />
          </div>
        </div>
        <div id="bundledSetsList" class="sets-list">
          {#if bundled.length}
            {#each bundled as set (set.id)}
              <SetCard {set} />
            {/each}
          {:else}
            <p class="empty-message">
              {#if q}
                No matching bundled sets.
              {:else if ui.category === 'all'}
                No bundled sets.
              {:else}
                No {SET_CATEGORY_LABELS[ui.category]} bundled sets.
              {/if}
            </p>
          {/if}
        </div>
      </div>
    {/if}
    <h2>Your Sets {#if user.length}<span class="count">{user.length}</span>{/if}</h2>
    {#if setsStore.warning}
      <div class="storage-notice">
        <p role="alert">{setsStore.warning}</p>
        {#if setsStore.unavailable}
          <button class="btn btn-secondary btn-small" onclick={() => location.reload()}>Retry storage</button>
        {/if}
      </div>
    {/if}
    <div id="setsList" class="sets-list">
      {#if user.length === 0}
        <p class="empty-message">
          {#if !setsStore.loaded}
            Loading sets…
          {:else if setsStore.unavailable && !setsStore.user.length}
            Your saved sets could not be loaded.
          {:else if q}
            No matching sets.
          {:else}
            No sets yet. Create your first set to get started!
          {/if}
        </p>
      {:else}
        {#each user as set (set.id)}
          <SetCard {set} />
        {/each}
      {/if}
    </div>
  </div>

  {#if setsStore.backups.length}
    <details class="backups">
      <summary>Previous versions and deleted sets ({setsStore.backups.length})</summary>
      {#each setsStore.backups as backup (backup.id)}
        <div>
          <span>{backup.name} · {backup.cards.length} cards</span>
          <button type="button" class="btn btn-secondary btn-small" onclick={async () => {
            if (await setsStore.save({ ...backup, name: backup.name + ' (restored)', id: uid('set') })) {
              ui.showToast('Restored a copy to Your Sets', 'success');
            }
          }}>Restore copy</button>
        </div>
      {/each}
    </details>
  {/if}
  <div class="version-info">{APP_VERSION}</div>
</div>

<style>
  .storage-notice {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    margin-bottom: 18px;
    padding: 16px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-left: 3px solid var(--color-warning);
    border-radius: var(--radius-sm);
  }
  .storage-notice p { flex: 1 1 24rem; margin: 0; line-height: 1.5; }
  .backups { margin-block: 2rem; color: var(--text-secondary); }
  .backups summary { cursor: pointer; }
  .backups div { display:flex; gap:1rem; align-items:center; margin-top:1rem; }
  a.btn.disabled {
    pointer-events: none;
    opacity: 0.5;
    cursor: not-allowed;
    box-shadow: none;
  }
</style>

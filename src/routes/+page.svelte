<script lang="ts">
  import CategorySelect from '$lib/components/CategorySelect.svelte';
  import SetCard from '$lib/components/SetCard.svelte';
  import ThemeSelect from '$lib/components/ThemeSelect.svelte';
  import { setsStore } from '$lib/state/sets.svelte';
  import { ui } from '$lib/state/ui.svelte';
  import { APP_VERSION, SET_CATEGORY_LABELS } from '$lib/types';

  let query = $state('');
  let importInput: HTMLInputElement | undefined = $state();
  let logoFailed = $state(false);

  const q = $derived(query.trim().toLowerCase());
  const inCategory = $derived(setsStore.forCategory(ui.category));
  const matchesQuery = (name: string, subject: string | null | undefined) =>
    !q || name.toLowerCase().includes(q) || (subject ?? '').toLowerCase().includes(q);
  const bundled = $derived(inCategory.filter((s) => s.bundled && matchesQuery(s.name, s.subject)));
  const user = $derived(inCategory.filter((s) => !s.bundled && matchesQuery(s.name, s.subject)));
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
      <a href="/study" id="studyBtn" class="btn btn-primary" class:disabled={inCategory.length === 0} aria-disabled={inCategory.length === 0}>Study</a>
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

  <div class="library-toolbar">
    <div class="category-select-row">
      <label for="categorySelectMain">Category</label>
      <CategorySelect
        id="categorySelectMain"
        bind:value={ui.category}
        onchange={() => ui.setCategory(ui.category)}
      />
    </div>
    {#if inCategory.length > 4}
      <div class="search-row">
        <input type="search" placeholder="Search sets…" bind:value={query} aria-label="Search sets" />
      </div>
    {/if}
  </div>

  <div class="sets-container">
    {#if bundled.length}
      <div id="bundledSetsContainer">
        <h2>Bundled Sets <span class="count">{bundled.length}</span></h2>
        <div id="bundledSetsList" class="sets-list">
          {#each bundled as set (set.id)}
            <SetCard {set} />
          {/each}
        </div>
      </div>
    {/if}
    <h2>Your Sets {#if user.length}<span class="count">{user.length}</span>{/if}</h2>
    <div id="setsList" class="sets-list">
      {#if user.length === 0}
        <p class="empty-message">
          {#if !setsStore.loaded}
            Loading sets…
          {:else if q}
            No matching sets.
          {:else}
            No {SET_CATEGORY_LABELS[ui.category]} sets yet. Create your first set to get started!
          {/if}
        </p>
      {:else}
        {#each user as set (set.id)}
          <SetCard {set} />
        {/each}
      {/if}
    </div>
  </div>

  <div class="version-info">{APP_VERSION}</div>
</div>

<style>
  a.btn.disabled {
    pointer-events: none;
    opacity: 0.5;
    cursor: not-allowed;
    box-shadow: none;
  }
</style>

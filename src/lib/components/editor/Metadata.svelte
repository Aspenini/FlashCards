<script lang="ts">
  import CategorySelect from '../CategorySelect.svelte';
  import type { Draft } from './model';
  let { draft = $bindable() }: { draft: Draft } = $props();
</script>
<div class="form-group">
  <label for="setName">Set Name</label>
  <input type="text" id="setName" placeholder="Enter set name" maxlength="50" bind:value={draft.name} />
</div>
<div class="form-group">
  <label for="setCategory">Category</label>
  <CategorySelect id="setCategory" class="select-input category-select" bind:value={draft.category} />
</div>
{#if draft.category === 'biology' || draft.category === 'social studies' || draft.grade}
  <div class="form-group">
    <label for="setGrade">Grade (optional)</label>
    <input type="text" id="setGrade" placeholder="e.g. 9th" maxlength="12" bind:value={draft.grade} />
  </div>
{/if}
<div class="form-group">
  <label for="setYear">Year (optional)</label>
  <input type="text" id="setYear" placeholder="e.g. 2024 or 2024-2025" maxlength="20" bind:value={draft.year} />
  <span class="hint">Single year or range like 2025-2026</span>
</div>
<div class="form-group">
  <label for="setCreator">Creator (optional)</label>
  <input type="text" id="setCreator" placeholder="e.g. Your name or organization" maxlength="80" bind:value={draft.creator} />
</div>
<div class="form-group">
  <label for="setSubject">Subject (optional)</label>
  <input type="text" id="setSubject" placeholder="e.g. Science, History" maxlength="50" bind:value={draft.subject} />
</div>
<div class="form-group">
  <label for="setColor">Color (optional)</label>
  <div class="color-input-row">
    <input
      type="color"
      id="setColor"
      title="Set card accent color"
      bind:value={draft.color}
      oninput={(e) => {
        draft.colorText = e.currentTarget.value;
      }}
    />
    <input
      type="text"
      id="setColorText"
      placeholder="#6b7280"
      maxlength="9"
      class="color-text-input"
      bind:value={draft.colorText}
      oninput={(e) => {
        if (/^#[0-9A-Fa-f]{6}$/.test(e.currentTarget.value.trim())) draft.color = e.currentTarget.value.trim();
      }}
    />
  </div>
  <span class="hint">Shown on the left edge of the set card on the homepage</span>
</div>

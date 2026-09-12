<script lang="ts">
  import {
    CATEGORY_FILTER_LABELS,
    CATEGORY_FILTERS,
    SET_CATEGORIES,
    type CategoryFilter,
  } from '$lib/types';

  interface Props {
    id: string;
    value: CategoryFilter;
    class?: string;
    allowAll?: boolean;
    onchange?: () => void;
  }
  let {
    id,
    value = $bindable(),
    class: className = 'theme-select category-select',
    allowAll = false,
    onchange,
  }: Props = $props();

  const options = $derived(allowAll ? CATEGORY_FILTERS : SET_CATEGORIES);
</script>

<select {id} class={className} title="Choose category" aria-label="Choose category" bind:value onchange={() => onchange?.()}>
  {#each options as cat}
    <option value={cat}>{CATEGORY_FILTER_LABELS[cat]}</option>
  {/each}
</select>


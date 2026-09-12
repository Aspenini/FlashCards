<script lang="ts">
  import { SET_CATEGORIES, SET_CATEGORY_LABELS, type SetCategory } from '$lib/types';

  interface Props {
    id: string;
    value: SetCategory;
    class?: string;
    onchange?: () => void;
  }
  let { id, value = $bindable(), class: className = 'theme-select category-select', onchange }: Props = $props();
</script>

<select {id} class={className} title="Choose category" aria-label="Choose category" bind:value onchange={() => onchange?.()}>
  {#each SET_CATEGORIES as cat}
    <option value={cat}>{SET_CATEGORY_LABELS[cat]}</option>
  {/each}
</select>


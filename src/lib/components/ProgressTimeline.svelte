<script lang="ts">
  import { study } from '$lib/state/study.svelte';

  const total = $derived(study.cards.length);
  const compact = $derived(total > 15);
  const ultra = $derived(total > 30);
</script>

<div
  class="progress-timeline"
  class:compact
  class:ultra-compact={ultra}
  role="progressbar"
  aria-valuemin={0}
  aria-valuemax={100}
  aria-valuenow={study.progress}
  aria-label="Study progress"
  id="progressTimeline"
>
  {#each study.cards as _, i}
    {@const result = study.results.cards[i]}
    {@const completed = !!result}
    {@const current = i === study.index && !completed}
    <div class="progress-dot-wrapper" class:completed class:current>
      <button
        type="button"
        class="progress-dot"
        class:current
        class:completed
        class:wrong={result?.result === 'wrong' || result?.result === 'unanswered'}
        class:skipped={result?.result === 'skipped'}
        data-index={i}
        aria-label="Card {i + 1}"
        disabled={!completed}
        onclick={() => completed && study.openReview(i)}
      ></button>
    </div>
  {/each}
</div>

<style>
/* Progress timeline */
.progress-timeline {
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
    max-width: min(1100px, 100%);
    margin-inline: auto;
}

.progress-dot-wrapper {
    position: relative;
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
}

.progress-dot-wrapper::before,
.progress-dot-wrapper::after {
    content: '';
    position: absolute;
    top: 50%;
    height: 2px;
    background: var(--border);
    transform: translateY(-50%);
    transition: background-color var(--dur) var(--ease);
}

.progress-dot-wrapper::before {
    right: 50%;
    left: 0;
}

.progress-dot-wrapper::after {
    left: 50%;
    right: 0;
}

.progress-dot-wrapper:first-child::before,
.progress-dot-wrapper:last-child::after {
    display: none;
}

.progress-dot-wrapper.completed::before,
.progress-dot-wrapper.completed::after,
.progress-dot-wrapper.current::before {
    background: var(--accent);
}

.progress-dot {
    position: relative;
    z-index: 1;
    width: 11px;
    height: 11px;
    padding: 0;
    border: 2px solid var(--border-strong);
    border-radius: 50%;
    background: var(--bg-page);
    cursor: default;
    transition:
        transform var(--dur) var(--ease),
        background-color var(--dur) var(--ease),
        border-color var(--dur) var(--ease),
        box-shadow var(--dur) var(--ease);
}

.progress-dot.current {
    width: 15px;
    height: 15px;
    background: var(--accent);
    border-color: var(--accent);
    box-shadow: 0 0 0 5px var(--accent-soft);
}

.progress-dot.completed {
    background: var(--accent);
    border-color: var(--accent);
    cursor: pointer;
}

.progress-dot.completed.wrong {
    background: var(--color-wrong);
    border-color: var(--color-wrong);
}

.progress-dot.completed:hover {
    transform: scale(1.45);
    box-shadow: 0 0 0 4px var(--accent-soft);
}

.progress-dot.completed.wrong:hover {
    box-shadow: 0 0 0 4px var(--color-wrong-soft);
}

.progress-timeline.compact .progress-dot {
    width: 9px;
    height: 9px;
}

.progress-timeline.compact .progress-dot.current {
    width: 13px;
    height: 13px;
}

.progress-timeline.ultra-compact .progress-dot {
    width: 7px;
    height: 7px;
    border-width: 1.5px;
}

.progress-timeline.ultra-compact .progress-dot.current {
    width: 11px;
    height: 11px;
}

.progress-dot.completed.skipped { background: var(--text-muted); border-color: var(--text-muted); }
</style>

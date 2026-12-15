<script lang="ts">
  import { uid } from '$lib/domain/utils';
  import { ui } from '$lib/state/ui.svelte';
  import type { EditorCard } from './model';
  let { card = $bindable() }: { card: EditorCard } = $props();
  let draggedId = $state<string | null>(null);
  let dragOverId = $state<string | null>(null);

  function addQuestion(card: EditorCard) {
    const next = card.questions.length + 1;
    card.questions = [...card.questions, { id: uid('q'), text: '', order: next }];
  }

  function removeQuestion(card: EditorCard, qid: string) {
    if (card.questions.length <= 1) {
      ui.showToast('Each card must have at least one question', 'warning');
      return;
    }
    card.questions = card.questions.filter((q) => q.id !== qid).map((q, i) => ({ ...q, order: i + 1 }));
  }

  function onQuestionKey(e: KeyboardEvent, card: EditorCard, qi: number) {
    if (e.key !== 'Enter' || e.shiftKey) return;
    e.preventDefault();
    if (qi < card.questions.length - 1) {
      const next = (e.currentTarget as HTMLTextAreaElement)
        .closest('.questions-list')
        ?.querySelectorAll<HTMLTextAreaElement>('.card-question')[qi + 1];
      next?.focus();
    } else {
      addQuestion(card);
      queueMicrotask(() => {
        const list = (e.target as HTMLElement).closest('.questions-list');
        const tas = list?.querySelectorAll<HTMLTextAreaElement>('.card-question');
        tas?.[tas.length - 1]?.focus();
      });
    }
  }

  function onDragStart(qid: string) {
    draggedId = qid;
  }

  function onDrop(card: EditorCard, targetId: string) {
    if (!draggedId || draggedId === targetId) {
      draggedId = null;
      dragOverId = null;
      return;
    }
    const from = card.questions.findIndex((q) => q.id === draggedId);
    const to = card.questions.findIndex((q) => q.id === targetId);
    if (from < 0 || to < 0) {
      draggedId = null;
      dragOverId = null;
      return;
    }
    const next = [...card.questions];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    card.questions = next.map((q, i) => ({ ...q, order: i + 1 }));
    draggedId = null;
    dragOverId = null;
  }


</script>
<div class="questions-section">
  <div class="questions-header">
    <span>Questions (randomly selected during study)</span>
    <button class="btn btn-secondary btn-tiny" type="button" onclick={() => addQuestion(card)}>+ Add Question</button>
  </div>
  <div class="questions-list" role="list">
    {#each card.questions as q, qi (q.id)}
      <div
        class="question-item"
        role="listitem"
        class:dragging={draggedId === q.id}
        class:question-placeholder={dragOverId === q.id && draggedId !== q.id}
        ondragover={(e) => {
          e.preventDefault();
          dragOverId = q.id;
        }}
        ondrop={(e) => {
          e.preventDefault();
          onDrop(card, q.id);
        }}
      >
        <div
          class="question-drag-handle"
          role="button"
          tabindex="0"
          aria-label="Drag to reorder"
          draggable="true"
          ondragstart={() => onDragStart(q.id)}
          ondragend={() => {
            draggedId = null;
            dragOverId = null;
          }}
        >
          ⋮⋮
        </div>
        <div class="question-input-wrapper">
          <textarea
            aria-label="Question {qi + 1}" placeholder="Question {qi + 1}"
            class="card-question"
            bind:value={q.text}
            onkeydown={(e) => onQuestionKey(e, card, qi)}
          ></textarea>
        </div>
        {#if qi > 0}
          <button class="btn btn-danger btn-tiny" type="button" onclick={() => removeQuestion(card, q.id)}>×</button>
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>

.questions-section {
    padding: 15px;
    background: var(--bg-inset);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
}

.questions-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
}

.questions-header > span {
    margin-bottom: 0;
}

.questions-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.question-item {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    border-radius: var(--radius-sm);
    transition: opacity var(--dur) var(--ease), box-shadow var(--dur) var(--ease);
}

.question-item.dragging {
    opacity: 0.4;
}

.question-item.question-placeholder {
    box-shadow: 0 -2px 0 var(--accent);
}

.question-drag-handle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    align-self: stretch;
    min-height: 40px;
    border-radius: var(--radius-xs);
    color: var(--text-dim);
    font-size: 0.95rem;
    letter-spacing: -1px;
    cursor: grab;
    user-select: none;
    transition: background-color var(--dur) var(--ease), color var(--dur) var(--ease);
}

.question-item:not(.dragging) .question-drag-handle:hover {
    background: var(--bg-surface-hover);
    color: var(--text-secondary);
}

.question-drag-handle:active {
    cursor: grabbing;
}

.question-input-wrapper {
    flex: 1;
}

.question-input-wrapper textarea {
    width: 100%;
    min-height: 44px;
    padding: 10px 13px;
    font-size: 0.92rem;
}

.question-item .btn-tiny {
    margin-top: 6px;
    background: transparent;
    border-color: var(--border);
    color: var(--text-dim);
}

.question-item .btn-tiny:hover {
    background: var(--color-wrong-soft);
    border-color: var(--color-wrong);
    color: var(--color-wrong);
}

</style>

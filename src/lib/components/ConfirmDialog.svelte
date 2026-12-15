<script lang="ts">
  import { ui } from '$lib/state/ui.svelte';

  function onKey(e: KeyboardEvent) {
    if (ui.confirmOpen && e.key === 'Escape') ui.resolveConfirm(false);
  }
</script>

<svelte:window onkeydown={onKey} />

{#if ui.confirmOpen}
  <div
    class="confirm-overlay confirm-visible"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) ui.resolveConfirm(false);
    }}
  >
    <div class="confirm-dialog" role="alertdialog" aria-modal="true" aria-label="Confirmation">
      <p class="confirm-message">{ui.confirmMessage}</p>
      <div class="confirm-actions">
        <button class="btn btn-secondary confirm-cancel" type="button" onclick={() => ui.resolveConfirm(false)}>
          Cancel
        </button>
        <button class="btn btn-danger confirm-ok" type="button" onclick={() => ui.resolveConfirm(true)}>
          Confirm
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
/* Confirm dialog */
.confirm-overlay {
    position: fixed;
    inset: 0;
    z-index: 1200;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: var(--scrim);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    animation: fadeIn 0.18s var(--ease) both;
}

.confirm-dialog {
    width: 100%;
    max-width: 380px;
    padding: 26px 24px 20px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    animation: popIn 0.22s var(--ease-out) both;
}

.confirm-message {
    margin-bottom: 22px;
    font-size: 0.98rem;
    line-height: 1.55;
    color: var(--text-primary);
    text-wrap: pretty;
}

.confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}

</style>

<script lang="ts">
  import { ui } from '$lib/state/ui.svelte';

  const icons: Record<string, string> = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ',
  };
</script>

<div id="toastContainer" aria-live="polite" role="status">
  {#each ui.toasts as toast (toast.id)}
    <button type="button" class="toast toast-visible toast-{toast.type}" onclick={() => ui.dismissToast(toast.id)}>
      <span class="toast-icon">{icons[toast.type]}</span>
      <span class="toast-message">{toast.message}</span>
    </button>
  {/each}
</div>

<style>
/* Toasts */
#toastContainer {
    position: fixed;
    left: 50%;
    bottom: max(24px, env(safe-area-inset-bottom));
    z-index: 1300;
    display: flex;
    flex-direction: column-reverse;
    align-items: center;
    gap: 10px;
    transform: translateX(-50%);
    pointer-events: none;
}

.toast {
    display: flex;
    align-items: center;
    gap: 10px;
    max-width: min(92vw, 420px);
    padding: 12px 18px;
    background: var(--bg-elevated);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-pill);
    box-shadow: var(--shadow-lg);
    color: var(--text-primary);
    font-family: inherit;
    font-size: 0.9rem;
    text-align: left;
    cursor: pointer;
    pointer-events: auto;
    opacity: 0;
    transform: translateY(12px);
    transition: opacity var(--dur) var(--ease), transform var(--dur) var(--ease);
}

.toast-visible {
    opacity: 1;
    transform: none;
    animation: toastIn 0.28s var(--ease-out) both;
}

@keyframes toastIn {
    from {
        opacity: 0;
        transform: translateY(14px) scale(0.96);
    }
    to {
        opacity: 1;
        transform: none;
    }
}



.toast-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    border-radius: 50%;
    font-size: 0.72rem;
    font-weight: 700;
}

:global(.toast-success) .toast-icon {
    background: var(--color-correct-soft);
    color: var(--color-correct);
}

:global(.toast-error) .toast-icon {
    background: var(--color-wrong-soft);
    color: var(--color-wrong);
}

:global(.toast-warning) .toast-icon {
    background: var(--color-warning-soft);
    color: var(--color-warning);
}

:global(.toast-info) .toast-icon {
    background: var(--accent-soft);
    color: var(--accent);
}

</style>

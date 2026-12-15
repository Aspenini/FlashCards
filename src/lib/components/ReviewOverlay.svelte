<script lang="ts">
  import { expandAnswerVariations } from '$lib/domain/answers';
  import { resultLabels } from '$lib/domain/competition';
  import { study } from '$lib/state/study.svelte';

  const review = $derived(study.reviewIndex !== null ? study.results.cards[study.reviewIndex] : null);
  const answer = $derived(review ? expandAnswerVariations(review.card.answer || '')[0] || review.card.answer : '');
</script>

{#if review && study.reviewIndex !== null}
  <div id="reviewOverlay" class="review-overlay" style="display:flex;" role="presentation" onclick={(e) => e.target === e.currentTarget && study.closeReview()}>
    <div class="review-card">
      <div class="review-header">
        <span id="reviewTitle" class="review-title">Card {study.reviewIndex + 1}</span>
        <button type="button" id="reviewClose" class="review-close" aria-label="Close review" onclick={() => study.closeReview()}>&times;</button>
      </div>
      <div class="review-body">
        <div class="review-section">
          <span class="review-label">Question</span>
          <span id="reviewQuestion" class="review-text">{review.question}</span>
        </div>
        <div class="review-section">
          <span class="review-label">Answer</span>
          <span id="reviewAnswer" class="review-text">{answer}</span>
        </div>
        <div id="reviewBadge" class="review-badge {review.result}">
          {resultLabels[review.result]} {review.recipient ?? ''}
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
/* Review overlay */
.review-overlay {
    position: fixed;
    inset: 0;
    z-index: 1100;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: var(--scrim);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    animation: fadeIn 0.2s var(--ease) both;
}

.review-card {
    width: 100%;
    max-width: 480px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    animation: popIn 0.24s var(--ease-out) both;
}

.review-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 20px;
    border-bottom: 1px solid var(--border);
}

.review-title {
    font-size: 0.72rem;
    font-weight: 650;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: var(--text-muted);
}

.review-body {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 22px;
}

.review-section {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.review-label {
    font-size: 0.7rem;
    font-weight: 620;
    text-transform: uppercase;
    letter-spacing: 0.11em;
    color: var(--text-muted);
}

.review-text {
    font-size: 0.98rem;
    line-height: 1.55;
    color: var(--text-primary);
}

.review-badge {
    align-self: flex-start;
    padding: 5px 12px;
    border-radius: var(--radius-pill);
    font-size: 0.78rem;
    font-weight: 620;
}

.review-badge.correct {
    background: var(--color-correct-soft);
    color: var(--color-correct);
}

.review-badge.wrong {
    background: var(--color-wrong-soft);
    color: var(--color-wrong);
}
</style>

<script lang="ts">
  import { expandAnswerVariations } from '$lib/domain/answers';
  import { resultLabels, summarize } from '$lib/domain/competition';
  import { study } from '$lib/state/study.svelte';

  const total = $derived(study.results.cards.length);
  const rounds = $derived(summarize(study.results.cards));
  const awarded = $derived(study.results.cards.filter((c) => c.result === 'awarded').length);
  const unanswered = $derived(study.results.cards.filter((c) => c.result === 'unanswered').length);
  const accuracy = $derived(total > 0 ? Math.round((study.results.correct / total) * 100) : 0);
  const ranked = $derived([...study.players].sort((a, b) => b.score - a.score));
  const topScore = $derived(ranked[0]?.score ?? 0);
</script>

<div id="resultsView" class="view active page-enter" role="region" aria-label="Results">
  <div class="results-header"><h2>Study Results</h2></div>
  <div class="results-content">
    <div class="stat-card">
      <div class="stat-value" id="totalCards">{total}</div>
      <div class="stat-label">Total Cards</div>
    </div>
    {#if study.moderator}
      <div class="stat-card"><div class="stat-value">{awarded}</div><div class="stat-label">Awarded</div></div>
      <div class="stat-card"><div class="stat-value">{unanswered}</div><div class="stat-label">Unanswered</div></div>
      <div class="stat-card"><div class="stat-value">{total - awarded - unanswered}</div><div class="stat-label">Skipped</div></div>
    {:else}
      <div class="stat-card">
      <div class="stat-value" id="correctCards">{study.results.correct}</div>
      <div class="stat-label">Correct</div>
      </div>
      <div class="stat-card">
      <div class="stat-value" id="wrongCards">{study.results.wrong}</div>
      <div class="stat-label">Wrong</div>
      </div>
      <div class="stat-card">
      <div class="stat-value" id="accuracyPercent">{accuracy}%</div>
      <div class="stat-label">Accuracy</div>
      </div>
    {/if}
  </div>

  {#if study.moderator && ranked.length}
    <div id="moderatorResultsSection" class="moderator-results-section">
      <h3>{study.rules.teams ? 'Team' : 'Player'} Scores</h3>
      <div id="moderatorFinalScores" class="moderator-final-scores">
        {#each ranked as p}
          {@const i = ranked.findIndex((other) => other.score === p.score)}
          {@const rank = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
          <div class="mod-final-card" class:winner={p.score === topScore && awarded > 0}>
            {#if awarded}<span class="mod-rank">{rank}</span>{/if}
            <span class="mod-final-name">{p.name}</span>
            <span class="mod-final-score">{p.score}</span>
            <span class="mod-final-label">points</span>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  {#if study.moderator}
    <section class="moderator-results-section">
      <h3>Round breakdown</h3>
      {#each rounds as round}
        <article>
          <strong>{round.name} · {round.count} cards</strong>
          <p>{round.awarded} awarded ({round.bonuses} bonuses) · {round.unanswered} unanswered · {round.skipped} skipped</p>
          <p>{round.scores.map((p) => p.name + ' ' + p.score).join(' · ')}</p>
        </article>
      {/each}
    </section>
  {/if}

  <div class="cards-results-container">
    <h3>Card Results</h3>
    <div id="cardsResultsList" class="cards-results-list">
      {#each study.results.cards as cr, i}
        {@const expanded = expandAnswerVariations(cr.card.answer || '')}
        {@const primary = expanded[0] || cr.card.answer || ''}
        <div class="card-result-item {cr.result}">
          <div class="card-result-header">
            <span class="card-result-number">Card {i + 1} {cr.kind ?? ''}</span>
            <span class="card-result-badge {cr.result}">
              {resultLabels[cr.result]} {cr.recipient ?? ''}
            </span>
          </div>
          <div class="card-result-content">
            {#each cr.scores ?? [] as event}
              <span>{event.name} · {event.reason} {event.points > 0 ? '+' : ''}{event.points}</span>
            {/each}
            <div class="card-result-question"><strong>Question:</strong> {cr.question}</div>
            <div class="card-result-answer"><strong>Answer:</strong> {primary}</div>
          </div>
        </div>
      {/each}
    </div>
  </div>
  <div class="results-actions">
    <a href="/study" id="studyAgainBtn" class="btn btn-primary">Study Again</a>
    <a href="/" id="backToMainFromResultsBtn" class="btn btn-secondary">Back to Main</a>
  </div>
</div>

<style>
/* ── 10. Results ──────────────────────────────────────────────────────────── */

.results-content {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 12px;
    margin-bottom: 40px;
}

.stat-card {
    padding: 22px 24px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-card);
}

.stat-value {
    font-size: 2.1rem;
    font-weight: 680;
    line-height: 1.1;
    letter-spacing: -0.035em;
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
}

.stat-label {
    margin-top: 6px;
    font-size: 0.73rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--text-muted);
}

.results-content .stat-card:nth-child(2) .stat-value {
    color: var(--color-correct);
}

.results-content .stat-card:nth-child(3) .stat-value {
    color: var(--color-wrong);
}

.results-content .stat-card:nth-child(4) .stat-value {
    color: var(--accent);
}

.cards-results-container {
    margin-bottom: 32px;
}

.cards-results-container h3 {
    margin-bottom: 14px;
    font-size: 0.78rem;
    font-weight: 620;
    text-transform: uppercase;
    letter-spacing: 0.11em;
    color: var(--text-muted);
}

.cards-results-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr));
    align-content: start;
    gap: 8px;
    max-height: min(60vh, 620px);
    overflow-y: auto;
    padding-right: 4px;
}

.card-result-item {
    padding: 16px 18px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-left: 3px solid var(--border-strong);
    border-radius: var(--radius-sm);
    transition: background-color var(--dur) var(--ease), border-color var(--dur) var(--ease);
}

.card-result-item:hover {
    background: var(--bg-surface-hover);
}

.card-result-item.awarded, .card-result-item.correct {
    border-left-color: var(--color-correct);
}

.card-result-item.wrong {
    border-left-color: var(--color-wrong);
}

.card-result-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
}

.card-result-number {
    font-size: 0.7rem;
    font-weight: 650;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--text-muted);
}

.card-result-badge {
    padding: 3px 10px;
    border-radius: var(--radius-pill);
    font-size: 0.73rem;
    font-weight: 620;
}

.card-result-badge.awarded, .card-result-badge.correct {
    background: var(--color-correct-soft);
    color: var(--color-correct);
}

.card-result-badge.wrong {
    background: var(--color-wrong-soft);
    color: var(--color-wrong);
}

.card-result-content {
    display: flex;
    flex-direction: column;
    gap: 5px;
    font-size: 0.9rem;
    line-height: 1.55;
    color: var(--text-secondary);
}

.card-result-content strong {
    font-weight: 600;
    color: var(--text-muted);
}

.card-result-answer {
    color: var(--text-primary);
}

.results-actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
}

.results-actions .btn {
    padding: 12px 24px;
}


.moderator-results-section {
    margin-bottom: 36px;
}

.moderator-results-section h3 {
    margin-bottom: 14px;
    font-size: 0.78rem;
    font-weight: 620;
    text-transform: uppercase;
    letter-spacing: 0.11em;
    color: var(--text-muted);
}

.moderator-final-scores {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
}

.mod-final-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 118px;
    padding: 16px 22px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-card);
    transition: border-color var(--dur) var(--ease);
}

.mod-final-card.winner {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px var(--accent-soft);
}

.mod-final-card .mod-rank {
    font-size: 1.25rem;
    line-height: 1.2;
}

.mod-final-card .mod-final-name {
    font-size: 0.92rem;
    font-weight: 620;
    color: var(--text-primary);
}

.mod-final-card .mod-final-score {
    font-size: 1.7rem;
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: -0.03em;
    color: var(--accent);
    font-variant-numeric: tabular-nums;
}

.mod-final-card .mod-final-label {
    font-size: 0.68rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--text-muted);
}


  article { background:var(--bg-surface); border-radius:var(--radius-md); padding:16px; margin-bottom:8px; }
  article p { color:var(--text-secondary); }
  article, .card-result-item, .mod-final-card { overflow-wrap:anywhere; min-width:0; }
  @media (max-width:768px) { .results-content { grid-template-columns:repeat(2,1fr); } }
  @media (max-width:600px) {
    .results-content { gap:10px; }
    .stat-card { padding:16px 12px; }
    .stat-value { font-size:1.7rem; }
    .results-actions .btn { flex:1; }
  }
</style>

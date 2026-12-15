<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { channelName } from '$lib/domain/competition';
  import { uid } from '$lib/domain/utils';
  import Scoreboard from './Scoreboard.svelte';
  import { sanitizeImageHtml } from '$lib/domain/sanitize';
  import { study } from '$lib/state/study.svelte';
  import { ui } from '$lib/state/ui.svelte';

  const card = $derived(study.current);
  const extras = $derived(study.expandedAnswers.slice(1));
  const imageHtml = $derived(card?.image?.trim() ? sanitizeImageHtml(card.image) : '');

  const screen = uid('screen');
  let channel = $state<BroadcastChannel>();
  let now = $state(Date.now());
  const seconds = $derived(study.rules.seconds ? Math.ceil(study.timeLeft(now) / 1000) : null);

  onMount(() => {
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel(channelName + screen);
      channel.onmessage = () => channel?.postMessage(study.audience(seconds));
    }
    return () => {
      study.pauseTimer();
      channel?.postMessage(study.done ? study.audience(null) : null);
      channel?.close();
    };
  });

  $effect(() => {
    if (!study.deadline) return;
    const interval = setInterval(() => {
      now = Date.now();
      if (!study.timeLeft(now)) study.pauseTimer();
    }, 150);
    return () => clearInterval(interval);
  });

  $effect(() => { channel?.postMessage(study.audience(seconds)); });
  $effect(() => {
    if (study.moderator) void study.checkpoint(study.done ? undefined : study.snapshot());
  });

  async function saveAndExit() {
    study.pauseTimer();
    if (await study.checkpoint(study.snapshot())) goto('/study');
    else ui.showToast(study.saveStatus, 'error');
  }

  function timer() {
    now = Date.now();
    if (study.deadline) study.pauseTimer();
    else study.deadline = now + study.remainingMs;
  }

  let startX = 0;
  let startY = 0;
  let tracking = false;
  let swipeOpacity = $state(1);
  let swipeX = $state(0);

  function onTouchStart(e: TouchEvent) {
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    tracking = true;
  }

  function onTouchMove(e: TouchEvent) {
    if (!tracking) return;
    const dx = e.touches[0].clientX - startX;
    const dy = e.touches[0].clientY - startY;
    if (Math.abs(dx) > Math.abs(dy) && dx < -10) {
      e.preventDefault();
      const clamped = Math.max(dx, -200);
      swipeX = clamped;
      swipeOpacity = Math.max(1 + clamped / 300, 0.3);
    }
  }

  function onTouchEnd(e: TouchEvent) {
    if (!tracking) return;
    tracking = false;
    const dx = e.changedTouches[0].clientX - startX;
    swipeX = 0;
    swipeOpacity = 1;
    if (dx < -80 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - startY) && study.recipient) study.moderatorNext();
  }
</script>

<div class="tools">
  <div>
    <strong>{study.setName}</strong>
    <p>{study.saveStatus}</p>
  </div>
  {#if channel}
    <a class="btn btn-secondary btn-small" target="_blank" rel="noopener" href={'/audience/#' + screen}>Audience display ↗</a>
  {/if}
  <button class="btn btn-secondary btn-small" id="saveMatchBtn" onclick={saveAndExit}>Save &amp; exit</button>
</div>
<div id="moderatorView" class="moderator-view">
  {#key study.index}
    <div class="mod-qa-section mod-slide-in" role="region" aria-label="Question and answer"
      style="transform: {swipeX ? `translateX(${swipeX}px)` : ''}; opacity: {swipeOpacity};"
      ontouchstart={onTouchStart}
      ontouchmove={onTouchMove}
      ontouchend={onTouchEnd}
    >

      <div class="toolbar">
        <strong>{Object.keys(study.rounds).length ? study.round + ' · ' : ''}{study.bonusFor ? 'Bonus for ' + study.bonusFor : 'Toss-up'}</strong>
        {#if seconds !== null}
          <span role="timer" class:expired={!seconds}>{seconds ? seconds + 's' : 'Time’s up'}</span>
          <button class="btn btn-small btn-secondary" disabled={!seconds || !!study.recipient} onclick={timer}>{study.deadline ? 'Pause' : 'Start timer'}</button>
          <button class="btn btn-small btn-secondary" onclick={() => study.resetTimer()}>Reset</button>
        {/if}
      </div>
      <div class="mod-qa-block">
        <div class="mod-qa-label">Question</div>
        <div class="mod-qa-text" id="modQuestionText">{study.questionText}</div>
        {#if card?.hints?.length}
          <div class="mod-qa-hints" id="modHints">Hints: {card.hints.join(' • ')}</div>
        {/if}
      </div>
      <div class="mod-qa-block mod-answer-block">
        <div class="mod-qa-label">Answer</div>
        <div class="mod-qa-text" id="modAnswerText">{study.primaryAnswer}</div>
        {#if card?.doNotAccept}
          <div class="mod-qa-dna" id="modDoNotAccept">DO NOT ACCEPT: {card.doNotAccept}</div>
        {/if}
        {#if extras.length}
          <div class="mod-qa-accepted" id="modAccepted">Also accepted: {extras.join(', ')}</div>
        {/if}
      </div>
      {#if imageHtml}
        <div class="mod-qa-image" id="modImage">{@html imageHtml}</div>
      {/if}
    </div>

  {/key}
  <div class="mod-nav-row">
    {#if study.canHint}
      <button type="button" class="btn btn-secondary" onclick={() => study.hint()}>Add Next Question</button>
    {/if}
    {#if study.canBonus}
      <button class="btn btn-secondary" onclick={() => study.moderatorNext(false, true)}>Next as bonus</button>
    {/if}
    {#if !study.scores.length}
      <button class="btn btn-secondary" onclick={() => study.moderatorNext(true)}>Skip</button>
    {/if}
    <button id="modNextBtn" class="btn btn-primary" onclick={() => study.moderatorNext()}>
      {study.recipient ? 'Next →' : 'Unanswered →'}
    </button>
  </div>
  <Scoreboard />
</div>

<style>
.moderator-view {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(300px, 1fr);
    grid-template-areas:
        'qa players'
        'nav players';
    align-items: start;
    gap: 18px clamp(18px, 2vw, 32px);
}

.mod-qa-section {
    grid-area: qa;
}

.mod-nav-row {
    grid-area: nav;
}

@media (max-width: 900px) {
    .moderator-view {
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas:
            'qa'
            'nav'
            'players';
    }
}

.mod-qa-section {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 26px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-card);
}

.mod-qa-block {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.mod-answer-block {
    padding-top: 14px;
    border-top: 1px solid var(--border);
}

.mod-qa-label {
    font-size: 0.7rem;
    font-weight: 650;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: var(--text-muted);
}

.mod-qa-text {
    font-size: 1.15rem;
    line-height: 1.5;
    color: var(--text-primary);
}

.mod-answer-block .mod-qa-text {
    font-weight: 620;
    color: var(--accent);
}

.mod-qa-hints {
    font-size: 0.85rem;
    color: var(--color-warning);
}

.mod-qa-dna {
    font-size: 0.85rem;
    font-weight: 550;
    color: var(--color-wrong);
}

.mod-qa-accepted {
    font-size: 0.85rem;
    color: var(--text-muted);
}

.mod-qa-image {
    display: flex;
    justify-content: center;
    margin-top: 6px;
}

.mod-qa-image :global(img),
.mod-qa-image :global(svg) {
    max-width: 100%;
    max-height: 220px;
    border-radius: var(--radius-sm);
}

.mod-qa-section.mod-slide-in {
    animation: modSlideIn 260ms var(--ease-spring) backwards;
    will-change: transform, opacity;
}

@keyframes modSlideIn {
    from {
        opacity: 0;
        transform: translate3d(26px, 0, 0) scale(0.985);
    }
}

.mod-nav-row {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}

  .tools, .toolbar, .mod-nav-row { display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
  .tools { margin-block: 0 20px; }
  .tools div, .toolbar strong { margin-right:auto; overflow-wrap:anywhere; }
  .tools p { color:var(--text-muted); font-size:.8rem; }
  .toolbar { border-bottom:1px solid var(--border); padding-bottom:14px; color:var(--text-secondary); }
  [role="timer"] { font-size:1.35rem; font-variant-numeric:tabular-nums; font-weight:700; }
  .expired { color:var(--color-wrong); }
  .mod-qa-text { overflow-wrap:anywhere; }
  @media (min-width:901px) { .moderator-view { grid-template-rows:auto 1fr; } }
</style>

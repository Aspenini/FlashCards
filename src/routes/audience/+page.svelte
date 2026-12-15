<script lang="ts">
  import { onMount } from 'svelte';
  import { channelName, type AudienceView } from '$lib/domain/competition';
  import { sanitizeImageHtml } from '$lib/domain/sanitize';

  let view = $state<AudienceView | null>(null);
  onMount(() => {
    const channel = new BroadcastChannel(channelName + location.hash.slice(1));
    channel.onmessage = (e) => { view = e.data; };
    channel.postMessage('ready');
    return () => channel.close();
  });
</script>

<svelte:head><title>Audience display · FlashCards</title></svelte:head>
<main>
  {#if view}
    <header>
      <h1>{view.heading}</h1>
      {#if view.seconds !== null}
        <strong role="timer">{view.seconds ? view.seconds + 's' : 'Time’s up'}</strong>
      {/if}
    </header>
    <section aria-live="polite">
      {view.question}
      {#if view.image}<div>{@html sanitizeImageHtml(view.image)}</div>{/if}
    </section>
    <footer aria-label={view.teams ? 'Team standings' : 'Player standings'}>
      {#each [...view.players].sort((a,b) => b.score - a.score) as p}
        <div>{p.name} <strong>{p.score}</strong></div>
      {/each}
    </footer>
  {:else}
    <section>Waiting for the moderator…</section>
  {/if}
</main>

<style>
  main { padding:5vmin; min-height:100dvh; display:flex; flex-direction:column; gap:4vmin; overflow-wrap:anywhere; }
  header, footer { display:flex; flex-wrap:wrap; gap:2vmin; align-items:center; }
  header { justify-content:space-between; }
  h1, footer { font-size:clamp(1.3rem,3vw,3rem); margin:0; }
  section { margin:auto; font-size:clamp(1.6rem,4vw,5rem); text-align:center; line-height:1.35; }
  section :global(img), section :global(svg) { max-width:100%; max-height:38vh; }
  footer { justify-content:center; }
  footer div { padding:2vmin 3vmin; border-radius:var(--radius-lg); background:var(--bg-surface); }
  strong { font-size:1.3em; color:var(--accent); }
  [role=timer] { font-size:clamp(2rem,5vw,6rem); }
</style>

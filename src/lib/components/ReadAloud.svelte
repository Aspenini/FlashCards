<script lang="ts">
  import { study } from '$lib/state/study.svelte';
  import { onMount } from 'svelte';

  let voices = $state<SpeechSynthesisVoice[]>([]);
  let selected = $state(0);

  function populate() {
    if (typeof speechSynthesis === 'undefined') return;
    voices = speechSynthesis.getVoices();
  }

  onMount(() => {
    populate();
    if (typeof speechSynthesis !== 'undefined') {
      speechSynthesis.onvoiceschanged = populate;
    }
    return () => {
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.onvoiceschanged = null;
    };
  });

  function read() {
    if (typeof speechSynthesis === 'undefined') return;
    const text = (study.flipped ? study.primaryAnswer : study.questionText).trim();
    if (!text) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voices[selected]) u.voice = voices[selected];
    else u.lang = 'en-US';
    speechSynthesis.speak(u);
  }
</script>

<div class="study-read-controls">
  <button type="button" id="readAloudBtn" class="btn-read-aloud" title="Read current side aloud" aria-label="Read current side aloud" onclick={read}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14" />
    </svg>
  </button>
  <label for="readVoiceSelect" class="sr-only">Voice</label>
  <select id="readVoiceSelect" class="read-voice-select" title="Choose voice" bind:value={selected}>
    {#each voices as voice, i}
      <option value={i}>{voice.name || voice.lang}</option>
    {/each}
  </select>
</div>

<style>
/* Read-aloud controls */
.study-read-controls {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin-top: 26px;
    opacity: 0.55;
    transition: opacity var(--dur) var(--ease);
}

.study-read-controls:hover,
.study-read-controls:focus-within {
    opacity: 1;
}

.btn-read-aloud {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    padding: 0;
    background: var(--btn-secondary-bg);
    border: 1px solid var(--btn-secondary-border);
    border-radius: var(--radius-sm);
    color: var(--text-secondary);
    cursor: pointer;
    transition: background-color var(--dur) var(--ease), color var(--dur) var(--ease), border-color var(--dur) var(--ease);
}

.btn-read-aloud:hover {
    background: var(--btn-secondary-hover);
    border-color: var(--border-strong);
    color: var(--text-primary);
}


.read-voice-select {
    width: auto;
    max-width: 170px;
    padding: 6px 30px 6px 10px;
    font-size: 0.76rem;
    background-color: var(--btn-secondary-bg);
    border-color: var(--btn-secondary-border);
    color: var(--text-muted);
}

</style>

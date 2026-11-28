<script lang="ts">
  import {
    faSun,
    faMoon,
    faPersonWalking,
    faCarSide,
    faRocket,
    faStar,
    faRepeat,
  } from '@fortawesome/free-solid-svg-icons'
  import {
    sourceId,
    lang,
    theme,
    spinSpeed,
    deckStats,
    specialsOn,
    avoidRepeats,
  } from '../lib/stores'
  import { SOURCES } from '../lib/sources'
  import { config, type SpinSpeed } from '../lib/config'
  import { langLabel } from '../lib/display'
  import { toggleTheme } from '../lib/theme'
  import Icon from './Icon.svelte'

  const languages = $derived($deckStats?.languages ?? [])

  const SPEED_ORDER: SpinSpeed[] = ['normal', 'fast', 'instant']
  const speedIcons = {
    normal: faPersonWalking,
    fast: faCarSide,
    instant: faRocket,
  }

  function cycleSpeed(): void {
    const i = SPEED_ORDER.indexOf($spinSpeed)
    $spinSpeed = SPEED_ORDER[(i + 1) % SPEED_ORDER.length]
  }
</script>

<header class="topbar">
  <div class="brand">
    <span class="logo cjk" lang="ja" aria-hidden="true">字</span>
    <h1>Random Kanji</h1>
  </div>

  <div class="controls">
    <label class="ctrl">
      <span class="ctrl-label">Deck</span>
      <select class="select" bind:value={$sourceId}>
        {#each SOURCES as src (src.id)}
          <option value={src.id}>{src.label}</option>
        {/each}
      </select>
    </label>

    <label class="ctrl">
      <span class="ctrl-label">Sprache</span>
      <select class="select" bind:value={$lang} disabled={languages.length <= 1}>
        {#each languages as code (code)}
          <option value={code}>{langLabel(code)}</option>
        {/each}
        {#if languages.length === 0}
          <option value={$lang}>{langLabel($lang)}</option>
        {/if}
      </select>
    </label>

    <div class="ctrl">
      <span class="ctrl-label">Tempo</span>
      <button
        class="btn icon-btn"
        onclick={cycleSpeed}
        title="Tempo: {$config.spinSpeeds[$spinSpeed].label}"
        aria-label="Tempo: {$config.spinSpeeds[$spinSpeed].label} (wechseln)"
      >
        <Icon icon={speedIcons[$spinSpeed]} />
      </button>
    </div>

    <div class="ctrl">
      <span class="ctrl-label">Specials</span>
      <button
        class="btn icon-btn"
        class:off={!$specialsOn}
        onclick={() => ($specialsOn = !$specialsOn)}
        title={$specialsOn ? 'Specials aktiv' : 'Specials deaktiviert'}
        aria-label="Specials"
        aria-pressed={$specialsOn}
      >
        <Icon icon={faStar} />
      </button>
    </div>

    <div class="ctrl">
      <span class="ctrl-label">Doppelte</span>
      <button
        class="btn icon-btn"
        class:off={$avoidRepeats}
        onclick={() => ($avoidRepeats = !$avoidRepeats)}
        title={$avoidRepeats
          ? 'Keine Doppelten – jedes Kanji höchstens 1× pro Sitzung'
          : 'Doppelte erlaubt – Kanji können erneut kommen'}
        aria-label="Doppelte Kanji erlauben"
        aria-pressed={!$avoidRepeats}
      >
        <Icon icon={faRepeat} />
      </button>
    </div>

    <div class="ctrl">
      <span class="ctrl-label">Theme</span>
      <button
        class="btn icon-btn"
        onclick={toggleTheme}
        title={$theme === 'dark' ? 'Dunkles Theme (zu hell wechseln)' : 'Helles Theme (zu dunkel wechseln)'}
        aria-label="Dunkles Theme"
        aria-pressed={$theme === 'dark'}
      >
        <Icon icon={$theme === 'dark' ? faMoon : faSun} />
      </button>
    </div>
  </div>
</header>

<style>
  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }
  /* Monogram: 字 ("character") on the accent, set in the CJK face the whole
     app already depends on — no emoji font needed. */
  .logo {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 0.6rem;
    background: var(--accent);
    color: var(--on-accent);
    font-size: 1.35rem;
    font-weight: 700;
    line-height: 1;
  }
  h1 {
    font-size: 1.35rem;
    font-weight: 700;
    margin: 0;
    letter-spacing: -0.01em;
  }
  .controls {
    display: flex;
    align-items: flex-end;
    gap: 0.75rem;
    flex-wrap: wrap;
  }
  .ctrl {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }
  .ctrl-label {
    font-size: 0.72rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
    padding-left: 0.15rem;
  }
  .icon-btn {
    height: 2.375rem; /* match the Deck/Sprache select height (38px) */
    padding: 0 0.8rem;
    font-size: 1.05rem;
    color: var(--accent);
  }
  .icon-btn.off {
    color: var(--muted);
  }

  /* Phones: settings change rarely, so they stay slim and out of the way of
     the mode toggle and reel. Two compact rows: brand + the four toggles,
     then Deck + Sprache. Visible labels are dropped (the selects show their
     value; the toggles keep their aria-labels). */
  @media (max-width: 560px) {
    .topbar {
      display: grid;
      grid-template-columns: minmax(0, 1fr) repeat(4, 2.5rem);
      align-items: center;
      gap: 0.5rem 0.375rem;
    }
    .brand {
      grid-row: 1;
      grid-column: 1;
      min-width: 0;
    }
    .logo {
      flex: none;
      width: 1.75rem;
      height: 1.75rem;
      font-size: 1rem;
      border-radius: 0.5rem;
    }
    h1 {
      font-size: 1.05rem;
      white-space: nowrap;
    }
    .controls {
      display: contents;
    }
    .ctrl:has(button) {
      grid-row: 1;
    }
    .ctrl:has(select) {
      grid-row: 2;
      grid-column: 1;
    }
    .ctrl:has(select) + .ctrl:has(select) {
      grid-column: 2 / -1;
    }
    .ctrl-label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
    }
    .select {
      width: 100%;
      min-height: 0;
      height: 2.25rem;
      padding: 0 1.8rem 0 0.7rem;
      font-size: 0.875rem;
    }
    .icon-btn {
      width: 100%;
      min-height: 0;
      height: 2.25rem;
      padding: 0;
      font-size: 0.95rem;
    }
  }
  /* Very narrow phones: the monogram alone carries the brand. */
  @media (max-width: 360px) {
    h1 {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
    }
  }
</style>

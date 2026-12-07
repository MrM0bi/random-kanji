<script lang="ts">
  import { untrack } from 'svelte'

  export interface Glyph {
    char: string
    hint?: string
    hintLang?: string
  }

  interface Props {
    min: number
    max: number
    from: number
    to: number
    step?: number
    label: string
    /**
     * Optional glyph shown beside a bound value (e.g. the kanji for a Heisig-ID),
     * with an optional hint revealed in a tooltip (e.g. its meaning).
     */
    glyph?: (value: number) => Glyph | undefined
    onchange: (from: number, to: number) => void
  }

  let { min, max, from, to, step = 1, label, glyph, onchange }: Props = $props()

  // Two independent thumb values that may cross each other. The emitted range is
  // always sorted, so the knobs can be dragged past one another freely. Seeded
  // from the initial props; kept in sync afterwards by the $effect below.
  let a = $state(untrack(() => from))
  let b = $state(untrack(() => to))
  let dragging = $state(false)
  let trackEl: HTMLDivElement
  let thumbEls: HTMLButtonElement[] = []

  const span = $derived(Math.max(1, max - min))
  const lo = $derived(Math.min(a, b))
  const hi = $derived(Math.max(a, b))
  const glyphLo = $derived(glyph?.(lo))
  const glyphHi = $derived(glyph?.(hi))

  // Tooltip pinned open by tap/click (touch has no hover). Hover and keyboard
  // focus reveal it via CSS; this only covers the explicit toggle.
  let pinnedTip = $state<'lo' | 'hi' | null>(null)
  const tipId = `tip-${Math.random().toString(36).slice(2, 8)}`

  function toggleTip(which: 'lo' | 'hi'): void {
    pinnedTip = pinnedTip === which ? null : which
  }

  function onWindowPointerDown(e: PointerEvent): void {
    if (pinnedTip && !(e.target as Element)?.closest?.('.glyph-wrap')) pinnedTip = null
  }

  function glyphText(v: number): string {
    const g = glyph?.(v)
    if (!g) return ''
    return ` ${g.char}${g.hint ? ` „${g.hint}“` : ''}`
  }
  const pctA = $derived(((a - min) / span) * 100)
  const pctB = $derived(((b - min) / span) * 100)
  const pctLo = $derived(Math.min(pctA, pctB))
  const pctHi = $derived(Math.max(pctA, pctB))

  // Sync from props on external changes (e.g. Reset), but skip our own emits and
  // anything mid-drag so the active thumb is never yanked.
  $effect(() => {
    const f = from
    const t = to
    untrack(() => {
      if (dragging) return
      if (Math.min(a, b) === f && Math.max(a, b) === t) return
      a = f
      b = t
    })
  })

  function clamp(v: number, low = min, high = max): number {
    if (Number.isNaN(v)) return low
    return Math.min(high, Math.max(low, Math.round(v)))
  }

  function emit(): void {
    onchange(Math.min(a, b), Math.max(a, b))
  }

  function setThumb(i: 0 | 1, v: number): void {
    const clamped = clamp(v)
    if (i === 0) a = clamped
    else b = clamped
    emit()
  }

  function valueFromClientX(clientX: number): number {
    const rect = trackEl.getBoundingClientRect()
    const ratio = (clientX - rect.left) / rect.width
    return clamp(min + ratio * (max - min))
  }

  function nearestThumb(v: number): 0 | 1 {
    return Math.abs(v - a) <= Math.abs(v - b) ? 0 : 1
  }

  let activeThumb: 0 | 1 | null = null

  function onPointerDown(e: PointerEvent): void {
    e.preventDefault()
    const v = valueFromClientX(e.clientX)
    activeThumb = nearestThumb(v)
    dragging = true
    trackEl.setPointerCapture(e.pointerId)
    thumbEls[activeThumb]?.focus()
    setThumb(activeThumb, v)
  }

  function onPointerMove(e: PointerEvent): void {
    if (!dragging || activeThumb === null) return
    setThumb(activeThumb, valueFromClientX(e.clientX))
  }

  function onPointerUp(e: PointerEvent): void {
    dragging = false
    activeThumb = null
    try {
      trackEl.releasePointerCapture(e.pointerId)
    } catch {
      /* capture may already be released */
    }
  }

  function onThumbKey(i: 0 | 1, e: KeyboardEvent): void {
    const cur = i === 0 ? a : b
    let next = cur
    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        next = cur - step
        break
      case 'ArrowRight':
      case 'ArrowUp':
        next = cur + step
        break
      case 'PageDown':
        next = cur - step * 10
        break
      case 'PageUp':
        next = cur + step * 10
        break
      case 'Home':
        next = min
        break
      case 'End':
        next = max
        break
      default:
        return
    }
    e.preventDefault()
    setThumb(i, next)
  }
</script>

<svelte:window
  onpointerdown={onWindowPointerDown}
  onkeydown={(e) => e.key === 'Escape' && (pinnedTip = null)}
/>

{#snippet glyphTile(which: 'lo' | 'hi', g: Glyph)}
  <span class="glyph-wrap" class:open={pinnedTip === which}>
    {#if g.hint}
      <button
        type="button"
        class="glyph cjk"
        lang="ja"
        aria-describedby="{tipId}-{which}"
        onclick={() => toggleTip(which)}
        onblur={() => pinnedTip === which && (pinnedTip = null)}>{g.char}</button
      >
      <span class="tip" role="tooltip" id="{tipId}-{which}" lang={g.hintLang}>{g.hint}</span>
    {:else}
      <span class="glyph cjk" lang="ja">{g.char}</span>
    {/if}
  </span>
{/snippet}

<div class="slider">
  <div class="head">
    <span class="label">{label}</span>
    <span class="range-readout">
      {#if glyphLo}{@render glyphTile('lo', glyphLo)}{/if}
      <span>{lo} – {hi}</span>
      {#if glyphHi}{@render glyphTile('hi', glyphHi)}{/if}
    </span>
  </div>

  <div class="row">
    <input
      class="num"
      type="number"
      {min}
      {max}
      value={lo}
      aria-label="{label} von"
      onchange={(e) => {
        const v = clamp(+e.currentTarget.value, min, hi)
        e.currentTarget.value = String(v)
        a = v
        b = hi
        emit()
      }}
    />

    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="track-wrap"
      bind:this={trackEl}
      onpointerdown={onPointerDown}
      onpointermove={onPointerMove}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
    >
      <div class="track"></div>
      <div class="fill" style="left: {pctLo}%; right: {100 - pctHi}%"></div>

      <button
        class="thumb"
        type="button"
        style="left: {pctA}%"
        role="slider"
        tabindex="0"
        aria-label="{label}, Regler 1"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={a}
        aria-valuetext="{a}{glyphText(a)} (Bereich {lo} bis {hi})"
        bind:this={thumbEls[0]}
        onkeydown={(e) => onThumbKey(0, e)}
      ></button>
      <button
        class="thumb"
        type="button"
        style="left: {pctB}%"
        role="slider"
        tabindex="0"
        aria-label="{label}, Regler 2"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={b}
        aria-valuetext="{b}{glyphText(b)} (Bereich {lo} bis {hi})"
        bind:this={thumbEls[1]}
        onkeydown={(e) => onThumbKey(1, e)}
      ></button>
    </div>

    <input
      class="num"
      type="number"
      {min}
      {max}
      value={hi}
      aria-label="{label} bis"
      onchange={(e) => {
        const v = clamp(+e.currentTarget.value, lo, max)
        e.currentTarget.value = String(v)
        a = lo
        b = v
        emit()
      }}
    />
  </div>
</div>

<style>
  .slider {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .range-readout {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    font-variant-numeric: tabular-nums;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--accent);
  }
  /* Small tile echoing the reel cards, so a glyph like 一 never reads as a dash */
  .glyph {
    display: inline-grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    font-size: 1.05rem;
    font-weight: 500;
    line-height: 1;
    color: var(--text);
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 0.4rem;
    /* Don't let the tile push the label row taller than its siblings */
    margin-block: -0.25rem;
    padding: 0;
    font-family: inherit;
  }
  button.glyph {
    cursor: help;
    transition: border-color 0.15s ease;
  }
  button.glyph:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  /* Meaning tooltip: sits above the tile, right-aligned so it never runs off
     the card's edge. Revealed by hover (real pointers only), keyboard focus,
     or a tap that pins it open. */
  .glyph-wrap {
    position: relative;
    display: inline-flex;
  }
  .tip {
    position: absolute;
    right: 0;
    bottom: calc(100% + 0.45rem);
    z-index: 5;
    width: max-content;
    max-width: 14rem;
    padding: 0.35rem 0.6rem;
    font-size: 0.8rem;
    font-weight: 500;
    line-height: 1.35;
    color: var(--text);
    text-align: left;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    box-shadow: var(--shadow);
    pointer-events: none;
    opacity: 0;
    transform: translateY(3px);
    transition:
      opacity 0.14s cubic-bezier(0.16, 1, 0.3, 1),
      transform 0.14s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .glyph-wrap.open .tip,
  .glyph-wrap:has(.glyph:focus-visible) .tip {
    opacity: 1;
    transform: none;
  }
  .glyph-wrap.open button.glyph {
    border-color: var(--accent);
  }
  @media (hover: hover) {
    .glyph-wrap:hover .tip {
      opacity: 1;
      transform: none;
      transition-delay: 0.12s;
    }
    .glyph-wrap:hover button.glyph {
      border-color: var(--muted);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tip {
      transition: none;
      transform: none;
    }
  }
  .row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .num {
    width: 4.5rem;
    flex: none;
    text-align: center;
    background: var(--surface);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 0.6rem;
    padding: 0.4rem 0.4rem;
    font-size: 0.9rem;
    font-variant-numeric: tabular-nums;
  }
  .num:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }

  .track-wrap {
    position: relative;
    flex: 1;
    height: 28px;
    display: flex;
    align-items: center;
    touch-action: none;
    cursor: pointer;
  }
  .track {
    position: absolute;
    left: 0;
    right: 0;
    height: 6px;
    border-radius: 999px;
    background: var(--surface-2);
    border: 1px solid var(--border);
  }
  .fill {
    position: absolute;
    height: 6px;
    border-radius: 999px;
    background: var(--accent);
  }

  .thumb {
    position: absolute;
    top: 50%;
    width: 20px;
    height: 20px;
    padding: 0;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: var(--surface);
    border: 2px solid var(--accent);
    box-shadow: var(--shadow);
    cursor: grab;
    touch-action: none;
    transition: transform 0.08s ease;
  }
  .thumb:active {
    cursor: grabbing;
    transform: translate(-50%, -50%) scale(1.12);
  }
  @media (pointer: coarse), (max-width: 560px) {
    .num {
      min-height: 2.75rem;
    }
    .track-wrap {
      height: 2.75rem;
    }
    .thumb {
      width: 24px;
      height: 24px;
    }
  }
  .thumb:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
</style>

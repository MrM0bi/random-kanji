<script lang="ts">
  import { faDice } from '@fortawesome/free-solid-svg-icons'
  import Icon from './Icon.svelte'

  interface Props {
    disabled?: boolean
    spinning?: boolean
    empty?: boolean
    emptyText?: string
    onpick: () => void
  }

  let { disabled = false, spinning = false, empty = false, emptyText = '', onpick }: Props =
    $props()
</script>

<div class="pick-wrap">
  <button
    class="btn btn-accent pick"
    data-hotkeys
    {disabled}
    title={empty ? 'Pool leer' : 'Spin (Leertaste oder S)'}
    onclick={onpick}
  >
    {#if empty}
      {emptyText}
    {:else if spinning}
      Dreht …
    {:else}
      <Icon icon={faDice} /> Spin
    {/if}
  </button>
</div>

<style>
  .pick-wrap {
    display: flex;
    justify-content: center;
  }
  .pick {
    font-size: 1.15rem;
    font-weight: 700;
    padding: 0.9rem 2.4rem;
    border-radius: 1rem;
    box-shadow: 0 10px 24px -10px var(--accent);
  }
  .pick:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    box-shadow: none;
  }
</style>

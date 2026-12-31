<script lang="ts">
  // Temporary: full-width photo with the title in the sky; pick photo 1 or 2 from an invisible button in the top right.
  // To remove: delete this folder, put the chosen photo on the landing page, and render the title and intro directly in routes/+page.svelte.
  import { afterNavigate, goto } from '$app/navigation';
  import type { Snippet } from 'svelte';
  import photo1 from './photo-1.jpg';
  import photo2 from './photo-2.jpg';

  interface Props {
    title: Snippet;
    intro: Snippet;
  }

  let { title, intro }: Props = $props();

  const PHOTOS = [
    { id: '1', label: 'Photo 1', src: photo1 },
    { id: '2', label: 'Photo 2', src: photo2 }
  ];

  let photo = $state('2');
  let open = $state(false);
  const src = $derived(photo === '1' ? photo1 : photo2);

  afterNavigate(() => {
    const query = new URLSearchParams(location.search);
    photo = PHOTOS.find((p) => p.id === query.get('photo'))?.id ?? photo;
  });

  function choose(next: string) {
    photo = next;
    void goto(`${location.pathname}?photo=${photo}`, { shallow: true, replace: true });
  }
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && (open = false)} />

<section class={['hero', `photo-${photo}`]}>
  <img {src} alt="" />
  {@render title()}
</section>
{@render intro()}

<button
  class="corner"
  type="button"
  tabindex="-1"
  aria-label="Choose photo"
  aria-expanded={open}
  onclick={() => (open = !open)}
></button>

{#if open}
  <div class="panel" role="group" aria-label="Choose photo">
    {#each PHOTOS as p (p.id)}
      <button type="button" aria-pressed={photo === p.id} onclick={() => choose(p.id)}>
        {p.label}
      </button>
    {/each}
  </div>
{/if}

<style>
  .hero img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  :global(.page-shell:has(.hero) .navbar) {
    position: absolute;
    left: 0;
    right: 0;
    background: transparent;
  }
  :global(.page-shell:has(.hero) .navbar a.nav-link) {
    color: rgba(255, 255, 255, 0.9);
  }
  .hero {
    position: relative;
    height: 88vh;
    min-height: 460px;
  }
  .hero::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(rgba(8, 28, 66, 0.6), rgba(8, 28, 66, 0.25) 35%, transparent 55%);
  }
  .photo-1 img {
    object-position: 45% 30%;
  }
  .photo-2 img {
    object-position: 35% 42%;
  }
  .hero :global(.title-band) {
    position: absolute;
    z-index: 1;
    top: 15%;
    left: 0;
    right: 0;
    margin: 0 20%;
  }
  .hero :global(h1) {
    color: #fff;
    font-size: clamp(2.6rem, 6vw, 5rem);
    margin: 0;
  }

  @media (max-width: 767px) {
    .hero {
      height: 72vh;
    }
    .hero :global(.title-band) {
      margin: 0 4%;
    }
  }

  /* Below the menu bar on small screens, where the Menu button fills the corner */
  .corner {
    position: fixed;
    z-index: 1010;
    top: 54px;
    right: 0;
    width: 56px;
    height: 54px;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  @media (min-width: 992px) {
    .corner {
      z-index: 1030;
      top: 0;
    }
  }

  .panel {
    position: fixed;
    z-index: 1030;
    top: 108px;
    right: 8px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px;
    border-radius: 8px;
    background: rgba(20, 20, 20, 0.88);
  }
  @media (min-width: 992px) {
    .panel {
      top: 58px;
    }
  }
  .panel button {
    padding: 6px 12px;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: #ddd;
    font: 14px system-ui, sans-serif;
    text-align: left;
    cursor: pointer;
  }
  .panel button[aria-pressed='true'] {
    background: #fff;
    color: #000;
  }
  .panel button:focus-visible {
    outline-color: #fff;
  }
</style>

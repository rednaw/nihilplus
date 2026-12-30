<script lang="ts">
  // Temporary: landing page designs to choose from, behind an invisible button in the top right corner.
  // To remove: delete this folder and render the title and intro directly in routes/+page.svelte.
  import { afterNavigate, goto } from '$app/navigation';
  import type { Snippet } from 'svelte';
  import photo1 from './photo-1.jpg';
  import photo2 from './photo-2.jpg';

  interface Props {
    title: Snippet;
    intro: Snippet;
  }

  let { title, intro }: Props = $props();

  const DESIGNS = [
    { id: 'now', label: 'Current' },
    { id: 'a', label: 'A Sky' },
    { id: 'b', label: 'B Side by side' },
    { id: 'c', label: 'C Horizon' },
    { id: 'd', label: 'D Empty set' }
  ];
  const PHOTOS = [
    { id: '1', label: 'Photo 1', src: photo1 },
    { id: '2', label: 'Photo 2', src: photo2 }
  ];

  let design = $state('now');
  let photo = $state('2');
  let open = $state(false);
  const src = $derived(photo === '1' ? photo1 : photo2);

  afterNavigate(() => {
    const query = new URLSearchParams(location.search);
    design = DESIGNS.find((d) => d.id === query.get('design'))?.id ?? 'now';
    photo = PHOTOS.find((p) => p.id === query.get('photo'))?.id ?? photo;
  });

  function choose(nextDesign: string, nextPhoto: string) {
    design = nextDesign;
    photo = nextPhoto;
    const query = design === 'now' ? '' : `?design=${design}&photo=${photo}`;
    void goto(`${location.pathname}${query}`, { shallow: true, replace: true });
  }
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && (open = false)} />

{#if design === 'a'}
  <section class={['hero', 'lab-a', `photo-${photo}`]}>
    <img {src} alt="" />
    {@render title()}
  </section>
  {@render intro()}
{:else if design === 'b'}
  <section class={['hero', 'lab-b', `photo-${photo}`]}>
    <div class="copy">{@render title()}{@render intro()}</div>
    <img {src} alt="" />
  </section>
{:else if design === 'c'}
  <div class={['hero', 'lab-c', `photo-${photo}`]}><img {src} alt="" /></div>
  {@render title()}
  {@render intro()}
{:else if design === 'd'}
  <section class="hero lab-d">
    <div class="copy">{@render title()}{@render intro()}</div>
    <svg viewBox="0 0 500 500" aria-hidden="true">
      <defs><clipPath id="lab-circle"><circle cx="250" cy="250" r="190" /></clipPath></defs>
      {#if photo === '1'}
        <image href={src} x="-45" y="-5" width="800" height="600" clip-path="url(#lab-circle)" />
      {:else}
        <image href={src} x="-24" y="-245" width="640" height="853" clip-path="url(#lab-circle)" />
      {/if}
      <circle cx="250" cy="250" r="190" fill="none" stroke="#000" stroke-width="6" />
      <line x1="62" y1="438" x2="438" y2="62" stroke="#000" stroke-width="6" />
    </svg>
  </section>
{:else}
  {@render title()}
  {@render intro()}
{/if}

<button
  class="corner"
  type="button"
  tabindex="-1"
  aria-label="Design options"
  aria-expanded={open}
  onclick={() => (open = !open)}
></button>

{#if open}
  <div class="panel" role="group" aria-label="Design options">
    {#each DESIGNS as d (d.id)}
      <button type="button" aria-pressed={design === d.id} onclick={() => choose(d.id, photo)}>
        {d.label}
      </button>
    {/each}
    <hr />
    {#each PHOTOS as p (p.id)}
      <button
        type="button"
        disabled={design === 'now'}
        aria-pressed={design !== 'now' && photo === p.id}
        onclick={() => choose(design, p.id)}
      >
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

  /* A: full-width photo, title in the sky, transparent menu */
  :global(.page-shell:has(.lab-a) .navbar) {
    position: absolute;
    left: 0;
    right: 0;
    background: transparent;
  }
  :global(.page-shell:has(.lab-a) .navbar a.nav-link) {
    color: rgba(255, 255, 255, 0.9);
  }
  .lab-a {
    position: relative;
    height: 88vh;
    min-height: 460px;
  }
  .lab-a::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(rgba(8, 28, 66, 0.6), rgba(8, 28, 66, 0.25) 35%, transparent 55%);
  }
  .lab-a.photo-1 img {
    object-position: 45% 30%;
  }
  .lab-a.photo-2 img {
    object-position: 35% 42%;
  }
  .lab-a :global(.title-band) {
    position: absolute;
    z-index: 1;
    top: 15%;
    left: 0;
    right: 0;
    margin: 0 20%;
  }
  .lab-a :global(h1) {
    color: #fff;
    font-size: clamp(2.6rem, 6vw, 5rem);
    margin: 0;
  }

  /* B: text left, tall photo right */
  .lab-b {
    position: relative;
    display: grid;
    grid-template-columns: 1.1fr 1fr;
    min-height: calc(100vh - 54px);
  }
  .lab-b .copy {
    padding: 0 9%;
    align-self: center;
  }
  .lab-b img {
    position: absolute;
    right: 0;
    width: 47.62%;
    height: 100%;
  }
  .lab-b.photo-1 img {
    object-position: 42% 50%;
  }
  .lab-b.photo-2 img {
    object-position: 30% 60%;
  }

  /* C: thin panorama under the menu */
  .lab-c {
    height: clamp(150px, 34vh, 340px);
  }
  .lab-c.photo-1 img {
    object-position: 50% 49%;
  }
  .lab-c.photo-2 img {
    object-position: 50% 52%;
  }
  .lab-c + :global(.title-band) {
    margin-top: 4%;
  }

  /* D: the photo seen through the empty-set sign */
  .lab-d {
    display: grid;
    grid-template-columns: 1.1fr 1fr;
    align-items: center;
    gap: 3%;
    margin: 3% 9% 0;
  }

  .copy :global(.band) {
    margin: 0;
  }
  .copy :global(h1) {
    font-size: clamp(2.4rem, 4.2vw, 3.6rem);
    margin-bottom: 1.5rem;
  }

  @media (max-width: 767px) {
    .lab-a {
      height: 72vh;
    }
    .lab-a :global(.title-band) {
      margin: 0 4%;
    }
    .lab-b,
    .lab-d {
      display: flex;
      flex-direction: column;
      min-height: 0;
      margin: 0;
    }
    .copy {
      padding: 6% 4% 0;
    }
    .lab-b .copy {
      padding: 6% 4% 0;
      align-self: auto;
    }
    .lab-b img {
      position: static;
      order: -1;
      width: 100%;
      height: 55vh;
    }
    .lab-d svg {
      order: -1;
      width: 78%;
      align-self: center;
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
  .panel button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .panel button:focus-visible {
    outline-color: #fff;
  }
  .panel hr {
    width: 100%;
    margin: 4px 0;
    border-top-color: rgba(255, 255, 255, 0.25);
  }
</style>

<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { assetPath } from '#lib/site-config.ts';

  interface Props {
    title: Snippet;
    intro: Snippet;
    after?: Snippet;
  }

  let { title, intro, after }: Props = $props();

  const GAP = 24;
  let scrolled = $state(false);
  let sheetEl: HTMLElement | undefined = $state();
  let coverEl: HTMLElement | undefined = $state();
  let headingEl: HTMLElement | undefined = $state();

  function sync() {
    if (!sheetEl || !coverEl || !headingEl) return;

    scrolled = window.scrollY > 24;

    const nav = document.querySelector('.navbar');
    const navH = nav?.getBoundingClientRect().height ?? 0;
    const sheetTop = sheetEl.getBoundingClientRect().top;
    const coverBottom = coverEl.getBoundingClientRect().bottom;
    const shell = document.querySelector<HTMLElement>('.page-shell');
    shell?.classList.toggle('hero-covered', sheetTop <= navH && coverBottom > navH);
    shell?.style.setProperty('--hero-nav-h', `${navH}px`);

    headingEl.style.transform = '';
    const shift = headingEl.getBoundingClientRect().bottom + GAP - sheetTop;
    headingEl.style.transform = shift > 0 ? `translateY(${-shift}px)` : '';
  }

  function scrollToSheet() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    sheetEl?.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  onMount(() => {
    const nav = document.querySelector('.navbar');
    const observer = new ResizeObserver(() => sync());
    if (nav) observer.observe(nav);
    if (coverEl) observer.observe(coverEl);
    sync();
    return () => {
      observer.disconnect();
      const shell = document.querySelector<HTMLElement>('.page-shell');
      shell?.classList.remove('hero-covered');
      shell?.style.removeProperty('--hero-nav-h');
      if (headingEl) headingEl.style.transform = '';
    };
  });
</script>

<svelte:window onscroll={sync} onresize={sync} />

<section class="hero">
  <img src={assetPath('assets/site/landing.jpg')} alt="" />
  <div class="hero-title-clip">
    <div class="hero-title" bind:this={headingEl}>
      {@render title()}
    </div>
  </div>
  <button
    class={['scroll-hint', { gone: scrolled }]}
    type="button"
    inert={scrolled}
    onclick={scrollToSheet}
  >
    Scroll
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path
        d="M3.5 5.5a.75.75 0 0 1 1.06 0L8 8.94l3.44-3.44a.75.75 0 1 1 1.06 1.06l-4 4a.75.75 0 0 1-1.06 0l-4-4a.75.75 0 0 1 0-1.06z"
      />
    </svg>
  </button>
</section>
<div class="landing-cover" bind:this={coverEl}>
  <div class="landing-sheet" bind:this={sheetEl}>
    {@render intro()}
  </div>
  {#if after}
    <div class="landing-sheet">
      {@render after()}
    </div>
  {/if}
</div>

<style>
  :global(.page-shell:has(.hero)) {
    --hero-nav-h: 3.5rem;
    --landing-gap: 2.5rem;
    --landing-sheet-width: 60%;
    overflow-x: clip;
  }
  :global(.page-shell:has(.hero) .navbar) {
    position: fixed;
    left: 0;
    right: 0;
  }
  :global(.page-shell:has(.hero):not(.hero-covered) .navbar:not(.menu-open)) {
    background: transparent;
  }

  .hero {
    position: relative;
    height: 100vh;
    height: 100dvh;
  }
  .hero img {
    position: fixed;
    inset: 0;
    z-index: 0;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 35% 42%;
  }
  .hero::after {
    content: '';
    position: fixed;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background: linear-gradient(rgba(8, 28, 66, 0.6), rgba(8, 28, 66, 0.25) 35%, transparent 55%);
  }

  .hero-title-clip {
    position: fixed;
    inset: 0;
    z-index: 2;
    clip-path: inset(var(--hero-nav-h, 3.5rem) 0 0 0);
    pointer-events: none;
  }
  .hero-title {
    position: absolute;
    top: max(15%, calc(var(--hero-nav-h, 3.5rem) + 0.75rem));
    left: 0;
    right: 0;
    margin: 0 20%;
    pointer-events: auto;
  }
  .hero-title :global(.title-band) {
    margin: 0;
  }
  .hero-title :global(h1) {
    color: #fff;
    font-size: clamp(2.4rem, 5.2vw, 4.25rem);
    margin: 0;
  }
  .hero-title :global(.hero-subtitle) {
    color: #fff;
    font-size: clamp(1.4rem, 2.6vw, 2rem);
    margin: 0.7rem 0 0;
  }

  .scroll-hint {
    position: fixed;
    left: 50%;
    bottom: 1.35rem;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.15rem;
    margin: 0;
    padding: 0.25rem 0.5rem;
    border: 0;
    background: none;
    color: #fff;
    font: inherit;
    font-size: 1.05rem;
    letter-spacing: 0.04em;
    text-shadow: 0 1px 10px rgba(8, 28, 66, 0.85);
    transform: translateX(-50%);
    cursor: pointer;
    transition: opacity 0.25s ease;
  }
  .scroll-hint svg {
    width: 1.35rem;
    height: 1.35rem;
    filter: drop-shadow(0 1px 6px rgba(8, 28, 66, 0.85));
  }
  .scroll-hint.gone {
    opacity: 0;
    pointer-events: none;
  }

  .landing-cover {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--landing-gap);
  }
  .landing-sheet {
    position: relative;
    z-index: 1;
    display: flow-root;
    width: var(--landing-sheet-width);
    background: #fff;
  }
  .landing-sheet :global(.band) {
    margin-left: 4%;
    margin-right: 4%;
  }
  :global(.page-shell:has(.hero) .site-footer) {
    position: relative;
    z-index: 1;
    margin-top: var(--landing-gap);
  }

  @media (max-width: 767px) {
    :global(.page-shell:has(.hero)) {
      --landing-sheet-width: 92%;
    }
    .hero-title {
      margin: 0 4%;
    }
  }

  @media (max-height: 800px) {
    .hero img {
      object-position: 35% 28%;
    }
    .hero-title {
      top: max(10%, calc(var(--hero-nav-h, 3.5rem) + 0.75rem));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .scroll-hint {
      transition: none;
    }
  }
</style>

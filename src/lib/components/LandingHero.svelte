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

  function sync() {
    const sheet = document.querySelector('.landing-sheet');
    const nav = document.querySelector('.navbar');
    const heading = document.querySelector<HTMLElement>('.hero-title');
    if (!sheet || !heading) return;

    const navH = nav?.getBoundingClientRect().height ?? 0;
    const sheetTop = sheet.getBoundingClientRect().top;
    const shell = document.querySelector<HTMLElement>('.page-shell');
    shell?.classList.toggle('hero-covered', sheetTop <= navH);
    shell?.classList.toggle('hero-gone', sheetTop <= 0);
    shell?.style.setProperty('--hero-nav-h', `${navH}px`);

    heading.style.transform = '';
    const shift = heading.getBoundingClientRect().bottom + GAP - sheetTop;
    heading.style.transform = shift > 0 ? `translateY(${-shift}px)` : '';
  }

  onMount(() => {
    const nav = document.querySelector('.navbar');
    const observer = new ResizeObserver(() => sync());
    if (nav) observer.observe(nav);
    sync();
    return () => {
      observer.disconnect();
      const shell = document.querySelector<HTMLElement>('.page-shell');
      shell?.classList.remove('hero-covered', 'hero-gone');
      shell?.style.removeProperty('--hero-nav-h');
      const heading = document.querySelector<HTMLElement>('.hero-title');
      if (heading) heading.style.transform = '';
    };
  });
</script>

<svelte:window onscroll={sync} onresize={sync} />

<section class="hero">
  <img src={assetPath('assets/images/landing.jpg')} alt="" />
  <div class="hero-title-clip">
    <div class="hero-title">
      {@render title()}
    </div>
  </div>
</section>
<div class="landing-cover">
  <div class="landing-sheet">
    {@render intro()}
  </div>
  {#if after}
    {@render after()}
  {/if}
</div>

<style>
  :global(.page-shell:has(.hero)) {
    --hero-nav-h: 3.5rem;
  }
  :global(.page-shell:has(.hero) .navbar) {
    position: fixed;
    left: 0;
    right: 0;
  }
  :global(.page-shell:has(.hero):not(.hero-covered) .navbar) {
    background: transparent;
  }
  :global(.page-shell:has(.hero):not(.hero-covered) .navbar a.nav-link) {
    color: rgba(255, 255, 255, 0.9);
  }
  :global(.page-shell:has(.hero)) {
    overflow-x: clip;
  }
  :global(.page-shell.hero-gone .hero img),
  :global(.page-shell.hero-gone .hero::after) {
    visibility: hidden;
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

  .landing-cover {
    position: relative;
    z-index: 1;
    background: #fff;
    min-height: 100vh;
    min-height: 100dvh;
  }
  :global(.landing-sheet) {
    position: relative;
    z-index: 1;
    display: flow-root;
    background: #fff;
  }

  @media (max-width: 767px) {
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
</style>

<script lang="ts">
  import Navbar from '#lib/components/Navbar.svelte';
  import { assetPath } from '#lib/site-config.ts';
  import 'computer-modern/cmu-serif.css';
  import 'katex/dist/katex.min.css';
  import '#lib/styles/global.css';
  import type { Snippet } from 'svelte';

  interface Props {
    children: Snippet;
  }

  let { children }: Props = $props();
</script>

<svelte:head>
  <link
    rel="icon"
    type="image/png"
    href={assetPath('assets/images/favicon.png')}
    media="(prefers-color-scheme: light)"
  />
  <link
    rel="icon"
    type="image/png"
    href={assetPath('assets/images/favicon-dark.png')}
    media="(prefers-color-scheme: dark)"
  />
  <link rel="icon" type="image/svg+xml" href={assetPath('assets/images/favicon.svg')} />
</svelte:head>

<div class="page-shell">
  <Navbar />
  <main>
    {@render children()}
  </main>
</div>

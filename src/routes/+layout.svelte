<script lang="ts">
  import Navbar from '#lib/components/Navbar.svelte';
  import { assetPath, SITE_TITLE } from '#lib/site-config.ts';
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
  <title>{SITE_TITLE}</title>
  <link rel="icon" type="image/jpeg" href={assetPath('assets/images/favicon.jpg')} />
</svelte:head>

<div class="page-shell">
  <Navbar />
  <main>
    {@render children()}
  </main>
</div>

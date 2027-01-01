<script lang="ts">
  import Footer from '#lib/components/Footer.svelte';
  import Navbar from '#lib/components/Navbar.svelte';
  import { assetPath } from '#lib/site-config.ts';
  import 'computer-modern/cmu-serif.css';
  import 'katex/dist/katex.min.css';
  import '#lib/styles/global.css';
  import type { LayoutData } from './$types';
  import type { Snippet } from 'svelte';

  interface Props {
    children: Snippet;
    data: LayoutData;
  }

  let { children, data }: Props = $props();
</script>

<svelte:head>
  <link rel="icon" type="image/png" sizes="192x192" href={assetPath('assets/site/favicon.png')} />
  <link rel="icon" type="image/svg+xml" sizes="any" href={assetPath('assets/site/favicon.svg')} />
</svelte:head>

<div class="page-shell">
  <Navbar />
  <main>
    {@render children()}
  </main>
  <Footer footer={data.footerPage} />
</div>

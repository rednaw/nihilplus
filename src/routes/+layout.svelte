<script lang="ts">
  import Navbar from '#lib/components/Navbar.svelte';
  import { assetPath } from '#lib/site-config.ts';
  import 'computer-modern/cmu-serif.css';
  import 'katex/dist/katex.min.css';
  import '#lib/styles/global.css';
  import type { Snippet } from 'svelte';
  import type { LayoutData } from './$types';

  interface Props {
    data: LayoutData;
    children: Snippet;
  }

  let { data, children }: Props = $props();
</script>

<svelte:head>
  <link rel="icon" type="image/jpeg" href={assetPath('assets/images/favicon.jpg')} />
</svelte:head>

<div class="page-shell">
  <Navbar workshops={data.workshops} />
  <main>
    {@render children()}
  </main>
</div>

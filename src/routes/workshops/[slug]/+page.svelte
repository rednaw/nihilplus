<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const workshop = $derived(data.workshop);
</script>

<SeoHead
  title={workshop.titleHtml}
  description={workshop.bodyHtml || workshop.titleHtml}
  path={`/workshops/${workshop.slug}/`}
/>

<section class="band title-band">
  <h1>{@html workshop.titleHtml}</h1>
</section>

<section class="band prose">
  <h2 class="section-heading">When &amp; Where</h2>
  <p><strong>{workshop.dateLabel}</strong></p>
  {#if workshop.locationHtml}
    <p>{@html workshop.locationHtml}</p>
  {/if}
</section>

{#if workshop.bodyHtml}
  <section class="band prose">
    {@html workshop.bodyHtml}
  </section>
{/if}

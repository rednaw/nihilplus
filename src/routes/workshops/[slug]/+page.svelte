<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
</script>

<SeoHead
  title={data.workshop.titleHtml}
  description={data.workshop.bodyHtml || data.workshop.titleHtml}
  path={`/workshops/${data.workshop.slug}/`}
/>

<section class="band title-band">
  <h1>{@html data.workshop.titleHtml}</h1>
</section>

<section class="band prose">
  <h2 class="section-heading">When &amp; Where</h2>
  <p><strong>{data.workshop.dateLabel}</strong></p>
  {#if data.workshop.locationHtml}
    <p>{@html data.workshop.locationHtml}</p>
  {/if}
</section>

{#if data.workshop.bodyHtml}
  <section class="band prose">
    {@html data.workshop.bodyHtml}
  </section>
{/if}

<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
</script>

<SeoHead
  title={data.event.titleHtml}
  description={data.event.bodyHtml || data.event.titleHtml}
  path={`/events/${data.event.slug}/`}
/>

<section class="band title-band">
  <h1>{@html data.event.titleHtml}</h1>
</section>

<section class="band prose">
  <h2 class="section-heading">When &amp; Where</h2>
  <p><strong>{data.event.dateLabel}</strong></p>
  {#if data.event.locationHtml}
    <p>{@html data.event.locationHtml}</p>
  {/if}
</section>

{#if data.event.bodyHtml}
  <section class="band prose">
    {@html data.event.bodyHtml}
  </section>
{/if}

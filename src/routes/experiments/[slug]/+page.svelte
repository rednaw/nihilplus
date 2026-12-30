<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const exp = $derived(data.experiment);
</script>

<SeoHead
  title={exp.nameHtml}
  description={exp.summaryHtml || exp.bodyHtml || exp.nameHtml}
  path={`/experiments/${exp.slug}/`}
/>

<section class="band title-band">
  <h1>{@html exp.nameHtml}</h1>
</section>

{#if exp.bodyHtml}
  <section class="band prose">
    {@html exp.bodyHtml}
  </section>
{/if}

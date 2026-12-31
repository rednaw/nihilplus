<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
</script>

<SeoHead
  title={data.experiment.nameHtml}
  description={data.experiment.summaryHtml || data.experiment.bodyHtml || data.experiment.nameHtml}
  path={`/experiments/${data.experiment.slug}/`}
/>

<section class="band title-band">
  <h1>{@html data.experiment.nameHtml}</h1>
</section>

<section class="band prose">
  <p><em>{data.experiment.authors}</em></p>
  <p>{data.experiment.formattedDate}</p>
  {#if data.experiment.summaryHtml}
    <div class="markdown-body">{@html data.experiment.summaryHtml}</div>
  {/if}
  {#if data.experiment.slides}
    <p>
      <a href={data.experiment.slides} target="_blank" rel="noopener noreferrer">Slides</a>
    </p>
  {/if}
  {#if data.experiment.paper}
    <p>
      <a href={data.experiment.paper} target="_blank" rel="noopener noreferrer">Paper</a>
    </p>
  {/if}
  {#if data.experiment.directory}
    <p>
      <a href={data.experiment.directory} target="_blank" rel="noopener noreferrer">Data</a>
    </p>
  {/if}
</section>

{#if data.experiment.bodyHtml}
  <section class="band prose">
    {@html data.experiment.bodyHtml}
  </section>
{/if}

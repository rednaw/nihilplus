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

<section class="band prose">
  <p><em>{exp.authors}</em></p>
  <p>{exp.formattedDate}</p>
  {#if exp.summaryHtml}
    <div class="markdown-body">{@html exp.summaryHtml}</div>
  {/if}
  {#if exp.slides}
    <p>
      <a href={exp.slides} target="_blank" rel="noopener noreferrer">Slides</a>
    </p>
  {/if}
  {#if exp.paper}
    <p>
      <a href={exp.paper} target="_blank" rel="noopener noreferrer">Paper</a>
    </p>
  {/if}
  {#if exp.directory}
    <p>
      <a href={exp.directory} target="_blank" rel="noopener noreferrer">Data</a>
    </p>
  {/if}
</section>

{#if exp.bodyHtml}
  <section class="band prose">
    {@html exp.bodyHtml}
  </section>
{/if}

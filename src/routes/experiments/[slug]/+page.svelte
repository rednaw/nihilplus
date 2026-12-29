<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import Sponsors from '#lib/components/Sponsors.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const exp = $derived(data.experiment);
</script>

<SeoHead
  title={exp.pageTitle}
  description={exp.summaryHtml || exp.bodyHtml || exp.pageTitle}
  path={`/experiments/${exp.slug}/`}
/>

<section class="band title-band">
  <h1>{exp.pageTitle}</h1>
</section>

{#if exp.bodyHtml}
  <section class="band prose">
    {@html exp.bodyHtml}
  </section>
{/if}

{#each exp.embeds as embed (embed.url)}
  <section class="band tight-top">
    <h2 class="section-heading">{embed.title}</h2>
    <iframe
      src={embed.url}
      title={embed.title}
      class="embed-frame"
      height={embed.height}
      loading="lazy"
      referrerpolicy="no-referrer-when-downgrade"
      allowfullscreen
    ></iframe>
  </section>
{/each}

{#if exp.contactEmail || exp.contactName || exp.sponsors !== 'none'}
  <section class="band">
    <hr class="thick-hr" />
    {#if exp.contactEmail || exp.contactName}
      <h2 class="section-heading">Contact</h2>
      <p class="description">
        {#if exp.contactName}{exp.contactName}: {/if}
        {#if exp.contactEmail}
          <a href={`mailto:${exp.contactEmail}`}>{exp.contactEmail}</a>
        {/if}
      </p>
      <hr class="thick-hr" />
    {/if}
    {#if exp.sponsors !== 'none'}
      <Sponsors variant={exp.sponsors} />
    {/if}
  </section>
{/if}

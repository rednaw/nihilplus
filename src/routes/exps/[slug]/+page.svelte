<script lang="ts">
  import Sponsors from '#lib/components/Sponsors.svelte';
  import { SITE_TITLE } from '#lib/site-config.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const exp = $derived(data.experiment);
</script>

<svelte:head>
  <title>{exp.pageTitle} — {SITE_TITLE}</title>
</svelte:head>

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
    <h3>{embed.title}</h3>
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
      <h3>Contact</h3>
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

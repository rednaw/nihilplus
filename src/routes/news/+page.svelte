<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { plainText } from '#lib/seo.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const allNews = $derived(data.allNews);
</script>

<SeoHead title="News" description="News from the NihilPlus project." path="/news/" />

<section class="band title-band">
  <h1>News</h1>
</section>

{#if allNews.length === 0}
  <section class="band">
    <p>No news yet.</p>
  </section>
{/if}

{#each allNews as item (item.slug)}
  <article class="band news-band">
    <h2>{@html item.titleHtml}</h2>
    <p class="latnews-date">{item.formattedDate}</p>
    {#if item.bodyHtml}
      <div class="markdown-body">{@html item.bodyHtml}</div>
    {/if}
    {#if item.url}
      <p>
        <a
          href={item.url}
          target={item.isExternal ? '_blank' : undefined}
          rel={item.isExternal ? 'noopener noreferrer' : undefined}
        >
          {plainText(item.titleHtml)}
        </a>
      </p>
    {/if}
    <hr />
  </article>
{/each}

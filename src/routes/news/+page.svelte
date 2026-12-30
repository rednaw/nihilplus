<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const newsPage = $derived(data.newsPage);
  const allNews = $derived(data.allNews);
</script>

<SeoHead title="News" description={newsPage.bodyHtml} path="/news/" />

<section class="band title-band">
  <h1>{@html newsPage.headingHtml}</h1>
</section>

{#if newsPage.bodyHtml}
  <section class="band prose">
    {@html newsPage.bodyHtml}
  </section>
{/if}

{#if allNews.length === 0}
  <section class="band">
    <p>No news yet.</p>
  </section>
{/if}

{#each allNews as item (item.slug)}
  <article class="band news-band" id={item.slug}>
    <h2>
      {#if item.url}
        <a
          href={item.url}
          target={item.isExternal ? '_blank' : undefined}
          rel={item.isExternal ? 'noopener noreferrer' : undefined}
        >
          {@html item.titleHtml}
        </a>
      {:else}
        {@html item.titleHtml}
      {/if}
    </h2>
    <p class="latnews-date">{item.formattedDate}</p>
    {#if item.bodyHtml}
      <div class="markdown-body">{@html item.bodyHtml}</div>
    {/if}
    <hr />
  </article>
{/each}

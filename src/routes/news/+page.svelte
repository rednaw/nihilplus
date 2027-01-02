<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
</script>

<SeoHead title="News" description={data.newsPage.bodyHtml} path="/news/" />

<section class="band title-band">
  <h1>{@html data.newsPage.headingHtml}</h1>
</section>

{#if data.newsPage.bodyHtml}
  <section class="band prose">
    {@html data.newsPage.bodyHtml}
  </section>
{/if}

{#if data.allNews.length === 0}
  <section class="band">
    <p>No news yet.</p>
  </section>
{/if}

{#each data.allNews as item (item.slug)}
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
    <p class="date latnews-date">{item.formattedDate}</p>
    {#if item.bodyHtml}
      <div class="markdown-body">{@html item.bodyHtml}</div>
    {/if}
    <hr />
  </article>
{/each}

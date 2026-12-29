<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { plainText } from '#lib/seo.ts';
  import { SITE_TITLE, sitePath } from '#lib/site-config.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const homePage = $derived(data.homePage);
  const latestNews = $derived(data.latestNews);
</script>

<SeoHead title={SITE_TITLE} description={homePage.bodyHtml} path="/" />

<section class="band title-band">
  <h1>{homePage.heading}</h1>
</section>

<section class="band prose">
  {@html homePage.bodyHtml}
</section>

<section class="band latest-band">
  <h2>Latest news</h2>
  <hr />
</section>

<section class="band news-band">
  {#if latestNews.length === 0}
    <p>No news yet.</p>
  {:else}
    <div class="grid-3">
      {#each latestNews as item (item.slug)}
        <article class="latnews">
          <h3>
            <a class="latnews-card-link" href={sitePath('/news/')}>{@html item.titleHtml}</a>
          </h3>
          <p class="latnews-date">{item.formattedDate}</p>
          <hr />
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
        </article>
      {/each}
    </div>
  {/if}
</section>

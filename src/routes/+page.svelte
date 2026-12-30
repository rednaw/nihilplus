<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import LandingLab from '#lib/landing-lab/LandingLab.svelte';
  import { SITE_TITLE } from '#lib/site-config.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const homePage = $derived(data.homePage);
  const latestNews = $derived(data.latestNews);
</script>

<SeoHead title={SITE_TITLE} description={homePage.bodyHtml} path="/" />

{#snippet title()}
  <section class="band title-band">
    <h1>{@html homePage.headingHtml}</h1>
  </section>
{/snippet}

{#snippet intro()}
  <section class="band prose">
    {@html homePage.bodyHtml}
  </section>
{/snippet}

<LandingLab {title} {intro} />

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
          </h3>
          <p class="latnews-date">{item.formattedDate}</p>
          <hr />
          {#if item.bodyHtml}
            <div class="markdown-body">{@html item.bodyHtml}</div>
          {/if}
        </article>
      {/each}
    </div>
  {/if}
</section>

<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import LandingHero from '#lib/components/LandingHero.svelte';
  import { SITE_TITLE, sitePath } from '#lib/site-config.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
</script>

<SeoHead title={SITE_TITLE} description={data.homePage.bodyHtml} path="/" />

{#snippet title()}
  <section class="band title-band">
    <h1>{@html data.homePage.headingHtml}</h1>
    {#if data.homePage.subtitle}
      <p class="hero-subtitle">{@html data.homePage.subtitleHtml}</p>
    {/if}
  </section>
{/snippet}

{#snippet intro()}
  <section class="band sheet-heading">
    <h2>{@html data.homePage.descriptionHeadingHtml}</h2>
    <hr />
  </section>
  <section class="band prose">
    {@html data.homePage.bodyHtml}
  </section>
{/snippet}

{#snippet after()}
  <section class="band sheet-heading">
    <h2>{@html data.homePage.newsHeadingHtml}</h2>
    <hr />
  </section>

  <section class="band news-band">
    {#if data.latestNews.length === 0}
      <p>No news yet.</p>
    {:else}
      <div class="grid-3">
        {#each data.latestNews as item (item.slug)}
          <article class="latnews">
            <p class="date latnews-date">{item.formattedDate}</p>
            <h3>
              <a href={sitePath(`/news/#${item.slug}`)}>{@html item.titleHtml}</a>
            </h3>
          </article>
        {/each}
      </div>
    {/if}
  </section>
{/snippet}

<LandingHero {title} {intro} {after} />

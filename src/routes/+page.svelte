<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import LandingHero from '#lib/components/LandingHero.svelte';
  import { SITE_TITLE } from '#lib/site-config.ts';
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
  <section class="band prose">
    {@html data.homePage.bodyHtml}
  </section>
{/snippet}

{#snippet after()}
  <div class="landing-sheet">
    <section class="band latest-band">
      <h2>Latest news</h2>
      <hr />
    </section>

    <section class="band news-band">
      {#if data.latestNews.length === 0}
        <p>No news yet.</p>
      {:else}
        <div class="grid-3">
          {#each data.latestNews as item (item.slug)}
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
  </div>
{/snippet}

<LandingHero {title} {intro} {after} />

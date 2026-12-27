<script lang="ts">
  import { allNews } from '#lib/content.ts';
  import { SITE_TITLE } from '#lib/site-config.ts';
</script>

<svelte:head>
  <title>News — {SITE_TITLE}</title>
</svelte:head>

<section class="band title-band">
  <h1>News</h1>
</section>

{#each allNews as item (item.slug)}
  <article class="band news-band">
    <h4>{item.formattedDate}</h4>
    <h3>{@html item.titleHtml}</h3>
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
          See more
        </a>
      </p>
    {/if}
    <hr />
  </article>
{/each}

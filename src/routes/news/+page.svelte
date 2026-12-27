<script lang="ts">
  import { allNews } from '#lib/content.ts';
</script>

<svelte:head>
  <title>News — Nihil</title>
</svelte:head>

<section class="band title-band">
  <h1>News</h1>
</section>

{#each allNews as item (item.date + item.html)}
  <article class="band news-band">
    <h4>{item.formattedDate}</h4>
    <div class="markdown-body">{@html item.html}</div>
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

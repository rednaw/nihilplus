<script lang="ts">
  import { homePage, latestNews } from '#lib/content.ts';
  import { sitePath } from '#lib/site-config.ts';
</script>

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
  <div class="grid-3">
    {#each latestNews as item (item.slug)}
      <article class="latnews">
        <a class="latnews-card-link" href={sitePath('/news/')}>
          <h4>{item.formattedDate}</h4>
          <hr />
          <h3>{@html item.titleHtml}</h3>
          {#if item.bodyHtml}
            <div class="markdown-body">{@html item.bodyHtml}</div>
          {/if}
        </a>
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
      </article>
    {/each}
  </div>
</section>

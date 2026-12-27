<script lang="ts">
  import { latestNews } from '#lib/content.ts';
  import { sitePath } from '#lib/site-config.ts';
</script>

<section class="band title-band">
  <h1>N∅thing is Logical</h1>
</section>

<section class="band">
  <p class="description">
    People often reason contrary to the prescriptions of classical logic. In this project we study
    cases of divergence between everyday and logical-mathematical reasoning and, challenging the
    canonical view, we hypothesise that they are a straightforward consequence of a tendency in
    human cognition to neglect empty representations (neglect-zero).
  </p>
  <p class="description">
    We develop logics which formally represent the neglect-zero tendency and rigorously study its
    impact on interpretation; explore possible conventionalizations of neglect-zero effects in
    specific linguistic domains; and experimentally investigate the impact of neglect-zero in
    ordinary reasoning and its conjectured suspension for example in the context of a mathematical
    proof.
  </p>
</section>

<section class="band latest-band">
  <h2>Latest news</h2>
  <hr />
</section>

<section class="band news-band">
  <div class="grid-3">
    {#each latestNews as item (item.date + item.html)}
      <article class="latnews">
        <a class="latnews-card-link" href={sitePath('/news/')}>
          <h4>{item.formattedDate}</h4>
          <hr />
          <div class="markdown-body">{@html item.html}</div>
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

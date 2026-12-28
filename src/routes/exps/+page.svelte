<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { allExperiments, experimentsPage } from '#lib/content.ts';
</script>

<SeoHead title="Experiments" description={experimentsPage.bodyHtml} path="/exps/" />

<section class="band title-band">
  <h1>{experimentsPage.heading}</h1>
</section>

{#if experimentsPage.bodyHtml}
  <section class="band prose">
    {@html experimentsPage.bodyHtml}
  </section>
{/if}

<section class="band">
  <ul class="exp-list">
    {#each allExperiments as exp (exp.slug)}
      <li>
        <p class="description">
          <strong>{exp.name}</strong> by <em>{exp.authors}</em>
        </p>

        {#if exp.slides || exp.paper || exp.directory}
          <p>
            {#if exp.slides}
              <a href={exp.slides} target="_blank" rel="noopener noreferrer">
                Slides: {exp.name}
              </a>
            {/if}
            {#if exp.paper}
              {#if exp.slides} | {/if}
              <a href={exp.paper} target="_blank" rel="noopener noreferrer">Paper: {exp.name}</a>
            {/if}
            {#if exp.directory}
              {#if exp.slides || exp.paper} | {/if}
              <a href={exp.directory} target="_blank" rel="noopener noreferrer">
                Data and analysis: {exp.name}
              </a>
            {/if}
          </p>
        {/if}

        {#if exp.summaryHtml}
          <div class="markdown-body">{@html exp.summaryHtml}</div>
        {/if}

        {#if exp.moreUrl}
          <p>
            <a
              href={exp.moreUrl}
              target={exp.moreIsExternal ? '_blank' : undefined}
              rel={exp.moreIsExternal ? 'noopener noreferrer' : undefined}
            >
              {exp.name}
            </a>
          </p>
        {/if}
      </li>
    {/each}
  </ul>
</section>

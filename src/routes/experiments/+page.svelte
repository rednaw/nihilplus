<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const experimentsPage = $derived(data.experimentsPage);
  const allExperiments = $derived(data.allExperiments);
</script>

<SeoHead title="Experiments" description={experimentsPage.bodyHtml} path="/experiments/" />

<section class="band title-band">
  <h1>{@html experimentsPage.headingHtml}</h1>
</section>

{#if experimentsPage.bodyHtml}
  <section class="band prose">
    {@html experimentsPage.bodyHtml}
  </section>
{/if}

<section class="band">
  {#if allExperiments.length === 0}
    <p>No experiments yet.</p>
  {:else}
    <ul class="exp-list">
      {#each allExperiments as exp (exp.slug)}
        <li>
          <p class="description">
            <strong>{@html exp.nameHtml}</strong> by <em>{exp.authors}</em>
          </p>

          {#if exp.slides || exp.paper || exp.directory}
            <p>
              {#if exp.slides}
                <a href={exp.slides} target="_blank" rel="noopener noreferrer">
                  Slides: {@html exp.nameHtml}
                </a>
              {/if}
              {#if exp.paper}
                {#if exp.slides} | {/if}
                <a href={exp.paper} target="_blank" rel="noopener noreferrer">Paper: {@html exp.nameHtml}</a>
              {/if}
              {#if exp.directory}
                {#if exp.slides || exp.paper} | {/if}
                <a href={exp.directory} target="_blank" rel="noopener noreferrer">
                  Data and analysis: {@html exp.nameHtml}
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
                {@html exp.nameHtml}
              </a>
            </p>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

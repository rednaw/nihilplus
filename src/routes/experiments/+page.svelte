<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { ExperimentItem } from '#lib/content.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const experimentsPage = $derived(data.experimentsPage);
  const allExperiments = $derived(data.allExperiments);

  function nameHref(exp: ExperimentItem): string {
    if (exp.moreUrl) return exp.moreUrl;
    return exp.paper;
  }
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
            {#if nameHref(exp)}
              <a
                href={nameHref(exp)}
                target={exp.moreUrl ? undefined : '_blank'}
                rel={exp.moreUrl ? undefined : 'noopener noreferrer'}
              >
                <strong>{@html exp.nameHtml}</strong>
              </a>
            {:else}
              <strong>{@html exp.nameHtml}</strong>
            {/if}
          </p>
          <p><em>{exp.authors}</em></p>

          {#if exp.summaryHtml}
            <div class="markdown-body">{@html exp.summaryHtml}</div>
          {/if}

          {#if exp.slides || (exp.paper && exp.moreUrl) || exp.directory}
            <p>
              {#if exp.slides}
                <a href={exp.slides} target="_blank" rel="noopener noreferrer">Slides</a>
              {/if}
              {#if exp.paper && exp.moreUrl}
                {#if exp.slides} | {/if}
                <a href={exp.paper} target="_blank" rel="noopener noreferrer">Paper</a>
              {/if}
              {#if exp.directory}
                {#if exp.slides || (exp.paper && exp.moreUrl)} | {/if}
                <a href={exp.directory} target="_blank" rel="noopener noreferrer">Data</a>
              {/if}
            </p>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

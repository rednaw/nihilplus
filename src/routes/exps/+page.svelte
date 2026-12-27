<script lang="ts">
  import { allExperiments } from '#lib/content.ts';
</script>

<svelte:head>
  <title>Experiments — Nihil</title>
</svelte:head>

<section class="band title-band">
  <h1>Experiments</h1>
</section>

<section class="band">
  <p class="description">
    Here you will find the empirical work performed within and around the Nihil project!
  </p>
</section>

<section class="band">
  <ul class="exp-list">
    {#each allExperiments as exp (exp.name + exp.date)}
      <li>
        <p class="description">
          <strong>{exp.name}</strong> by <em>{exp.authors}</em>
        </p>

        {#if exp.slides || exp.paper || exp.directory}
          <p>
            {#if exp.slides}
              <a href={exp.slides} target="_blank" rel="noopener noreferrer">Slides</a>
            {/if}
            {#if exp.paper}
              {#if exp.slides} | {/if}
              <a href={exp.paper} target="_blank" rel="noopener noreferrer">Paper</a>
            {/if}
            {#if exp.directory}
              {#if exp.slides || exp.paper} | {/if}
              <a href={exp.directory} target="_blank" rel="noopener noreferrer">
                Data and Analysis
              </a>
            {/if}
          </p>
        {/if}

        {#if exp.descriptionHtml}
          <div class="markdown-body">{@html exp.descriptionHtml}</div>
        {/if}

        {#if exp.moreUrl}
          <p>
            <a href={exp.moreUrl}>See more</a>
          </p>
        {/if}
      </li>
    {/each}
  </ul>
</section>

<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const workshopsPage = $derived(data.workshopsPage);
  const allWorkshops = $derived(data.allWorkshops);
</script>

<SeoHead title="Workshops" description={workshopsPage.bodyHtml} path="/workshops/" />

<section class="band title-band">
  <h1>{workshopsPage.heading}</h1>
</section>

{#if workshopsPage.bodyHtml}
  <section class="band prose">
    {@html workshopsPage.bodyHtml}
  </section>
{/if}

<section class="band">
  {#if allWorkshops.length === 0}
    <p>No workshops yet.</p>
  {:else}
    <ul class="workshop-list">
      {#each allWorkshops as workshop (workshop.slug)}
        <li>
          <p class="description">
            <strong>{workshop.title}</strong>
          </p>
          <p>{workshop.dateLabel}</p>
          {#if workshop.locationHtml}
            <p>{@html workshop.locationHtml}</p>
          {/if}
          {#if workshop.moreUrl}
            <p>
              <a href={workshop.moreUrl}>{workshop.title}</a>
            </p>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

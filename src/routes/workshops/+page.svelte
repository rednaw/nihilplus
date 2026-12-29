<script lang="ts">
  import { onMount } from 'svelte';
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { workshopIsPast } from '#lib/content.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const workshopsPage = $derived(data.workshopsPage);
  const allWorkshops = $derived(data.allWorkshops);

  let mountedNow = $state<number | undefined>(undefined);
  const now = $derived(mountedNow ?? data.builtAt);
  onMount(() => {
    mountedNow = Date.now();
  });

  const todayIso = $derived(new Date(now).toISOString().slice(0, 10));
  const upcomingWorkshops = $derived(
    allWorkshops.filter((workshop) => !workshopIsPast(workshop.date, todayIso)).reverse()
  );
  const pastWorkshops = $derived(
    allWorkshops.filter((workshop) => workshopIsPast(workshop.date, todayIso))
  );
</script>

<SeoHead title="Workshops" description={workshopsPage.bodyHtml} path="/workshops/" />

<section class="band title-band">
  <h1>{@html workshopsPage.headingHtml}</h1>
</section>

{#if workshopsPage.bodyHtml}
  <section class="band prose">
    {@html workshopsPage.bodyHtml}
  </section>
{/if}

<section class="band">
  <h2>Upcoming Workshops</h2>
  <hr />
</section>

{#if allWorkshops.length === 0}
  <section class="band">
    <p>No workshops yet.</p>
  </section>
{:else if upcomingWorkshops.length === 0}
  <section class="band">
    <p>Nothing scheduled.</p>
  </section>
{:else}
  <section class="band">
    <ul class="workshop-list">
      {#each upcomingWorkshops as workshop (workshop.slug)}
        <li>
          <p class="description">
            <strong>{@html workshop.titleHtml}</strong>
          </p>
          <p>{workshop.dateLabel}</p>
          {#if workshop.locationHtml}
            <p>{@html workshop.locationHtml}</p>
          {/if}
          {#if workshop.moreUrl}
            <p>
              <a href={workshop.moreUrl}>{@html workshop.titleHtml}</a>
            </p>
          {/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}

<section class="band past-band">
  <details class="past-meetings">
    <summary class="past-toggle">
      <h2>
        Past Workshops
        <svg class="chevron" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path
            d="M5.5 3.5a.75.75 0 0 1 1.28-.53l4.5 4.5a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 1 1-1.06-1.06L9.69 8 5.72 4.03A.75.75 0 0 1 5.5 3.5z"
          />
        </svg>
      </h2>
    </summary>
    {#if pastWorkshops.length > 0}
      <ul class="workshop-list">
        {#each pastWorkshops as workshop (workshop.slug)}
          <li>
            <p class="description">
              <strong>{@html workshop.titleHtml}</strong>
            </p>
            <p>{workshop.dateLabel}</p>
            {#if workshop.locationHtml}
              <p>{@html workshop.locationHtml}</p>
            {/if}
            {#if workshop.moreUrl}
              <p>
                <a href={workshop.moreUrl}>{@html workshop.titleHtml}</a>
              </p>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </details>
  <hr />
</section>

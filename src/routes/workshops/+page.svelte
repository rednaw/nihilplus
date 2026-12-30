<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import PastMeetings from '#lib/components/PastMeetings.svelte';
  import { createClientNow } from '#lib/client-now.svelte.ts';
  import { eventIsPast } from '#lib/dates.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const workshopsPage = $derived(data.workshopsPage);
  const allWorkshops = $derived(data.allWorkshops);
  const clock = createClientNow(() => data.builtAt);

  const upcomingWorkshops = $derived(
    allWorkshops.filter((workshop) => !eventIsPast(workshop.date, workshop.end, clock.now)).reverse()
  );
  const pastWorkshops = $derived(
    allWorkshops.filter((workshop) => eventIsPast(workshop.date, workshop.end, clock.now))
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

  {#if allWorkshops.length === 0}
    <p>No workshops yet.</p>
  {:else if upcomingWorkshops.length === 0}
    <p>Nothing scheduled.</p>
  {:else}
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
          {#if workshop.bodyHtml}
            <div class="prose">
              {@html workshop.bodyHtml}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section class="band">
  <PastMeetings title="Past Workshops">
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
  </PastMeetings>
  <hr />
</section>

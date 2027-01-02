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
  const clock = createClientNow(() => data.builtAt);

  const upcomingEvents = $derived(
    data.allEvents
      .filter((event) => !eventIsPast(event.date, event.end, clock.now))
      .reverse()
  );
  const pastEvents = $derived(
    data.allEvents.filter((event) => eventIsPast(event.date, event.end, clock.now))
  );
</script>

<SeoHead title="Events" description={data.eventsPage.bodyHtml} path="/events/" />

<section class="band title-band">
  <h1>{@html data.eventsPage.headingHtml}</h1>
</section>

{#if data.eventsPage.bodyHtml}
  <section class="band prose">
    {@html data.eventsPage.bodyHtml}
  </section>
{/if}

<section class="band">
  <h2>Upcoming Events</h2>
  <hr />

  {#if data.allEvents.length === 0}
    <p>No events yet.</p>
  {:else if upcomingEvents.length === 0}
    <p>Nothing scheduled.</p>
  {:else}
    <ul class="event-list">
      {#each upcomingEvents as event (event.slug)}
        <li>
          <p class="description">
            <strong>{@html event.titleHtml}</strong>
          </p>
          <p class="date">{event.dateLabel}</p>
          {#if event.locationHtml}
            <p>{@html event.locationHtml}</p>
          {/if}
          {#if event.bodyHtml}
            <div class="prose">
              {@html event.bodyHtml}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section class="band">
  <PastMeetings title="Past Events">
    {#if pastEvents.length > 0}
      <ul class="event-list">
        {#each pastEvents as event (event.slug)}
          <li>
            <p class="description">
              <strong>{@html event.titleHtml}</strong>
            </p>
            <p class="date">{event.dateLabel}</p>
            {#if event.locationHtml}
              <p>{@html event.locationHtml}</p>
            {/if}
            {#if event.moreUrl}
              <p>
                <a href={event.moreUrl}>{@html event.titleHtml}</a>
              </p>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </PastMeetings>
  <hr />
</section>

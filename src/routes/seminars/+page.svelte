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
  const seminarPage = $derived(data.seminarPage);
  const allSeminars = $derived(data.allSeminars);
  const clock = createClientNow(() => data.builtAt);

  const upcomingSeminars = $derived(
    allSeminars.filter((s) => !eventIsPast(s.date, '', clock.now)).reverse()
  );
  const pastSeminars = $derived(allSeminars.filter((s) => eventIsPast(s.date, '', clock.now)));
</script>

<SeoHead title="Seminars" description={seminarPage.bodyHtml} path="/seminars/" />

<section class="band title-band">
  <h1>{@html seminarPage.headingHtml}</h1>
</section>

{#if seminarPage.bodyHtml}
  <section class="band prose">
    {@html seminarPage.bodyHtml}
  </section>
{/if}

<section class="band">
  <h2>Upcoming Meetings</h2>
  <hr />

  {#if allSeminars.length === 0}
    <p>No seminars yet.</p>
  {:else if upcomingSeminars.length === 0}
    <p>Nothing scheduled.</p>
  {:else}
    <ul class="seminar-list">
      {#each upcomingSeminars as seminar (seminar.slug)}
        <li>
          <p class="description">
            <strong>{seminar.author}</strong>
          </p>
          <p>{@html seminar.titleHtml}</p>
          <p>{seminar.formattedDate}</p>
          {#if seminar.locationHtml}
            <p>{@html seminar.locationHtml}</p>
          {/if}
          {#if seminar.meetingUrl}
            <p>
              <a href={seminar.meetingUrl} target="_blank" rel="noopener noreferrer">Meeting link</a>
            </p>
          {/if}
          {#if seminar.slidesUrl}
            <p>
              <a href={seminar.slidesUrl} target="_blank" rel="noopener noreferrer">
                Slides: {@html seminar.titleHtml}
              </a>
            </p>
          {/if}
          {#if seminar.abstractHtml}
            <div class="prose">
              {@html seminar.abstractHtml}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section class="band">
  <PastMeetings title="Past Meetings">
    {#if pastSeminars.length > 0}
      <ul class="seminar-list">
        {#each pastSeminars as seminar (seminar.slug)}
          <li>
            <p class="description">
              <strong>{seminar.author}</strong>
            </p>
            <p>
              {#if seminar.moreUrl}
                <a href={seminar.moreUrl}>{@html seminar.titleHtml}</a>
              {:else}
                {@html seminar.titleHtml}
              {/if}
            </p>
            <p>{seminar.formattedDate}</p>
          </li>
        {/each}
      </ul>
    {/if}
  </PastMeetings>
  <hr />
</section>

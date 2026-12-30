<script lang="ts">
  import { onMount } from 'svelte';
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { eventIsPast } from '#lib/content.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const seminarPage = $derived(data.seminarPage);
  const allSeminars = $derived(data.allSeminars);

  let mountedNow = $state<number | undefined>(undefined);
  const now = $derived(mountedNow ?? data.builtAt);
  onMount(() => {
    mountedNow = Date.now();
  });

  const upcomingSeminars = $derived(allSeminars.filter((s) => !eventIsPast(s.date, '', now)));
  const pastSeminars = $derived(allSeminars.filter((s) => eventIsPast(s.date, '', now)).reverse());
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

<section class="band latest-band">
  <h2>Upcoming Meetings</h2>
  <hr />
</section>

{#if allSeminars.length === 0}
  <section class="band news-band">
    <p>No seminars yet.</p>
  </section>
{:else if upcomingSeminars.length === 0}
  <section class="band news-band">
    <p>Nothing scheduled.</p>
  </section>
{:else}
  <section class="band news-band">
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
  </section>
{/if}

<section class="band past-band">
  <details class="past-meetings">
    <summary class="past-toggle">
      <h2>
        Past Meetings
        <svg class="chevron" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path
            d="M5.5 3.5a.75.75 0 0 1 1.28-.53l4.5 4.5a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 1 1-1.06-1.06L9.69 8 5.72 4.03A.75.75 0 0 1 5.5 3.5z"
          />
        </svg>
      </h2>
    </summary>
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
  </details>
  <hr />
</section>

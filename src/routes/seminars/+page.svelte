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

  const upcomingSeminars = $derived(allSeminars.filter((s) => !eventIsPast(s.date, s.end, now)));
  const pastSeminars = $derived(allSeminars.filter((s) => eventIsPast(s.date, s.end, now)).reverse());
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
</section>

{#if allSeminars.length === 0}
  <section class="band">
    <p>No seminars yet.</p>
  </section>
{:else if upcomingSeminars.length === 0}
  <section class="band">
    <p>Nothing scheduled.</p>
  </section>
{:else}
  <section class="band">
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
          {#if seminar.moreUrl}
            <p>
              <a href={seminar.moreUrl}>{@html seminar.titleHtml}</a>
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
            <p>{@html seminar.titleHtml}</p>
            <p>{seminar.formattedDate}</p>
            {#if seminar.locationHtml}
              <p>{@html seminar.locationHtml}</p>
            {/if}
            {#if seminar.moreUrl}
              <p>
                <a href={seminar.moreUrl}>{@html seminar.titleHtml}</a>
              </p>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </details>
  <hr />
</section>

{#if seminarPage.mailingList}
  <section class="band">
    <h3>{seminarPage.mailingList.heading}</h3>
    <div class="btn-group">
      <a class="btn-light" href={seminarPage.mailingList.subscribeHref}>
        Subscribe to the {seminarPage.mailingList.name} mailing list
      </a>
      <a class="btn-light" href={seminarPage.mailingList.unsubscribeHref}>
        Unsubscribe from the {seminarPage.mailingList.name} mailing list
      </a>
    </div>
  </section>
{/if}

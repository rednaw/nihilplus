<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { plainText } from '#lib/seo.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const seminarPage = $derived(data.seminarPage);
  const allSeminars = $derived(data.allSeminars);

  const now = Date.now();
  const upcomingSeminars = $derived(allSeminars.filter((s) => s.timestamp > now));
  const pastSeminars = $derived(allSeminars.filter((s) => s.timestamp <= now).reverse());
</script>

<SeoHead title="Seminar" description={seminarPage.bodyHtml} path="/seminar/" />

<section class="band title-band">
  <h1>{seminarPage.heading}</h1>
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

{#if upcomingSeminars.length === 0}
  <section class="band">
    <p>Nothing scheduled.</p>
  </section>
{:else}
  {#each upcomingSeminars as sem (sem.date + sem.author)}
    <article class="band meeting">
      <h3><strong>{sem.author}</strong></h3>
      <h3>{sem.formattedDate}</h3>
      <h4>{@html sem.locationHtml}</h4>
      <hr />
      <h3><em>{@html sem.titleHtml}</em></h3>
      {#if sem.slidesUrl}
        <p>
          <a href={sem.slidesUrl} target="_blank" rel="noopener noreferrer">
            Slides: {plainText(sem.titleHtml)}
          </a>
        </p>
      {/if}
      {#if sem.abstractHtml}
        <div class="markdown-body">{@html sem.abstractHtml}</div>
      {/if}
    </article>
  {/each}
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
    {#each pastSeminars as sem (sem.date + sem.author)}
      <article class="band meeting">
        <h3><strong>{sem.author}</strong></h3>
        <h3>{sem.formattedDate}</h3>
        <h4>{@html sem.locationHtml}</h4>
        <hr />
        <h3><em>{@html sem.titleHtml}</em></h3>
        {#if sem.slidesUrl}
          <p>
            <a href={sem.slidesUrl} target="_blank" rel="noopener noreferrer">
              Slides: {plainText(sem.titleHtml)}
            </a>
          </p>
        {/if}
        {#if sem.abstractHtml}
          <div class="markdown-body">{@html sem.abstractHtml}</div>
        {/if}
      </article>
    {/each}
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

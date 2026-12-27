<script lang="ts">
  import { allSeminars, seminarPage } from '#lib/content.ts';
  import { SITE_TITLE } from '#lib/site-config.ts';

  const now = Date.now();
  const upcomingSeminars = allSeminars.filter((s) => s.timestamp > now);
  const pastSeminars = allSeminars.filter((s) => s.timestamp <= now).reverse();

  let pastOpen = $state(false);
</script>

<svelte:head>
  <title>Seminar — {SITE_TITLE}</title>
</svelte:head>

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

{#each upcomingSeminars as sem (sem.date + sem.author)}
  <article class="band">
    <h4><strong>{sem.author}</strong></h4>
    <h4>{sem.formattedDate}</h4>
    <h5>{@html sem.locationHtml}</h5>
    <hr />
    <h4><em>{@html sem.titleHtml}</em></h4>
    {#if sem.slidesUrl}
      <p><a href={sem.slidesUrl} target="_blank" rel="noopener noreferrer">Slides</a></p>
    {/if}
    {#if sem.abstractHtml}
      <div class="markdown-body">{@html sem.abstractHtml}</div>
    {/if}
  </article>
{/each}

<section class="band past-band">
  <button
    class="past-toggle"
    type="button"
    aria-expanded={pastOpen}
    aria-controls="past-meetings"
    onclick={() => (pastOpen = !pastOpen)}
  >
    <h2>
      Past Meetings
      <svg
        class={['chevron', pastOpen && 'open']}
        viewBox="0 0 16 16"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          d="M5.5 3.5a.75.75 0 0 1 1.28-.53l4.5 4.5a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 1 1-1.06-1.06L9.69 8 5.72 4.03A.75.75 0 0 1 5.5 3.5z"
        />
      </svg>
    </h2>
  </button>
  <hr />
</section>

{#if pastOpen}
  <div id="past-meetings">
    {#each pastSeminars as sem (sem.date + sem.author)}
      <article class="band">
        <h4><strong>{sem.author}</strong></h4>
        <h4>{sem.formattedDate}</h4>
        <h5>{@html sem.locationHtml}</h5>
        <hr />
        <h4><em>{@html sem.titleHtml}</em></h4>
        {#if sem.slidesUrl}
          <p><a href={sem.slidesUrl} target="_blank" rel="noopener noreferrer">Slides</a></p>
        {/if}
        {#if sem.abstractHtml}
          <div class="markdown-body">{@html sem.abstractHtml}</div>
        {/if}
      </article>
    {/each}
  </div>
{/if}

{#if seminarPage.mailingList}
  <section class="band">
    <h3>{seminarPage.mailingList.heading}</h3>
    <div class="btn-group">
      <a class="btn-light" href={seminarPage.mailingList.subscribeHref}>Subscribe</a>
      <a class="btn-light" href={seminarPage.mailingList.unsubscribeHref}>Unsubscribe</a>
    </div>
  </section>
{/if}

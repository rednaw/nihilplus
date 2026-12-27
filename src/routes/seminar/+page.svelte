<script lang="ts">
  import { allSeminars } from '#lib/content.ts';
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
  <h1>Seminar Meetings</h1>
</section>

<section class="band">
  <p class="description">
    This page displays the upcoming and past meetings of the NihiL seminar. The meetings take place
    usually on Friday at 16:00 in the ILLC seminar room F1.15 in Science Park 107 and online. If
    you would like to attend a particular session online or to be added to the mailing list please
    contact
    <a
      href="mailto:m.d.aloni@uva.nl?subject=Subscribe%20to%20the%20mailing%20list.&body=I%20would%20like%20to%20subscribe%20to%20the%20mailing%20list%20of%20the%20NihiL%20Seminar."
    >
      Maria Aloni
    </a>. The seminar meetings alternate with the meetings of
    <a href="https://projects.illc.uva.nl/LoLa/DIP-Colloquium/">
      the Discourse in Philosophy (DIP) Colloquium
    </a>
    lecture series. To subscribe to the mailing list of the DIP Colloquium please visit
    <a href="https://projects.illc.uva.nl/LoLa/DIP-Colloquium/Subscribe-to-mailing-list/">
      this website
    </a>.
  </p>
</section>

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

<section class="band">
  <h3>Mailing list:</h3>
  <div class="btn-group">
    <a
      class="btn-light"
      href="mailto:m.d.aloni@uva.nl?subject=Subscribe%20to%20the%20mailing%20list.&body=I%20would%20like%20to%20subscribe%20to%20the%20mailing%20list%20of%20the%20NihiL%20Seminar."
    >
      Subscribe
    </a>
    <a
      class="btn-light"
      href="mailto:m.d.aloni@uva.nl?subject=Unsubscribe%20the%20mailing%20list.&body=I%20would%20like%20to%20unsubscribe%20the%20mailing%20list%20of%20the%20NihiL%20Seminar."
    >
      Unsubscribe
    </a>
  </div>
</section>

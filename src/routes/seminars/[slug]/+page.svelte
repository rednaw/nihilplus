<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { createClientNow } from '#lib/client-now.svelte.ts';
  import { eventIsPast } from '#lib/dates.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const seminar = $derived(data.seminar);
  const clock = createClientNow(() => data.builtAt);
  const past = $derived(eventIsPast(seminar.date, '', clock.now));
</script>

<SeoHead
  title={seminar.titleHtml}
  description={seminar.abstractHtml || seminar.titleHtml}
  path={`/seminars/${seminar.slug}/`}
/>

<section class="band title-band">
  <h1>{@html seminar.titleHtml}</h1>
</section>

<section class="band prose">
  <p><strong>{seminar.author}</strong></p>
  <p>{seminar.formattedDate}</p>
  {#if seminar.locationHtml}
    <p>{@html seminar.locationHtml}</p>
  {/if}
  {#if seminar.meetingUrl && !past}
    <p>
      <a href={seminar.meetingUrl} target="_blank" rel="noopener noreferrer">Meeting link</a>
    </p>
  {/if}
  {#if seminar.slidesUrl}
    <p>
      <a href={seminar.slidesUrl} target="_blank" rel="noopener noreferrer">Slides</a>
    </p>
  {/if}
</section>

{#if seminar.abstractHtml}
  <section class="band prose">
    {@html seminar.abstractHtml}
  </section>
{/if}

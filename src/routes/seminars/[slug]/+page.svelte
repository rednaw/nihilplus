<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { createClientNow } from '#lib/client-now.svelte.ts';
  import { eventIsPast } from '#lib/dates.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const clock = createClientNow(() => data.builtAt);
  const past = $derived(eventIsPast(data.seminar.date, '', clock.now));
</script>

<SeoHead
  title={data.seminar.titleHtml}
  description={data.seminar.abstractHtml || data.seminar.titleHtml}
  path={`/seminars/${data.seminar.slug}/`}
/>

<section class="band title-band">
  <h1>{@html data.seminar.titleHtml}</h1>
</section>

<section class="band prose">
  <p><strong>{data.seminar.author}</strong></p>
  <p class="date">{data.seminar.formattedDate}</p>
  {#if data.seminar.locationHtml}
    <p>{@html data.seminar.locationHtml}</p>
  {/if}
  {#if data.seminar.meetingUrl && !past}
    <p>
      <a href={data.seminar.meetingUrl} target="_blank" rel="noopener noreferrer">Meeting link</a>
    </p>
  {/if}
  {#if data.seminar.slidesUrl}
    <p>
      <a href={data.seminar.slidesUrl} target="_blank" rel="noopener noreferrer">Slides</a>
    </p>
  {/if}
</section>

{#if data.seminar.abstractHtml}
  <section class="band prose">
    {@html data.seminar.abstractHtml}
  </section>
{/if}

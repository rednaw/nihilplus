<script lang="ts">
  import { onMount } from 'svelte';
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { eventIsPast } from '#lib/content.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const seminar = $derived(data.seminar);

  let mountedNow = $state<number | undefined>(undefined);
  const now = $derived(mountedNow ?? data.builtAt);
  onMount(() => {
    mountedNow = Date.now();
  });
  const past = $derived(eventIsPast(seminar.date, seminar.end, now));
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
  <h2 class="section-heading">When &amp; Where</h2>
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
      <a href={seminar.slidesUrl} target="_blank" rel="noopener noreferrer">
        Slides: {@html seminar.titleHtml}
      </a>
    </p>
  {/if}
</section>

{#if seminar.abstractHtml}
  <section class="band prose">
    {@html seminar.abstractHtml}
  </section>
{/if}

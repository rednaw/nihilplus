<script lang="ts">
  import { onMount } from 'svelte';
  import SeoHead from '#lib/components/SeoHead.svelte';
  import Sponsors from '#lib/components/Sponsors.svelte';
  import { eventIsPast } from '#lib/content.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const workshop = $derived(data.workshop);

  let mountedNow = $state<number | undefined>(undefined);
  const now = $derived(mountedNow ?? data.builtAt);
  const past = $derived(eventIsPast(workshop.date, workshop.end, now));
  onMount(() => {
    mountedNow = Date.now();
  });

  let selectedDayKey = $state<string | null>(null);
  const activeDay = $derived(
    workshop.days.find((d) => d.key === selectedDayKey) ?? workshop.days[0]
  );
  let tabButtons = $state<HTMLButtonElement[]>([]);

  function selectDay(index: number) {
    const day = workshop.days[index];
    if (!day) return;
    selectedDayKey = day.key;
    tabButtons[index]?.focus();
  }

  function onTabKeydown(event: KeyboardEvent, index: number) {
    const last = workshop.days.length - 1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      selectDay(index === last ? 0 : index + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      selectDay(index === 0 ? last : index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectDay(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectDay(last);
    }
  }
</script>

<SeoHead
  title={workshop.titleHtml}
  description={workshop.bodyHtml || workshop.headingHtml}
  path={`/workshops/${workshop.slug}/`}
/>

<section class="band title-band">
  <h1>{@html workshop.headingHtml}</h1>
</section>

<section class="band prose">
  <h2 class="section-heading">When &amp; Where</h2>
  <p><strong>{workshop.dateLabel}</strong></p>
  {#if workshop.locationHtml}
    <p>{@html workshop.locationHtml}</p>
  {/if}
  {#if workshop.zoomUrl && !past}
    <p>
      Zoom link:
      <a href={workshop.zoomUrl} target="_blank" rel="noopener noreferrer">
        {@html workshop.titleHtml} Zoom meeting
      </a>
    </p>
  {/if}

  {#if !past && (workshop.registrationUrl || workshop.registrationNoteHtml)}
    <hr />
    <h2 class="section-heading">Registration</h2>
    {#if workshop.registrationNoteHtml}
      <p>{@html workshop.registrationNoteHtml}</p>
    {/if}
    {#if workshop.registrationUrl}
      <p>
        <a
          class="btn-light"
          href={workshop.registrationUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Register for {@html workshop.titleHtml}
        </a>
      </p>
    {/if}
  {/if}
</section>

{#if workshop.days.length}
  <section class="band tight-vertical" id="schedule">
    {#if workshop.days.length > 1}
      <h2 class="section-heading"><strong>Workshop schedule:</strong></h2>
      <div class="day-tabs" role="tablist" aria-label="Workshop days">
        {#each workshop.days as day, i (day.key)}
          <button
            bind:this={tabButtons[i]}
            class={['btn-light', 'btn-day', activeDay.key === day.key && 'active']}
            type="button"
            role="tab"
            id={`day-tab-${day.key}`}
            aria-controls={`day-panel-${day.key}`}
            aria-selected={activeDay.key === day.key}
            tabindex={activeDay.key === day.key ? 0 : -1}
            onclick={() => (selectedDayKey = day.key)}
            onkeydown={(event) => onTabKeydown(event, i)}
          >
            <span class="day-full">{day.label}</span>
            <span class="day-short">{day.shortLabel}</span>
          </button>
        {/each}
      </div>
      <hr />
    {/if}

    {#each workshop.days as day (day.key)}
      <div
        id={workshop.days.length > 1 ? `day-panel-${day.key}` : undefined}
        role={workshop.days.length > 1 ? 'tabpanel' : undefined}
        aria-labelledby={workshop.days.length > 1 ? `day-tab-${day.key}` : undefined}
        hidden={workshop.days.length > 1 && activeDay.key !== day.key}
      >
        {#if day.heading}
          <h3 class="section-heading">{@html day.headingHtml}</h3>
        {/if}
        <table class="schedule-table">
          <tbody>
            {#each day.rows as row, i (i)}
              <tr
                class={[
                  row.kind === 'talk' && 'talk-tr',
                  row.kind === 'break' && 'break-tr'
                ]}
              >
                <th scope="row">
                  {#if row.kind === 'session'}
                    <strong>{row.time}</strong>
                  {:else}
                    {row.time}
                  {/if}
                </th>
                <td>
                  {#if row.speaker}
                    <strong>{row.speaker}</strong>
                    {#if row.title || row.text || row.linkUrl}<br />{/if}
                  {/if}
                  {#if row.title}
                    {#if row.linkUrl}
                      <em>
                        <a href={row.linkUrl} target="_blank" rel="noopener noreferrer">
                          {@html row.titleHtml}{#if /\.pdf($|\?)/i.test(row.linkUrl)} slides{/if}
                        </a>
                      </em>
                    {:else}
                      <em>{@html row.titleHtml}</em>
                    {/if}
                  {:else if row.text && row.linkUrl}
                    {row.text}
                    {' '}
                    <a href={row.linkUrl} target="_blank" rel="noopener noreferrer">
                      {row.linkLabel || row.linkUrl}
                    </a>
                  {:else if row.linkUrl}
                    <a href={row.linkUrl} target="_blank" rel="noopener noreferrer">
                      {row.linkLabel || row.linkUrl}
                    </a>
                  {:else}
                    {row.text}
                  {/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/each}
  </section>
{/if}

{#if workshop.posterUrl}
  <section class="band tight-vertical prose">
    <p>
      Poster:
      <a href={workshop.posterUrl} target="_blank" rel="noopener noreferrer">
        {@html workshop.titleHtml} poster
      </a>
    </p>
  </section>
{/if}

{#if workshop.bodyHtml}
  <section class="band prose">
    {@html workshop.bodyHtml}
  </section>
{/if}

{#if workshop.contactName || workshop.contactEmail}
  <section class="band prose">
    <hr />
    <h2 class="section-heading">Contact</h2>
    <p>
      For more information please contact
      {#if workshop.contactEmail}
        <a href={`mailto:${workshop.contactEmail}`}>{workshop.contactName || workshop.contactEmail}</a>.
      {:else}
        {workshop.contactName}.
      {/if}
    </p>
  </section>
{/if}

{#if workshop.sponsors !== 'none'}
  <section class="band">
    <h2 class="section-heading" style="text-align: center;">Sponsors</h2>
    <Sponsors variant={workshop.sponsors} />
  </section>
{/if}

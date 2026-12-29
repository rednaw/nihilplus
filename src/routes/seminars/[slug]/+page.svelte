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
  const past = $derived(eventIsPast(seminar.date, seminar.end, now));
  onMount(() => {
    mountedNow = Date.now();
  });

  let selectedDayKey = $state<string | null>(null);
  const activeDay = $derived(
    seminar.days.find((d) => d.key === selectedDayKey) ?? seminar.days[0]
  );
  let tabButtons = $state<HTMLButtonElement[]>([]);

  function selectDay(index: number) {
    const day = seminar.days[index];
    if (!day) return;
    selectedDayKey = day.key;
    tabButtons[index]?.focus();
  }

  function onTabKeydown(event: KeyboardEvent, index: number) {
    const last = seminar.days.length - 1;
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
  {#if seminar.slidesUrl}
    <p>
      <a href={seminar.slidesUrl} target="_blank" rel="noopener noreferrer">
        Slides: {@html seminar.titleHtml}
      </a>
    </p>
  {/if}
</section>

{#if seminar.days.length}
  <section class="band tight-vertical" id="schedule">
    {#if seminar.days.length > 1}
      <h2 class="section-heading"><strong>Seminar schedule:</strong></h2>
      <div class="day-tabs" role="tablist" aria-label="Seminar days">
        {#each seminar.days as day, i (day.key)}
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

    {#each seminar.days as day (day.key)}
      <div
        id={seminar.days.length > 1 ? `day-panel-${day.key}` : undefined}
        role={seminar.days.length > 1 ? 'tabpanel' : undefined}
        aria-labelledby={seminar.days.length > 1 ? `day-tab-${day.key}` : undefined}
        hidden={seminar.days.length > 1 && activeDay.key !== day.key}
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

{#if seminar.abstractHtml}
  <section class="band prose">
    {@html seminar.abstractHtml}
  </section>
{/if}

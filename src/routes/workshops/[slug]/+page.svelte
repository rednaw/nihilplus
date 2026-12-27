<script lang="ts">
  import Sponsors from '#lib/components/Sponsors.svelte';
  import { SITE_TITLE } from '#lib/site-config.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const workshop = $derived(data.workshop);

  let selectedDayKey = $state<string | null>(null);
  const activeDay = $derived(
    workshop.days.find((d) => d.key === selectedDayKey) ?? workshop.days[0]
  );
</script>

<svelte:head>
  <title>{workshop.title} — {SITE_TITLE}</title>
</svelte:head>

<section class="band title-band">
  <h1>{workshop.heading}</h1>
</section>

<section class="band prose">
  <h3>When &amp; Where</h3>
  <p><strong>{workshop.dateLabel}</strong></p>
  {#if workshop.locationHtml}
    <p>{@html workshop.locationHtml}</p>
  {/if}
  {#if workshop.zoomUrl}
    <p>
      Zoom link:
      <a href={workshop.zoomUrl} target="_blank" rel="noopener noreferrer">{workshop.zoomUrl}</a>
    </p>
  {/if}

  {#if workshop.registrationUrl || workshop.registrationNoteHtml}
    <hr />
    <h3>Registration</h3>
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
          Register here
        </a>
      </p>
    {/if}
  {/if}
</section>

{#if activeDay}
  <section class="band tight-vertical" id="schedule">
    {#if workshop.days.length > 1}
      <h3><strong>Workshop schedule:</strong></h3>
      <div class="day-tabs" role="tablist" aria-label="Workshop days">
        {#each workshop.days as day (day.key)}
          <button
            class={['btn-light', 'btn-day', activeDay.key === day.key && 'active']}
            type="button"
            role="tab"
            aria-selected={activeDay.key === day.key}
            onclick={() => (selectedDayKey = day.key)}
          >
            <span class="day-full">{day.label}</span>
            <span class="day-short">{day.shortLabel}</span>
          </button>
        {/each}
      </div>
      <hr />
    {/if}

    <div role={workshop.days.length > 1 ? 'tabpanel' : undefined}>
      {#if activeDay.heading}
        <h3>{activeDay.heading}</h3>
      {/if}
      <table class="schedule-table">
        <tbody>
          {#each activeDay.rows as row, i (i)}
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
                        {row.title}
                      </a>
                    </em>
                  {:else}
                    <em>{row.title}</em>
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
  </section>
{/if}

{#if workshop.posterUrl}
  <section class="band tight-vertical prose">
    <p>
      You will find the poster of the event
      <a href={workshop.posterUrl} target="_blank" rel="noopener noreferrer">here</a>.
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
    <h3>Contact</h3>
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
    <h3 style="text-align: center;">Sponsors</h3>
    <Sponsors variant={workshop.sponsors} />
  </section>
{/if}

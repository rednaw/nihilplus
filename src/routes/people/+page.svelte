<script lang="ts">
  import { allPeople } from '#lib/content.ts';
  import { SITE_TITLE } from '#lib/site-config.ts';
</script>

<svelte:head>
  <title>People — {SITE_TITLE}</title>
</svelte:head>

<section class="band title-band">
  <h1>NihiL People</h1>
</section>

<section class="band">
  <p class="description">
    If you would like to update information on this page please contact
    <a href="mailto:t.j.klochowicz@uva.nl">Tomasz Klochowicz</a>.
  </p>
</section>

<section class="band">
  <div class="grid-3">
    {#each allPeople as person (person.slug)}
      <article class="person-card">
        <img src={person.img} alt={person.fullName} class="person-image" loading="lazy" />
        <p>
          {#if person.url}
            <a href={person.url} class="person-link" target="_blank" rel="noopener noreferrer">
              <strong>{person.fullName}</strong>
            </a>
          {:else}
            <strong>{person.fullName}</strong>
          {/if}
        </p>
        <p>{person.affiliation}</p>
        {#if person.email}
          <p><a href={`mailto:${person.email}`}>{person.email}</a></p>
        {/if}
      </article>
    {/each}
  </div>
</section>

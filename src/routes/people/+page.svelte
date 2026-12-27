<script lang="ts">
  import { allPeople } from '#lib/content.ts';
</script>

<svelte:head>
  <title>People — Nihil</title>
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
    {#each allPeople as person (person.fullName)}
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
      </article>
    {/each}
  </div>
</section>

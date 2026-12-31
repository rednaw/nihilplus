<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { PERSON_ROLE_LABEL } from '#lib/person.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();

  const team = $derived(data.allPeople.filter((person) => person.role !== 'collaborator'));
  const collaborators = $derived(data.allPeople.filter((person) => person.role === 'collaborator'));
</script>

{#snippet personCard(person: PageData['allPeople'][number])}
  <article class="person-card">
    <img
      src={person.img}
      alt={person.fullName}
      class="person-image"
      width="160"
      height="200"
      loading="lazy"
    />
    <p>
      {#if person.url}
        <a href={person.url} class="person-link" target="_blank" rel="noopener noreferrer">
          <strong>{person.fullName} ({PERSON_ROLE_LABEL[person.role]})</strong>
        </a>
      {:else}
        <strong>{person.fullName} ({PERSON_ROLE_LABEL[person.role]})</strong>
      {/if}
    </p>
    <p>{person.affiliation}</p>
    {#if person.email}
      <p><a href={`mailto:${person.email}`}>{person.email}</a></p>
    {/if}
  </article>
{/snippet}

<SeoHead title="People" description={data.peoplePage.bodyHtml} path="/people/" />

<section class="band title-band">
  <h1>{@html data.peoplePage.headingHtml}</h1>
</section>

{#if data.peoplePage.bodyHtml}
  <section class="band prose">
    {@html data.peoplePage.bodyHtml}
  </section>
{/if}

{#if data.allPeople.length === 0}
  <section class="band">
    <p>No people listed yet.</p>
  </section>
{/if}

{#if team.length > 0}
  <section class="band">
    <h2>Team</h2>
    <div class="grid-3">
      {#each team as person (person.slug)}
        {@render personCard(person)}
      {/each}
    </div>
  </section>
{/if}

{#if collaborators.length > 0}
  <section class="band">
    <h2>Collaborators</h2>
    <div class="grid-3">
      {#each collaborators as person (person.slug)}
        {@render personCard(person)}
      {/each}
    </div>
  </section>
{/if}

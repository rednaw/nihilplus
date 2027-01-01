<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { renderInlineMarkdown } from '#lib/markdown.ts';
  import { PERSON_ROLE_LABEL } from '#lib/person.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();

  const team = $derived(data.allPeople.filter((person) => person.role !== 'collaborator'));
  const collaborators = $derived(data.allPeople.filter((person) => person.role === 'collaborator'));

  function personHeading(person: PageData['allPeople'][number]): string {
    return person.role === 'collaborator'
      ? `${person.fullName} (${person.affiliation})`
      : `${person.fullName} (${PERSON_ROLE_LABEL[person.role]})`;
  }

  const emptysetHtml = renderInlineMarkdown('$\\emptyset$');
</script>

{#snippet personCard(person: PageData['allPeople'][number])}
  <article class="person-card">
    {#if person.img}
      <img
        src={person.img}
        alt={person.fullName}
        class="person-image"
        width="160"
        height="200"
        loading="lazy"
      />
    {:else}
      <div class="person-image person-image-fallback" aria-hidden="true">
        {@html emptysetHtml}
      </div>
    {/if}
    <p>
      {#if person.url}
        <a href={person.url} class="person-link" target="_blank" rel="noopener noreferrer">
          <strong>{personHeading(person)}</strong>
        </a>
      {:else}
        <strong>{personHeading(person)}</strong>
      {/if}
    </p>
    {#if person.role !== 'collaborator'}
      <p>{person.affiliation}</p>
    {/if}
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

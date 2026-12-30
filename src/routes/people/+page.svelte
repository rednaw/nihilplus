<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PersonRole } from '#lib/person.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const peoplePage = $derived(data.peoplePage);
  const allPeople = $derived(data.allPeople);

  const roleGroups: { role: PersonRole; label: string }[] = [
    { role: 'main', label: 'Main' },
    { role: 'collaborator', label: 'Collaborators' },
    { role: 'alumni', label: 'Alumni' }
  ];

  const groupedPeople = $derived(
    roleGroups
      .map((group) => ({
        ...group,
        people: allPeople.filter((person) => person.role === group.role)
      }))
      .filter((group) => group.people.length > 0)
  );
</script>

<SeoHead title="People" description={peoplePage.bodyHtml} path="/people/" />

<section class="band title-band">
  <h1>{@html peoplePage.headingHtml}</h1>
</section>

{#if peoplePage.bodyHtml}
  <section class="band prose">
    {@html peoplePage.bodyHtml}
  </section>
{/if}

{#if allPeople.length === 0}
  <section class="band">
    <p>No people listed yet.</p>
  </section>
{/if}

{#each groupedPeople as group (group.role)}
  <section class="band">
    <h2>{group.label}</h2>
    <div class="grid-3">
      {#each group.people as person (person.slug)}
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
{/each}

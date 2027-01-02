<script lang="ts">
  import { onDestroy } from 'svelte';
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { formatAuthors, type PublicationEntry } from '#lib/publications.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();

  let copiedKey = $state<string | null>(null);
  let copyFailedKey = $state<string | null>(null);
  let copyTimer: ReturnType<typeof setTimeout> | undefined;
  let openAbstractKey = $state<string | null>(null);
  let openBibtexKey = $state<string | null>(null);

  onDestroy(() => {
    if (copyTimer) clearTimeout(copyTimer);
  });

  function primaryUrl(entry: PublicationEntry): string {
    return entry.urlPaper || entry.urlLink || entry.doi;
  }

  function thesisLabel(type: string): string {
    if (type === 'phdthesis') return 'PhD thesis';
    if (type === 'mastersthesis') return "Master's thesis";
    return '';
  }

  function formatDetails(entry: PublicationEntry): string {
    const parts: string[] = [];
    const thesis = thesisLabel(entry.type);
    if (thesis) parts.push(thesis);
    if (entry.editors.length > 0) {
      parts.push(`In ${formatAuthors(entry.editors)} (eds.)`);
    }
    if (entry.volume) {
      parts.push(entry.number ? `vol. ${entry.volume}(${entry.number})` : `vol. ${entry.volume}`);
    } else if (entry.number) {
      parts.push(`no. ${entry.number}`);
    }
    if (entry.pages) parts.push(`pp. ${entry.pages}`);
    if (entry.series) parts.push(entry.series);
    if (entry.publisher) parts.push(entry.publisher);
    if (entry.month && entry.year) parts.push(`${entry.month} ${entry.year}`);
    else if (entry.year) parts.push(String(entry.year));
    if (entry.note) parts.push(entry.note);
    return parts.join(', ');
  }

  function toggleAbstract(key: string) {
    openAbstractKey = openAbstractKey === key ? null : key;
  }

  function toggleBibtex(key: string) {
    openBibtexKey = openBibtexKey === key ? null : key;
  }

  function copyLabel(key: string): string {
    if (copiedKey === key) return 'Copied';
    if (copyFailedKey === key) return 'Copy failed';
    return 'Copy';
  }

  async function copyBibtex(entry: PublicationEntry) {
    if (copyTimer) clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText(entry.raw);
      copiedKey = entry.key;
      copyFailedKey = null;
    } catch {
      copiedKey = null;
      copyFailedKey = entry.key;
    }
    copyTimer = setTimeout(() => {
      if (copiedKey === entry.key) copiedKey = null;
      if (copyFailedKey === entry.key) copyFailedKey = null;
    }, 1500);
  }
</script>

<SeoHead title="Publications" description={data.publicationsPage.bodyHtml} path="/publications/" />

<section class="band title-band publications-band">
  <h1>{@html data.publicationsPage.headingHtml}</h1>
</section>

{#if data.publicationsPage.bodyHtml}
  <section class="band prose">
    {@html data.publicationsPage.bodyHtml}
  </section>
{/if}

<section class="band" aria-label="Publications list">
  {#if data.publicationsByYear.length === 0}
    <p>No publications yet.</p>
  {/if}
  {#each data.publicationsByYear as group (group.label)}
    <div class="pub-group">
      <h2 class="pub-year">{group.label}</h2>
      <ul class="pub-list">
        {#each group.entries as entry (entry.key)}
          <li class="pub-entry">
            <div>
              {#if primaryUrl(entry)}
                <a class="pub-title" href={primaryUrl(entry)} target="_blank" rel="noopener noreferrer">
                  {@html entry.titleHtml}
                </a>.
              {:else}
                <span class="pub-title">{@html entry.titleHtml}</span>.
              {/if}
              {#if entry.authors.length > 0}
                <span>{formatAuthors(entry.authors)}.</span>
              {/if}
              {#if entry.venue}
                <span class="pub-venue">{entry.venue}</span>{#if formatDetails(entry)}, {formatDetails(entry)}{/if}.
              {:else if formatDetails(entry)}
                <span>{formatDetails(entry)}.</span>
              {/if}
            </div>

            <div class="pub-actions">
              {#if entry.urlPaper}
                <a href={entry.urlPaper} target="_blank" rel="noopener noreferrer">[pdf]</a>
              {/if}
              {#if entry.urlLink}
                <a href={entry.urlLink} target="_blank" rel="noopener noreferrer">[link]</a>
              {/if}
              {#if entry.urlSlides}
                <a href={entry.urlSlides} target="_blank" rel="noopener noreferrer">[slides]</a>
              {/if}
              {#if entry.doi}
                <a href={entry.doi} target="_blank" rel="noopener noreferrer">[doi]</a>
              {/if}
              {#if entry.abstract}
                <button class="pub-action" type="button" onclick={() => toggleAbstract(entry.key)}>
                  [abstract]
                </button>
              {/if}
              <button class="pub-action" type="button" onclick={() => toggleBibtex(entry.key)}>
                [BibTex]
              </button>
            </div>
            {#if entry.abstract && openAbstractKey === entry.key}
              <div class="pub-abstract markdown-body">{@html entry.abstractHtml}</div>
            {/if}
            {#if openBibtexKey === entry.key}
              <button class="pub-action" type="button" onclick={() => copyBibtex(entry)}>
                [{copyLabel(entry.key)}]
              </button>
              <pre class="pub-bibtex">{entry.raw}</pre>
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  {/each}
</section>

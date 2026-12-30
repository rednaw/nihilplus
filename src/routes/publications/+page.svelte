<script lang="ts">
  import { onDestroy } from 'svelte';
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { formatAuthors, type PublicationEntry } from '#lib/bibtex.ts';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const publicationsPage = $derived(data.publicationsPage);
  const publicationsByYear = $derived(data.publicationsByYear);

  let copiedKey = $state<string | null>(null);
  let copyFailedKey = $state<string | null>(null);
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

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

<SeoHead title="Publications" description={publicationsPage.bodyHtml} path="/publications/" />

<section class="band title-band publications-band">
  <h1>{@html publicationsPage.headingHtml}</h1>
</section>

{#if publicationsPage.bodyHtml}
  <section class="band prose">
    {@html publicationsPage.bodyHtml}
  </section>
{/if}

<section class="band" aria-label="Publications list">
  {#if publicationsByYear.length === 0}
    <p>No publications yet.</p>
  {/if}
  {#each publicationsByYear as group (group.label)}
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
                <a class="pub-pill" href={entry.urlPaper} target="_blank" rel="noopener noreferrer">
                  Paper: {@html entry.titleHtml}
                </a>
              {/if}
              {#if entry.urlLink}
                <a class="pub-pill" href={entry.urlLink} target="_blank" rel="noopener noreferrer">
                  Link: {@html entry.titleHtml}
                </a>
              {/if}
              {#if entry.urlSlides}
                <a class="pub-pill" href={entry.urlSlides} target="_blank" rel="noopener noreferrer">
                  Slides: {@html entry.titleHtml}
                </a>
              {/if}
              {#if entry.doi}
                <a class="pub-pill" href={entry.doi} target="_blank" rel="noopener noreferrer">
                  DOI: {@html entry.titleHtml}
                </a>
              {/if}
              {#if entry.abstract}
                <details class="pub-details">
                  <summary class="pub-pill">Abstract</summary>
                  <div class="pub-abstract markdown-body">{@html entry.abstractHtml}</div>
                </details>
              {/if}
              <details class="pub-details">
                <summary class="pub-pill">BibTeX</summary>
                <button class="pub-pill" type="button" onclick={() => copyBibtex(entry)}>
                  {copyLabel(entry.key)}
                </button>
                <pre class="pub-bibtex">{entry.raw}</pre>
              </details>
            </div>
          </li>
        {/each}
      </ul>
    </div>
  {/each}
</section>

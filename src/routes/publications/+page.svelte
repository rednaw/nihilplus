<script lang="ts">
  import { formatAuthors, type PublicationEntry } from '#lib/bibtex.ts';
  import { publicationsByYear } from '#lib/content.ts';
  import { SITE_TITLE } from '#lib/site-config.ts';

  let openAbstract = $state<Record<string, boolean>>({});
  let openBibtex = $state<Record<string, boolean>>({});
  let copiedKey = $state<string | null>(null);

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

  async function copyBibtex(entry: PublicationEntry) {
    try {
      await navigator.clipboard.writeText(entry.raw);
      copiedKey = entry.key;
      setTimeout(() => {
        if (copiedKey === entry.key) copiedKey = null;
      }, 1500);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  }
</script>

<svelte:head>
  <title>Publications — {SITE_TITLE}</title>
</svelte:head>

<section class="band title-band publications-band">
  <h1>Publications</h1>
</section>

<section class="band">
  <p class="description">
    This page contains a list of publications connected to neglect-zero and its formal modelling.
    If you want your publication to appear below, please email the bibliographic details,
    preferably as a bib file to <a href="mailto:M.D.Aloni@uva.nl">Maria Aloni</a>.
  </p>
</section>

<section class="band" aria-label="Publications list">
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
                  Paper
                </a>
              {/if}
              {#if entry.urlLink}
                <a class="pub-pill" href={entry.urlLink} target="_blank" rel="noopener noreferrer">
                  Link
                </a>
              {/if}
              {#if entry.urlSlides}
                <a class="pub-pill" href={entry.urlSlides} target="_blank" rel="noopener noreferrer">
                  Slides
                </a>
              {/if}
              {#if entry.doi}
                <a class="pub-pill" href={entry.doi} target="_blank" rel="noopener noreferrer">
                  DOI
                </a>
              {/if}
              {#if entry.abstract}
                <button
                  class="pub-pill"
                  type="button"
                  aria-expanded={Boolean(openAbstract[entry.key])}
                  onclick={() => (openAbstract[entry.key] = !openAbstract[entry.key])}
                >
                  Abstract
                </button>
              {/if}
              <button
                class="pub-pill"
                type="button"
                aria-expanded={Boolean(openBibtex[entry.key])}
                onclick={() => (openBibtex[entry.key] = !openBibtex[entry.key])}
              >
                BibTeX
              </button>
              {#if openBibtex[entry.key]}
                <button class="pub-pill" type="button" onclick={() => copyBibtex(entry)}>
                  {copiedKey === entry.key ? 'Copied' : 'Copy'}
                </button>
              {/if}
            </div>

            {#if entry.abstractHtml && openAbstract[entry.key]}
              <div class="pub-abstract markdown-body">{@html entry.abstractHtml}</div>
            {/if}

            {#if openBibtex[entry.key]}
              <pre class="pub-bibtex">{entry.raw}</pre>
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  {/each}
</section>

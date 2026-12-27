<script lang="ts">
  import { contactPage } from '#lib/content.ts';
  import { SITE_TITLE } from '#lib/site-config.ts';
</script>

<svelte:head>
  <title>Contact — {SITE_TITLE}</title>
</svelte:head>

<section class="band title-band">
  <h1>{contactPage.heading}</h1>
</section>

{#if contactPage.subtitle}
  <section class="band contact-head-band">
    <h5>{contactPage.subtitle}</h5>
  </section>
{/if}

{#if contactPage.columnsHtml.length > 0}
  <section class="band contact-band">
    <div class="contact-grid">
      {#each contactPage.columnsHtml as columnHtml, i (i)}
        <div class="markdown-body">{@html columnHtml}</div>
      {/each}
    </div>
  </section>
{/if}

{#if contactPage.bodyHtml}
  <section class="band prose">
    {@html contactPage.bodyHtml}
  </section>
{/if}

{#if contactPage.mailingList}
  <section class="band">
    <h3>{contactPage.mailingList.heading}</h3>
    <div class="btn-group">
      <a class="btn-light" href={contactPage.mailingList.subscribeHref}>Subscribe</a>
      <a class="btn-light" href={contactPage.mailingList.unsubscribeHref}>Unsubscribe</a>
    </div>
  </section>
{/if}

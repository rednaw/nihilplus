<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const contactPage = $derived(data.contactPage);
</script>

<SeoHead
  title="Contact"
  description={contactPage.bodyHtml || contactPage.subtitleHtml}
  path="/contact/"
/>

<section class="band title-band">
  <h1>{@html contactPage.headingHtml}</h1>
</section>

{#if contactPage.subtitle}
  <section class="band contact-head-band">
    <h2>{@html contactPage.subtitleHtml}</h2>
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
      <a class="btn-light" href={contactPage.mailingList.subscribeHref}>
        Subscribe to the {contactPage.mailingList.name} mailing list
      </a>
      <a class="btn-light" href={contactPage.mailingList.unsubscribeHref}>
        Unsubscribe from the {contactPage.mailingList.name} mailing list
      </a>
    </div>
  </section>
{/if}

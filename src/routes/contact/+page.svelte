<script lang="ts">
  import ContactMap from '#lib/components/ContactMap.svelte';
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
</script>

<SeoHead
  title="Contact"
  description={data.contactPage.bodyHtml || data.contactPage.subtitleHtml}
  path="/contact/"
/>

<section class="band title-band">
  <h1>{@html data.contactPage.headingHtml}</h1>
</section>

{#if data.contactPage.subtitle}
  <section class="band contact-head-band">
    <h2>{@html data.contactPage.subtitleHtml}</h2>
  </section>
{/if}

{#if data.contactPage.columnsHtml.length > 0}
  <section class="band contact-band">
    <div class="contact-grid">
      {#each data.contactPage.columnsHtml as columnHtml, i (i)}
        <div class="markdown-body">{@html columnHtml}</div>
      {/each}
    </div>
  </section>
{/if}

{#if data.contactPage.bodyHtml}
  <section class="band prose">
    {@html data.contactPage.bodyHtml}
  </section>
{/if}

<section class="band">
  <ContactMap />
</section>

{#if data.contactPage.mailingList}
  <section class="band">
    <h3>{data.contactPage.mailingList.heading}</h3>
    <div class="btn-group">
      <a class="btn-light" href={data.contactPage.mailingList.subscribeHref}>
        Subscribe to the {data.contactPage.mailingList.name} mailing list
      </a>
      <a class="btn-light" href={data.contactPage.mailingList.unsubscribeHref}>
        Unsubscribe from the {data.contactPage.mailingList.name} mailing list
      </a>
    </div>
  </section>
{/if}

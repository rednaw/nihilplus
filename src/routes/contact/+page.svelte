<script lang="ts">
  import SeoHead from '#lib/components/SeoHead.svelte';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();

  const osmHref =
    'https://www.openstreetmap.org/?mlat=52.3553655&mlon=4.9501644#map=16/52.3553655/4.9501644';
  const googleHref = 'https://maps.app.goo.gl/CWZe7UFjFeSzXaHg7';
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
        <div class="markdown-body">
          {@html columnHtml}
          {#if i === data.contactPage.columnsHtml.length - 1}
            <div class="btn-group contact-maps">
              <a class="btn-light" href={osmHref} target="_blank" rel="noopener noreferrer">
                Open in OpenStreetMap
              </a>
              <a class="btn-light" href={googleHref} target="_blank" rel="noopener noreferrer">
                Open in Google maps
              </a>
            </div>
          {/if}
        </div>
      {/each}
    </div>
  </section>
{/if}

{#if data.contactPage.bodyHtml}
  <section class="band prose">
    {@html data.contactPage.bodyHtml}
  </section>
{/if}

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

<style>
  .contact-maps {
    margin-top: 1rem;
  }
</style>

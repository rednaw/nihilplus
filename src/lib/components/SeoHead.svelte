<script lang="ts">
  import { absoluteAssetUrl, canonicalUrl, LANDING_IMAGE, SITE_TITLE } from '#lib/site-config.ts';
  import { metaDescription, plainText } from '#lib/seo.ts';

  interface Props {
    title: string;
    description: string;
    path: string;
    canonical?: boolean;
  }

  let { title, description, path, canonical = true }: Props = $props();
  const plainTitle = $derived(plainText(title) || SITE_TITLE);
  const fullTitle = $derived(plainTitle === SITE_TITLE ? SITE_TITLE : `${plainTitle} — ${SITE_TITLE}`);
  const summary = $derived(metaDescription(description));
  const url = $derived(canonicalUrl(path));
  const image = absoluteAssetUrl(LANDING_IMAGE);
</script>

<svelte:head>
  <title>{fullTitle}</title>
  <meta name="description" content={summary} />
  {#if canonical}
    <link rel="canonical" href={url} />
  {/if}
  <meta property="og:title" content={fullTitle} />
  <meta property="og:description" content={summary} />
  <meta property="og:type" content="website" />
  <meta property="og:url" content={url} />
  <meta property="og:image" content={image} />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content={fullTitle} />
  <meta name="twitter:description" content={summary} />
</svelte:head>

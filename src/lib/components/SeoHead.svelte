<script lang="ts">
  import { canonicalUrl, SITE_TITLE } from '#lib/site-config.ts';
  import { metaDescription, plainText } from '#lib/seo.ts';

  interface Props {
    title: string;
    description: string;
    path: string;
  }

  let { title, description, path }: Props = $props();
  const plainTitle = $derived(plainText(title) || SITE_TITLE);
  const fullTitle = $derived(plainTitle === SITE_TITLE ? SITE_TITLE : `${plainTitle} — ${SITE_TITLE}`);
  const summary = $derived(metaDescription(description));
  const url = $derived(canonicalUrl(path));
</script>

<svelte:head>
  <title>{fullTitle}</title>
  <meta name="description" content={summary} />
  <link rel="canonical" href={url} />
  <meta property="og:title" content={fullTitle} />
  <meta property="og:description" content={summary} />
  <meta property="og:type" content="website" />
  <meta property="og:url" content={url} />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content={fullTitle} />
  <meta name="twitter:description" content={summary} />
</svelte:head>

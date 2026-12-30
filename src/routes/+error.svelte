<script lang="ts">
  import { page } from '$app/state';
  import SeoHead from '#lib/components/SeoHead.svelte';
  import { sitePath, stripSiteBase } from '#lib/site-config.ts';

  const title = $derived(page.status === 404 ? 'Page not found' : 'Something went wrong');
  const message = $derived(
    page.status === 404
      ? 'This page does not exist.'
      : (page.error?.message ?? 'The site could not load this page.')
  );
</script>

<SeoHead {title} description={message} path={stripSiteBase(page.url.pathname)} canonical={false} />

<section class="band title-band">
  <h1>{title}</h1>
</section>

<section class="band prose">
  <p>{message}</p>
  <p><a href={sitePath('/')}>Back to the home page</a></p>
</section>

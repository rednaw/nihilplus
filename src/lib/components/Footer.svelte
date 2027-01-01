<script lang="ts">
  import { assetPath } from '#lib/site-config.ts';

  const LOGOS: { src: string; alt: string; href: string }[] = [
    {
      src: 'assets/logos/logo_erc-flag_eu-no-text.png',
      alt: 'European Research Council',
      href: 'https://erc.europa.eu'
    },
    {
      src: 'assets/logos/illclogo.jpg',
      alt: 'Institute for Logic, Language and Computation',
      href: 'https://www.illc.uva.nl'
    },
    { src: 'assets/logos/uva.png', alt: 'University of Amsterdam', href: 'https://www.uva.nl/en' }
  ];
</script>

<footer class="site-footer">
  <p class="site-footer-funding">
    This project is funded by the
    <a href="https://erc.europa.eu">European Research Council</a>
    and is based at the
    <a href="https://www.illc.uva.nl">Institute for Logic, Language and Computation</a>
    and
    <a href="https://www.uva.nl/en/discipline/philosophy">Department of Philosophy</a>
    at the
    <a href="https://www.uva.nl/en">University of Amsterdam</a>.
  </p>
  <div class="site-footer-logos">
    {#each LOGOS as logo (logo.src)}
      <a href={logo.href} target="_blank" rel="noopener noreferrer">
        <img src={assetPath(logo.src)} alt={logo.alt} />
      </a>
    {/each}
  </div>
</footer>

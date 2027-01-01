<script lang="ts">
  interface FooterLogo {
    src: string;
    alt: string;
    href: string;
  }

  interface Props {
    footer: {
      fundingHtml: string;
      logos: FooterLogo[];
    };
  }

  let { footer }: Props = $props();
</script>

<footer class="site-footer">
  <div class="site-footer-funding">{@html footer.fundingHtml}</div>
  <div class="site-footer-logos">
    {#each footer.logos as logo (logo.src)}
      <a href={logo.href} target="_blank" rel="noopener noreferrer">
        <img src={logo.src} alt={logo.alt} />
      </a>
    {/each}
  </div>
</footer>

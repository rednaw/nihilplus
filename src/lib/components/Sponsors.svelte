<script lang="ts">
  import { assetPath } from '#lib/site-config.ts';

  interface Props {
    variant?: 'research' | 'workshop';
  }

  let { variant = 'research' }: Props = $props();
</script>

<div class="sponsors-bar">
  <img src={assetPath('assets/images/nwo_logo.jpg')} alt="NWO" class="sponsor" />
  {#if variant === 'workshop'}
    <img src={assetPath('assets/images/knaw_logo.png')} alt="KNAW" class="sponsor" />
  {:else}
    <img src={assetPath('assets/images/illc_text.jpg')} alt="ILLC" class="sponsor" />
    <img src={assetPath('assets/images/uva.png')} alt="University of Amsterdam" class="sponsor" />
  {/if}
</div>

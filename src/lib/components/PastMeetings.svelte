<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    children: Snippet;
  }

  let { title, children }: Props = $props();
</script>

<details class="past-meetings">
  <summary class="past-toggle">
    <h2>
      {title}
      <svg class="chevron" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path
          d="M5.5 3.5a.75.75 0 0 1 1.28-.53l4.5 4.5a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 1 1-1.06-1.06L9.69 8 5.72 4.03A.75.75 0 0 1 5.5 3.5z"
        />
      </svg>
    </h2>
  </summary>
  {@render children()}
</details>

import { onMount } from 'svelte';

/** Prefer the live clock after mount; use `builtAt` during prerender and the first paint. */
export function createClientNow(getBuiltAt: () => number) {
  let mountedNow = $state<number | undefined>(undefined);
  onMount(() => {
    mountedNow = Date.now();
  });
  return {
    get now() {
      return mountedNow ?? getBuiltAt();
    }
  };
}

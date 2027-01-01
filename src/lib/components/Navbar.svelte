<script lang="ts">
  import { page } from '$app/state';
  import { sitePath } from '#lib/site-config.ts';

  const NAV_ITEMS: { href: string; label: string; prefix?: boolean }[] = [
    { href: '/news/', label: 'News' },
    { href: '/publications/', label: 'Publications' },
    { href: '/seminars/', label: 'Seminars', prefix: true },
    { href: '/workshops/', label: 'Workshops', prefix: true },
    { href: '/experiments/', label: 'Experiments', prefix: true },
    { href: '/people/', label: 'People' },
    { href: '/contact/', label: 'Contact' }
  ];

  let menuOpen = $state(false);
  let navH = $state(56);

  function closeMenus() {
    menuOpen = false;
  }

  function withTrailingSlash(path: string): string {
    return path.endsWith('/') ? path : `${path}/`;
  }

  function isActive(route: string, prefix = false): boolean {
    const current = withTrailingSlash(page.url.pathname);
    const target = withTrailingSlash(sitePath(route));
    if (prefix) return current === target || current.startsWith(target);
    return current === target;
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') closeMenus();
  }

  function onResize() {
    if (window.matchMedia('(min-width: 1160px)').matches) closeMenus();
  }

  $effect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  });
</script>

<svelte:window onkeydown={onKeydown} onresize={onResize} />

<nav
  class={['navbar', menuOpen && 'menu-open']}
  id="mainNav"
  aria-label="Main navigation"
  bind:clientHeight={navH}
  style:--navbar-bar-h="{navH}px"
>
  {#if menuOpen}
    <button class="navbar-backdrop" type="button" aria-label="Close menu" onclick={closeMenus}
    ></button>
  {/if}

  <div class="navbar-inner">
    <a class="navbar-brand" href={sitePath('/')} onclick={closeMenus}>Home</a>

    <button
      class="navbar-toggler"
      type="button"
      aria-controls="navbarResponsive"
      aria-expanded={menuOpen}
      aria-label="Toggle navigation"
      onclick={() => (menuOpen = !menuOpen)}
    >
      &#9776; Menu
    </button>

    <div class={['navbar-collapse', menuOpen && 'open']} id="navbarResponsive">
      <ul class="navbar-nav">
        {#each NAV_ITEMS as item (item.href)}
          <li class="nav-item">
            <a
              class={['nav-link', isActive(item.href, item.prefix) && 'active']}
              href={sitePath(item.href)}
              aria-current={isActive(item.href, item.prefix) ? 'page' : undefined}
              onclick={closeMenus}
            >
              {item.label}
            </a>
          </li>
        {/each}
      </ul>
    </div>
  </div>
</nav>

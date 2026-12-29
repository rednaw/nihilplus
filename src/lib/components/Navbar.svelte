<script lang="ts">
  import { page } from '$app/state';
  import { SITE_TITLE, sitePath } from '#lib/site-config.ts';

  let menuOpen = $state(false);

  function closeMenus() {
    menuOpen = false;
  }

  function isActive(route: string, prefix = false): boolean {
    const current = page.url.pathname;
    const target = sitePath(route);
    if (prefix) return current === target || current.startsWith(target);
    return current === target || current === `${target}/`;
  }
</script>

<nav class="navbar" id="mainNav" aria-label="Main navigation">
  <div class="navbar-inner">
    <a class="navbar-brand" href={sitePath('/')} onclick={closeMenus}>&#x2205; {SITE_TITLE}</a>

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
        <li class="nav-item">
          <a
            class={['nav-link', isActive('/news/') && 'active']}
            href={sitePath('/news/')}
            onclick={closeMenus}
          >
            News
          </a>
        </li>
        <li class="nav-item">
          <a
            class={['nav-link', isActive('/publications/') && 'active']}
            href={sitePath('/publications/')}
            onclick={closeMenus}
          >
            Publications
          </a>
        </li>
        <li class="nav-item">
          <a
            class={['nav-link', isActive('/seminars/', true) && 'active']}
            href={sitePath('/seminars/')}
            onclick={closeMenus}
          >
            Seminars
          </a>
        </li>
        <li class="nav-item">
          <a
            class={['nav-link', isActive('/workshops/', true) && 'active']}
            href={sitePath('/workshops/')}
            onclick={closeMenus}
          >
            Workshops
          </a>
        </li>
        <li class="nav-item">
          <a
            class={['nav-link', isActive('/experiments/', true) && 'active']}
            href={sitePath('/experiments/')}
            onclick={closeMenus}
          >
            Experiments
          </a>
        </li>
        <li class="nav-item">
          <a
            class={['nav-link', isActive('/people/') && 'active']}
            href={sitePath('/people/')}
            onclick={closeMenus}
          >
            People
          </a>
        </li>
        <li class="nav-item">
          <a
            class={['nav-link', isActive('/contact/') && 'active']}
            href={sitePath('/contact/')}
            onclick={closeMenus}
          >
            Contact
          </a>
        </li>
      </ul>
    </div>
  </div>
</nav>

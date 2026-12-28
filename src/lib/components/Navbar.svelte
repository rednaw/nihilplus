<script lang="ts">
  import { page } from '$app/state';
  import { SITE_TITLE, sitePath } from '#lib/site-config.ts';

  interface WorkshopNavItem {
    slug: string;
    navLabel: string;
  }

  interface Props {
    workshops: WorkshopNavItem[];
  }

  let { workshops }: Props = $props();

  let menuOpen = $state(false);
  let workshopsOpen = $state(false);

  function closeMenus() {
    menuOpen = false;
    workshopsOpen = false;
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
            class={['nav-link', isActive('/seminar/') && 'active']}
            href={sitePath('/seminar/')}
            onclick={closeMenus}
          >
            Seminar
          </a>
        </li>
        {#if workshops.length > 0}
          <li class="nav-item dropdown">
            <button
              class="nav-link"
              type="button"
              aria-expanded={workshopsOpen}
              onclick={() => (workshopsOpen = !workshopsOpen)}
            >
              Workshops <span class="caret" aria-hidden="true"></span>
            </button>
            <div class={['dropdown-menu', workshopsOpen && 'open']}>
              {#each workshops as workshop (workshop.slug)}
                <a
                  class={['dropdown-item', isActive(`/workshops/${workshop.slug}/`) && 'active']}
                  href={sitePath(`/workshops/${workshop.slug}/`)}
                  onclick={closeMenus}
                >
                  {workshop.navLabel}
                </a>
              {/each}
            </div>
          </li>
        {/if}
        <li class="nav-item">
          <a
            class={['nav-link', isActive('/exps/', true) && 'active']}
            href={sitePath('/exps/')}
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

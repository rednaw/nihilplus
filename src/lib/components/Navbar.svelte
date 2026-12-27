<script lang="ts">
  import { page } from '$app/state';
  import { sitePath } from '#lib/site-config.ts';

  let menuOpen = $state(false);
  let openDropdown = $state<'workshops' | 'experiments' | null>(null);

  function closeMenus() {
    menuOpen = false;
    openDropdown = null;
  }

  function toggleDropdown(name: 'workshops' | 'experiments') {
    openDropdown = openDropdown === name ? null : name;
  }

  function isActive(route: string): boolean {
    const current = page.url.pathname;
    const target = sitePath(route);
    return current === target || current === `${target}/`;
  }
</script>

<nav class="navbar" id="mainNav" aria-label="Main navigation">
  <div class="navbar-inner">
    <a class="navbar-brand" href={sitePath('/')} onclick={closeMenus}>&#x2205; NihiL</a>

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
            Results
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
        <li class="nav-item dropdown">
          <button
            class="nav-link"
            type="button"
            aria-expanded={openDropdown === 'workshops'}
            onclick={() => toggleDropdown('workshops')}
          >
            Workshops <span class="caret" aria-hidden="true"></span>
          </button>
          <div class={['dropdown-menu', openDropdown === 'workshops' && 'open']}>
            <a
              class={['dropdown-item', isActive('/workshops/nihil/') && 'active']}
              href={sitePath('/workshops/nihil/')}
              onclick={closeMenus}
            >
              Nihil workshop
            </a>
            <a
              class={['dropdown-item', isActive('/workshops/meets-ai/') && 'active']}
              href={sitePath('/workshops/meets-ai/')}
              onclick={closeMenus}
            >
              Nihil meets AI
            </a>
          </div>
        </li>
        <li class="nav-item dropdown">
          <button
            class="nav-link"
            type="button"
            aria-expanded={openDropdown === 'experiments'}
            onclick={() => toggleDropdown('experiments')}
          >
            Experiments <span class="caret" aria-hidden="true"></span>
          </button>
          <div class={['dropdown-menu', openDropdown === 'experiments' && 'open']}>
            <a
              class={['dropdown-item', isActive('/exps/') && 'active']}
              href={sitePath('/exps/')}
              onclick={closeMenus}
            >
              All Experiments
            </a>
            <div class="dropdown-divider"></div>
            <a
              class={['dropdown-item', isActive('/eeg/') && 'active']}
              href={sitePath('/eeg/')}
              onclick={closeMenus}
            >
              EEG Experiment
            </a>
            <a
              class={['dropdown-item', isActive('/kinderen/') && 'active']}
              href={sitePath('/kinderen/')}
              onclick={closeMenus}
            >
              Zero Acquisition
            </a>
          </div>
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

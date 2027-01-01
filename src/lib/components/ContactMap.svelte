<script lang="ts">
  import { ILLC_MAP } from '#lib/contact-map.ts';
  import { assetPath } from '#lib/site-config.ts';
  import type { Map as LeafletMap } from 'leaflet';

  let mapEl: HTMLDivElement | undefined = $state();
  let ready = $state(false);

  const imageSrc = assetPath(ILLC_MAP.image);
  const alt = 'Map of Science Park in Amsterdam with the ILLC marked at Science Park 107';
  const attribution = '© OpenStreetMap';

  $effect(() => {
    const el = mapEl;
    if (!el) return;

    let map: LeafletMap | undefined;
    let cancelled = false;
    const stop: Array<() => void> = [];

    void (async () => {
      const leaflet = await import('leaflet');
      await import('leaflet/dist/leaflet.css');
      const L = leaflet.default ?? leaflet;
      if (cancelled || !mapEl) return;

      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const center: [number, number] = [ILLC_MAP.lat, ILLC_MAP.lon];

      map = L.map(el, {
        center,
        zoom: ILLC_MAP.zoom,
        minZoom: ILLC_MAP.minZoom,
        maxZoom: ILLC_MAP.maxZoom,
        scrollWheelZoom: false,
        zoomAnimation: !calm,
        fadeAnimation: !calm,
        markerZoomAnimation: !calm
      });
      map.attributionControl.setPrefix(false);

      const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: `<a href="https://www.openstreetmap.org/copyright" title="${attribution}">${attribution}</a>`,
        detectRetina: true,
        maxZoom: ILLC_MAP.tileMaxZoom,
        maxNativeZoom: ILLC_MAP.tileMaxZoom
      });

      let tilesOk = 0;
      tiles.on('tileload', () => {
        tilesOk += 1;
      });
      tiles.on('load', () => {
        if (cancelled || tilesOk === 0) return;
        ready = true;
        requestAnimationFrame(() => {
          if (cancelled || !map) return;
          map.invalidateSize();
        });
      });
      tiles.addTo(map);

      L.marker(center, {
        title: 'ILLC, Science Park 107',
        alt: 'ILLC, Science Park 107',
        icon: L.divIcon({
          className: 'contact-pin',
          iconSize: [28, 40],
          iconAnchor: [14, 40],
          html: '<span class="contact-pin-mark" aria-hidden="true"><span class="contact-pin-dot"></span></span>'
        })
      }).addTo(map);

      map.on('focus', () => map?.scrollWheelZoom.enable());
      map.on('blur', () => map?.scrollWheelZoom.disable());

      const container = map.getContainer();
      container.tabIndex = 0;

      if (coarse) {
        map.dragging.disable();
        function onTouch(e: TouchEvent) {
          if (!map) return;
          if (e.touches.length >= 2) map.dragging.enable();
          else map.dragging.disable();
        }
        container.addEventListener('touchstart', onTouch, { passive: true });
        container.addEventListener('touchend', onTouch);
        container.addEventListener('touchcancel', onTouch);
        stop.push(() => {
          container.removeEventListener('touchstart', onTouch);
          container.removeEventListener('touchend', onTouch);
          container.removeEventListener('touchcancel', onTouch);
        });
      }

      map.whenReady(() => {
        if (cancelled || !map) return;
        map.invalidateSize();
      });
    })();

    return () => {
      cancelled = true;
      ready = false;
      for (const off of stop) off();
      map?.remove();
    };
  });
</script>

<div class="contact-map">
  <div class="frame">
    <div class="leaflet" bind:this={mapEl} role="region" aria-label={alt}></div>
    {#if !ready}
      <img
        class="fallback"
        src={imageSrc}
        {alt}
        width={ILLC_MAP.width}
        height={ILLC_MAP.height}
      />
      <a
        class="fallback-credit"
        href="https://www.openstreetmap.org/copyright"
        rel="noopener noreferrer"
        target="_blank">{attribution}</a
      >
    {/if}
  </div>
</div>

<style>
  .contact-map {
    margin-top: 0.5rem;
  }

  .frame {
    position: relative;
    aspect-ratio: 3 / 2;
    overflow: hidden;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
  }

  .leaflet,
  .fallback {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .leaflet {
    z-index: 0;
  }

  .fallback {
    object-fit: cover;
    object-position: center;
    z-index: 2;
  }

  .fallback-credit {
    position: absolute;
    right: 0;
    bottom: 0;
    z-index: 3;
    padding: 0 0.35rem;
    font-size: 0.72rem;
    line-height: 1.4;
    color: inherit;
    background: rgba(255, 255, 255, 0.8);
  }

  :global(.contact-pin) {
    background: none;
    border: none;
  }

  :global(.contact-pin-mark) {
    position: relative;
    display: block;
    width: 1.5rem;
    height: 1.5rem;
    margin: 0.2rem auto 0;
    background: var(--color-link);
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    box-shadow: 0 0.35rem 0.65rem rgba(13, 39, 80, 0.3);
  }

  :global(.contact-pin-dot) {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 0.5rem;
    height: 0.5rem;
    background: #fff;
    border-radius: 50%;
    transform: translate(-50%, -50%);
  }

  :global(.leaflet-container) {
    font-family: inherit;
    background: var(--color-surface);
  }
</style>

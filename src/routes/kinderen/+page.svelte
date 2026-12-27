<script lang="ts">
  import Sponsors from '#lib/components/Sponsors.svelte';
  import { assetPath } from '#lib/site-config.ts';
</script>

<svelte:head>
  <title>Nihil taalontwikkeling onderzoek — Nihil</title>
</svelte:head>

<section class="band title-band">
  <h1>Nihil taalontwikkeling onderzoek</h1>
</section>

<section class="band">
  <div class="split-7-5">
    <div>
      <p class="description"><strong>Doel van het onderzoek</strong></p>
      <p class="description">
        Onderzoek in filosofie en taalkunde toont aan dat mensen verschillende scenario's overwegen
        bij het interpreteren van zinnen. Sommige van deze scenario's zijn moeilijker te bedenken
        dan andere, omdat ze abstracter zijn. Dit experiment is opgezet om te onderzoeken welke
        scenario’s kinderen in acht nemen en hoe dit afhangt van hun rekenkundige kennis. Kinderen
        ontwikkelen hun numerieke vaardigheden geleidelijk; na verloop van tijd leren ze
        abstractere wiskundige concepten. Dit project beoogt vast te stellen of meer abstracte
        wiskundige kennis helpt om meer alternatieve scenario's te bedenken waarin de zin waar is.
      </p>
    </div>
    <div>
      <img
        src={assetPath('assets/images/Peppi.png')}
        alt="Peppi de pop"
        class="rounded-photo"
        style="width: 90%;"
      />
      <p class="description"><strong>Hoi! Ik ben Peppi. Wat is je naam?</strong></p>
    </div>
  </div>
</section>

<section class="band tight-top">
  <p class="description"><strong>Meedoen aan taalontwikkeling onderzoek?</strong></p>
  <p class="description">
    We zijn op zoek naar kinderen van 4-5 jaar die deel willen nemen aan dit experiment. Het
    experiment wordt in het Nederlands uitgevoerd. Kinderen moeten in het Nederlands kunnen
    communiceren om aan dit onderzoek te kunnen deelnemen. De test duurt ongeveer 30 minuten,
    inclusief pauzes. Kinderen ontvangen een klein cadeautje als blijk van waardering voor hun
    deelname.
  </p>
</section>

<section class="band tight-top">
  <div class="split-7-5">
    <div>
      <p class="description">
        Het onderzoek bestaat uit verschillende speelse taken die de vaardigheden van kinderen
        testen om te tellen en getallen te ordenen, evenals hun begrip van numerieke uitdrukkingen
        (minder dan) en disjunctie (of). Eerst maakt de onderzoeker goed contact met een kind.
        Vervolgens gaat het kind interactie aan met een pop en speelt een spelletje. Het kind
        krijgt kaarten met fruit afgebeeld en mag daaruit de kaarten kiezen die de pop het leukst
        vindt. De onderzoeker registreert de antwoorden van het kind in de spreadsheet.
      </p>
      <p class="description">
        Vindt u dit onderzoek interessant? Bent u ouder of leerkracht? Neem dan contact op voor
        meer informatie met Sonia Ramotowska: s.ramotowska[at]uva.nl
      </p>
    </div>
    <div>
      <img
        src={assetPath('assets/images/min_applesF.png')}
        alt="Voorbeeld speelkaart met fruit"
        class="rounded-photo"
        style="width: 80%;"
      />
      <p class="description">Voorbeeld speelkaart</p>
    </div>
  </div>
</section>

<section class="band">
  <hr class="thick-hr" />
  <h3>Contact</h3>
  <p class="description">Voor contact en vragen: Sonia Ramotowska: s.ramotowska[at]uva.nl</p>
  <hr class="thick-hr" />
  <Sponsors variant="research" />
</section>

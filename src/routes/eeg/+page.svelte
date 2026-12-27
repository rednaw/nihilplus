<script lang="ts">
  import Sponsors from '#lib/components/Sponsors.svelte';
  import { assetPath } from '#lib/site-config.ts';
</script>

<svelte:head>
  <title>Nihil hersenonderzoek — Nihil</title>
</svelte:head>

<section class="band title-band">
  <h1>Nihil hersenonderzoek</h1>
</section>

<section class="band">
  <div class="split-7-5">
    <div>
      <p class="description"><strong>Doel van het onderzoek</strong></p>
      <p class="description">
        Uit onderzoek in de psychologie en de taalkunde blijkt dat mensen bij het interpreteren van
        zinnen rekening houden met verschillende scenario's. In dit experiment willen we meerdere
        hypothesen testen over welke scenario’s ze in overweging nemen als ze bepaalde zinnen
        interpreteren en hoe de hersenen op deze scenario’s reageren.
      </p>
    </div>
    <div>
      <img
        src={assetPath('assets/images/eeg_pic.jpg')}
        alt="EEG experiment"
        class="rounded-photo"
        style="width: 100%;"
      />
    </div>
  </div>
</section>

<section class="band tight-top">
  <div class="split-7-5">
    <div>
      <p class="description"><strong>Meedoen aan hersenonderzoek?</strong></p>
      <p class="description">
        Lijkt het jou leuk om mee te doen als deelnemer voor dit onderzoek? Meld je dan hieronder
        aan.
      </p>
      <p class="description">
        Het experiment zal ongeveer 3 uur duren (inclusief voorbereiding) en vindt plaats in het
        centrum van Amsterdam. Tijdens het onderzoek wordt met electroden de activiteit van je
        hersenen gemeten, terwijl je zinnen leest en vragen beantwoordt. Tegelijkertijd worden ook
        je oogbewegingen gemeten.
      </p>
      <p class="description">
        <strong>Bij afronding van het onderzoek ontvang je een vergoeding van 30 euro.</strong>
      </p>
      <p class="description">
        Met het formulier hieronder kun je je aanmelden voor het onderzoek.
      </p>
    </div>

    <div>
      <p class="description"><strong>Wanneer:</strong> october en november 2024</p>
      <p class="description">
        <strong>Waar:</strong> Bushuis, F0.21 (Speechlab), Kloveniersburgwal 48, 1012 CX Amsterdam
      </p>
      <iframe
        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2435.9770278141564!2d4.895480676183117!3d52.37083654726308!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x47c609bf26a5d7a7%3A0xbc2cc49beec099ae!2sBushuis%20-%20Oost-Indisch%20Huis!5e0!3m2!1sen!2snl!4v1714741798451!5m2!1sen!2snl"
        title="Locatie Bushuis, Amsterdam"
        class="embed-frame"
        height="260"
        allowfullscreen
        loading="lazy"
        referrerpolicy="no-referrer-when-downgrade"
      ></iframe>
    </div>
  </div>
</section>

<section class="band tight-vertical">
  <div class="split-7-5">
    <div>
      <p class="description"><strong>Meld je aan om mee te doen!</strong></p>
      <iframe
        src="https://uva.fra1.qualtrics.com/jfe/form/SV_4YoQgy8YQq7Atka"
        title="Registration"
        class="embed-frame"
        height="800"
      ></iframe>
    </div>

    <div>
      <p class="description"><strong>EISEN VOOR DEELNEMERS</strong></p>
      <p class="description">
        Om mee te kunnen doen moet je aan een aantal eisen voldoen, bijvoorbeeld meerderjarig zijn
        en vloeiend Nederlands spreken (zie het formulier voor een volledige lijst). Als je niet
        aan al de eisen voldoet kun je helaas niet meedoen aan dit onderzoek, omdat dit de
        resultaten van de studie kan beïnvloeden.
      </p>
      <p class="description">
        <strong>Verdere informatie</strong> Tijdens het onderzoek krijg je een kapje op je hoofd
        met 64 electroden. Deze electroden meten de electrische activiteit van de hersenen, hier
        voel je niks van en het is niet schadelijk. Tijdens het experiment wordt er gel in je haar
        gedaan die na afloop gemakkelijk ter plekke uitgespoeld kan worden.
      </p>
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

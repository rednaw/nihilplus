<script lang="ts">
  import { SITE_TITLE } from '#lib/site-config.ts';
</script>

<svelte:head>
  <title>Contact — {SITE_TITLE}</title>
</svelte:head>

<section class="band title-band">
  <h1>Nøthing is Logical</h1>
</section>

<section class="band contact-head-band">
  <h5>For further information please consult:</h5>
</section>

<section class="band contact-band">
  <div class="contact-grid">
    <div>
      <p>
        Maria Aloni<br />
        Associate Professor Logic and Language<br />
        ILLC &amp; Philosophy<br />
        University of Amsterdam<br />
        <em>Email:</em> M.D.Aloni[at]uva[dot]nl
      </p>
      <p>
        <strong>Web</strong>
        <a href="https://www.marialoni.org" target="_blank" rel="noopener noreferrer">
          https://www.marialoni.org
        </a>
      </p>
    </div>

    <div>
      <p>
        <strong>Philosophy</strong><br />
        Oude Turfmarkt 141-143<br />
        1012 GC Amsterdam<br />
        The Netherlands<br />
        <em>Room:</em> 2.12 (OTM 143)<br />
        <em>Tel:</em> +31 20 5252189
      </p>
    </div>

    <div>
      <p>
        <strong>ILLC</strong><br />
        Science Park 107<br />
        1098 XG Amsterdam<br />
        The Netherlands<br />
        <em>Room:</em> F1.05<br />
        <em>Tel:</em> +31 20 5254537
      </p>
    </div>
  </div>
</section>

<section class="band">
  <h3>Mailing list:</h3>
  <div class="btn-group">
    <a
      class="btn-light"
      href="mailto:s.b.knudstorp@uva.nl?subject=Subscribe%20to%20the%20mailing%20list.&body=I%20would%20like%20to%20subscribe%20to%20the%20mailing%20list%20of%20the%20NihiL%20Seminar."
    >
      Subscribe
    </a>
    <a
      class="btn-light"
      href="mailto:s.b.knudstorp@uva.nl?subject=Unsubscribe%20the%20mailing%20list.&body=I%20would%20like%20to%20unsubscribe%20the%20mailing%20list%20of%20the%20NihiL%20Seminar."
    >
      Unsubscribe
    </a>
  </div>
</section>

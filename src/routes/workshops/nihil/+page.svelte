<script lang="ts">
  import Sponsors from '#lib/components/Sponsors.svelte';
  import { assetPath } from '#lib/site-config.ts';

  type DayKey = 'wed' | 'thu' | 'fri';
  let activeDay = $state<DayKey>('wed');
</script>

<svelte:head>
  <title>The NihiL Workshop — Nihil</title>
</svelte:head>

<section class="band title-band">
  <h1>The NihiL Workshop</h1>
</section>

<section class="band">
  <h3>When &amp; Where</h3>
  <p class="description"><strong>31 January - 2 February 2024</strong></p>
  <p class="description">
    Room 0.01,
    <a
      href="https://www.google.com/maps/place/Bushuis+-+Oost-Indisch+Huis/@52.3708333,4.8980556,17z/data=!3m1!4b1!4m6!3m5!1s0x47c609bf26a5d7a7:0xbc2cc49beec099ae!8m2!3d52.3708333!4d4.8980556!16s%2Fm%2F05m_640?entry=ttu"
      target="_blank"
      rel="noopener noreferrer"
    >
      Bushuis
    </a>, Kloveniersburgwal 48, Amsterdam
  </p>
  <p class="description">
    Zoom link:
    <a href="https://uva-live.zoom.us/j/87618965843" target="_blank" rel="noopener noreferrer">
      https://uva-live.zoom.us/j/87618965843
    </a>
  </p>
  <p class="description">
    The workshop dinner will be held at
    <a href="https://www.indrapura.nl/" target="_blank" rel="noopener noreferrer">Indrapura</a>
  </p>

  <hr />
  <h3>Description</h3>
  <p class="description">
    The goal of the workshop is to bring together linguists, philosophers, logicians, and cognitive
    scientists who share an interest in the interfaces between (non-classical) logic, language and
    cognition.
  </p>

  <hr />
  <h3>Registration</h3>
  <p class="description" id="schedule">
    Registration is not required, but to ensure a smooth organization of the workshop, please
    <a
      href="https://docs.google.com/forms/d/e/1FAIpQLSdzCoXc5gkHzcyU2oS12tp4CUS36e1WUdep2r2Pf-9kMDmAIA/viewform?embedded=true"
      target="_blank"
      rel="noopener noreferrer"
    >
      register here!
    </a>
    If you plan to attend online, please register to receive the zoom link.
  </p>
</section>

<section class="band tight-vertical">
  <h3><strong>Workshop schedule:</strong></h3>
  <div class="day-tabs" role="tablist" aria-label="Workshop days">
    <button
      class={['btn-light', 'btn-day', activeDay === 'wed' && 'active']}
      type="button"
      role="tab"
      aria-selected={activeDay === 'wed'}
      onclick={() => (activeDay = 'wed')}
    >
      <span class="day-full">Wednesday</span>
      <span class="day-short">WED</span>
    </button>
    <button
      class={['btn-light', 'btn-day', activeDay === 'thu' && 'active']}
      type="button"
      role="tab"
      aria-selected={activeDay === 'thu'}
      onclick={() => (activeDay = 'thu')}
    >
      <span class="day-full">Thursday</span>
      <span class="day-short">THU</span>
    </button>
    <button
      class={['btn-light', 'btn-day', activeDay === 'fri' && 'active']}
      type="button"
      role="tab"
      aria-selected={activeDay === 'fri'}
      onclick={() => (activeDay = 'fri')}
    >
      <span class="day-full">Friday</span>
      <span class="day-short">FRI</span>
    </button>
  </div>
  <hr />

  {#if activeDay === 'wed'}
    <div role="tabpanel">
      <h3>Wednesday 31.01.2024</h3>
      <table class="schedule-table">
        <tbody>
          <tr class="break-tr">
            <th scope="row">10.00-10.30</th>
            <td>Welcome and coffee</td>
          </tr>
          <tr>
            <th scope="row"><strong>Session 1</strong></th>
            <td>Chair: Maria Aloni</td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">10.30-11.30</th>
            <td>
              <strong>Andreea Nicolae</strong> (ZAS Berlin)<br />
              <em>Varieties of disjunctions</em>
            </td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">11.40-12.40</th>
            <td>
              <strong>Yasutada Sudo</strong> (UCL)<br />
              <em>Empty restrictors are neglected for redundancy avoidance</em>
            </td>
          </tr>
          <tr class="break-tr">
            <th scope="row">12.45</th>
            <td>Lunch break</td>
          </tr>
          <tr>
            <th scope="row"><strong>Session 2</strong></th>
            <td>Chair: Tomasz Klochowicz</td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">14.00-15.30</th>
            <td>
              <strong>Marco Degano</strong> &amp; <strong>Sonia Ramotowska</strong><br />
              <em>Ignorance and distributive inferences of disjunction</em>
            </td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">15.45-17.15</th>
            <td>
              <strong>Oliver Bott</strong> (Bielefeld) &amp;
              <strong>Fabian Schlotterbeck</strong> (Tübingen)<br />
              <em>Variation in the processing of zero-models?</em>
            </td>
          </tr>
          <tr>
            <th scope="row"><strong>Discussion</strong></th>
            <td>Chair: Sonia Ramotowska</td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">17.30-18.00</th>
            <td>Experimenting with Zero-models</td>
          </tr>
          <tr class="break-tr">
            <th scope="row">18.30</th>
            <td>
              Workshop dinner at
              <a href="https://www.indrapura.nl/" target="_blank" rel="noopener noreferrer">
                Indrapura
              </a>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  {:else if activeDay === 'thu'}
    <div role="tabpanel">
      <h3>Thursday 01.02.2024</h3>
      <table class="schedule-table">
        <tbody>
          <tr>
            <th scope="row">Session 1</th>
            <td>Chair: Sonia Ramotowska</td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">09.30-10.30</th>
            <td>
              <strong>Bart Geurts</strong> (Nijmegen)<br />
              <em>The logic of common ground</em>
            </td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">10.40-11.40</th>
            <td>
              <strong>Salvador Mascarenhas</strong> (ENS Paris)<br />
              <em>Questions in language and thought</em>
            </td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">11.50-12.50</th>
            <td>
              <strong>Tomasz Klochowicz</strong><br />
              <em>
                <a
                  href={assetPath('assets/slides/nihil_klochowicz.pdf')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Free Choice Questions
                </a>
              </em>
            </td>
          </tr>
          <tr class="break-tr">
            <th scope="row">12.50</th>
            <td>Lunch break</td>
          </tr>
          <tr>
            <th scope="row"><strong>Session 2</strong></th>
            <td>Chair: Aleksi Anttila</td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">14.00-15.00</th>
            <td>
              <strong>Søren Brinck Knudstorp</strong><br />
              <em>The Decidable and the Undecidable. A Survey of Recent Results</em>
            </td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">15.10-16.10</th>
            <td>
              <strong>Hannes Leitgeb</strong> (Münich)<br />
              <em>The Logic of Theoretical Reasons. An Axiomatic Account</em>
            </td>
          </tr>
          <tr class="break-tr">
            <th scope="row"><strong>16.10</strong></th>
            <td>Break</td>
          </tr>
          <tr>
            <th scope="row">17.00-19.00</th>
            <td>
              <a
                href="https://projects.illc.uva.nl/inquisitivesemantics/workshops/2023-groenendijk-memorial.html"
                target="_blank"
                rel="noopener noreferrer"
              >
                Jeroen Groenendijk Memorial
              </a>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  {:else}
    <div role="tabpanel">
      <h3>Friday 02.02.2024</h3>
      <table class="schedule-table">
        <tbody>
          <tr>
            <th scope="row"><strong>Session 1</strong></th>
            <td>Chair: Søren Brinck Knudstorp</td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">09.30-10.30</th>
            <td>
              <strong>Marianna Girlando</strong> (ILLC)<br />
              <em>
                <a
                  href={assetPath('assets/slides/nihil_girlando.pdf')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Beyond sequent calculus: proof systems for conditional logics
                </a>
              </em>
            </td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">10.40-11.40</th>
            <td>
              <strong>Aleksi Anttila</strong><br />
              <em>Bilateral State-based Modal Logic: expressive power and axiomatizations</em>
            </td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">11.50-12.50</th>
            <td>
              <strong>Fan Yang</strong> (Utrecht)<br />
              <em>
                <a
                  href={assetPath('assets/slides/nihil_fan.pdf')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Team-based logics around BSML
                </a>
              </em>
            </td>
          </tr>
          <tr class="break-tr">
            <th scope="row">12.50</th>
            <td>Lunch break</td>
          </tr>
          <tr>
            <th scope="row"><strong>Session 2</strong></th>
            <td>Chair: Marco Degano</td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">14.00-15.00</th>
            <td>
              <strong>Jialiang Yan</strong> (Tsinghua)<br />
              <em>Reasoning on Desire</em>
            </td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">15.10-16.10</th>
            <td>
              <strong>Larry Moss</strong> (Indiana)<br />
              <em>Semantic Foundations of Polarity Tagging</em>
            </td>
          </tr>
          <tr>
            <th scope="row"><strong>Discussion</strong></th>
            <td>Chair: Maria Aloni</td>
          </tr>
          <tr class="talk-tr">
            <th scope="row">16.30-17.00</th>
            <td>Final discussion</td>
          </tr>
        </tbody>
      </table>
    </div>
  {/if}
</section>

<section class="band tight-vertical">
  <p class="description">
    You will find the poster of the event
    <a href={assetPath('assets/pdfs/poster.pdf')} target="_blank" rel="noopener noreferrer">here</a>.
  </p>
</section>

<section class="band">
  <h3>Jeroen Groenendijk Memorial</h3>
  <p class="description">
    On Thursday 1 February from 17.00-19.00 there will be an event commemorating Jeroen
    Groenendijk, who suddenly passed away on the 17th of October 2023. Jeroen has made
    groundbreaking contributions to formal semantics, including inspiring some of the core ideas
    behind the Nihil project. More information on this event will be posted
    <a
      href="https://projects.illc.uva.nl/inquisitivesemantics/workshops/2023-groenendijk-memorial.html"
      target="_blank"
      rel="noopener noreferrer"
    >
      here
    </a>.
  </p>
  <hr />
  <h3>Contact</h3>
  <p class="description">
    For more information please contact <a href="mailto:M.D.Aloni@uva.nl">Maria Aloni</a>.
  </p>
</section>

<section class="band">
  <h3 style="text-align: center;">Sponsors</h3>
  <Sponsors variant="workshop" />
</section>

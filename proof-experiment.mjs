import { visitAt, HANDOVER_HOUR, END_HOUR, SAMPLE_MINUTES } from './prototype/model.js';

// These parameters describe the authored thermal model (prototype/model.js).
const HEAT_CAPACITY = 25;
const STEP_HOURS = SAMPLE_MINUTES / 60;
const SAMPLE_COUNT = Math.round(END_HOUR / STEP_HOURS) + 1;
const DESTINATIONS = {
  algae: 'Primary algae culture',
  clinic: 'Clinic equipment',
  standby: 'Reserve algae culture',
  off: 'Disconnected',
};

const PANELS = ['shoulder', 'back'];
const twoDecimals = value => value.toFixed(2);
const clock = state => `${state.weekday} ${state.value}`;

// The diagram puts each independent circuit in its own socket. These positions
// describe the drawing only; the destination is chosen by visitAt().
function pipePath(panel, destination) {
  const fromY = panel === 'shoulder' ? 52.5 : 157.5;
  if (destination === 'off') return { d: `M 9 ${fromY} H 110`, x: 110, y: fromY };
  const socketCentre = { algae: 35, clinic: 105, standby: 175 }[destination];
  const toY = socketCentre + (panel === 'shoulder' ? -8 : 8);
  const turnX = panel === 'shoulder' ? 132 : 180;
  return {
    d: `M 9 ${fromY} H ${turnX - 45} C ${turnX} ${fromY}, ${turnX} ${toY}, ${turnX + 45} ${toY} H 311`,
    x: 311,
    y: toY,
  };
}

function pipeMarkup(panel, fromY) {
  return `<g class="crs-pipe crs-pipe-${panel}" data-pipe="${panel}">
    <path class="crs-pipe-shadow" vector-effect="non-scaling-stroke"></path>
    <path class="crs-pipe-body" vector-effect="non-scaling-stroke"></path>
    <path class="crs-pipe-light" vector-effect="non-scaling-stroke"></path>
    <circle class="crs-origin" cx="9" cy="${fromY}" r="5" vector-effect="non-scaling-stroke"></circle>
    <circle class="crs-endpoint" r="5" vector-effect="non-scaling-stroke"></circle>
  </g>`;
}

class ClinicRoutingStudy extends HTMLElement {
  connectedCallback() {
    if (this.firstElementChild) return;
    this.innerHTML = `
      <div class="crs-board">
        <div class="crs-bench">
          <figure class="crs-hardware">
            <img src="./assets/exchange-independent-loops.webp" width="737" height="533" loading="lazy" decoding="async" alt="3D detail of the algae tank, separate coils, fittings and temperature gauges">
            <figcaption>Algae bay and independent circuit fittings. Digital model.</figcaption>
          </figure>
          <section class="crs-junction" aria-label="Working circuit diagram">
            <header class="crs-junction-head">
              <div>
                <h3>Cooling connection</h3>
                <output for="crs-time" data-crs="date">Friday 15:00</output>
              </div>
              <fieldset class="crs-weather">
                <legend>Weather</legend>
                <div class="crs-weather-options">
                  <label><input type="radio" name="crs-weather" value="sun" checked><span>Clear</span></label>
                  <label><input type="radio" name="crs-weather" value="cloud"><span>Overcast</span></label>
                </div>
              </fieldset>
            </header>
            <div class="crs-schematic" role="img" aria-label="Independent garment circuits to the primary algae culture, clinic equipment or reserve culture">
              <div class="crs-origins" aria-hidden="true">
                <div class="crs-source crs-source-shoulder"><span>Shoulder</span><small data-crs="shoulderHeat">2 Wh</small></div>
                <div class="crs-source crs-source-back"><span>Back</span><small data-crs="backHeat">3 Wh</small></div>
              </div>
              <svg class="crs-linework" viewBox="0 0 320 210" preserveAspectRatio="none" aria-hidden="true">
                ${pipeMarkup('shoulder', 52.5)}
                ${pipeMarkup('back', 157.5)}
              </svg>
              <div class="crs-sockets" aria-hidden="true">
                <div class="crs-socket" data-socket="algae">Primary algae</div>
                <div class="crs-socket" data-socket="clinic">Clinic equipment</div>
                <div class="crs-socket" data-socket="standby">Reserve algae</div>
              </div>
            </div>
            <dl class="crs-assignments" aria-label="Selected destinations">
              <div class="crs-assignment crs-assignment-shoulder" data-panel="shoulder"><dt>Shoulder</dt><dd data-crs="shoulderDestination">Primary algae culture</dd></div>
              <div class="crs-assignment crs-assignment-back" data-panel="back"><dt>Back</dt><dd data-crs="backDestination">Clinic equipment</dd></div>
            </dl>
            <p class="crs-status" aria-live="polite" aria-atomic="true" data-crs="message"></p>
          </section>
        </div>
        <div class="crs-log">
          <div class="crs-log-heading">
            <h3>Lin’s stay</h3>
            <button type="button" data-handover>Return to Friday, 15:00</button>
          </div>
          <div class="crs-time">
            <label for="crs-time" class="crs-visually-hidden">Time in the stay</label>
            <input id="crs-time" type="range" min="0" max="${END_HOUR}" step="${STEP_HOURS}" value="${HANDOVER_HOUR}">
          </div>
          <div class="crs-history" role="img" aria-label="Shoulder and back routes across the 30-minute simulation intervals">
            <span class="crs-row-label">Shoulder</span><div class="crs-track crs-track-shoulder" data-track="shoulder" aria-hidden="true"></div>
            <span class="crs-row-label">Back</span><div class="crs-track crs-track-back" data-track="back" aria-hidden="true"></div>
            <div class="crs-track-scale" aria-hidden="true"><span>Thu 09:00</span><span>Fri 00:00</span><span>Sat 00:00</span><span>Sat 18:00</span></div>
          </div>
          <div class="crs-legend" aria-label="Timeline legend"><span><i class="crs-key-algae"></i>Primary culture</span><span><i class="crs-key-clinic"></i>Clinic equipment</span><span><i class="crs-key-standby"></i>Reserve culture</span><span><i class="crs-key-off"></i>Disconnected</span></div>
        </div>
      </div>
      <section class="crs-sheet" aria-label="Heat budget calculation">
        <div class="crs-calculation">
          <h3>Heat budget, next ${SAMPLE_MINUTES} minutes</h3>
          <dl class="crs-parameters">
            <div><dt>Water temperature</dt><dd data-crs="temperature">23.50 °C</dd></div>
            <div><dt>Temperature limit</dt><dd data-crs="limit">24.00 °C</dd></div>
            <div><dt>Expected net heat gain</dt><dd data-crs="gain">10.00 Wh</dd></div>
            <div><dt>Assumed heat capacity</dt><dd>${HEAT_CAPACITY} Wh/K</dd></div>
          </dl>
          <p class="crs-budget"><span>Available to the primary culture</span><strong><span data-crs="capacity">2.50</span> Wh</strong></p>
          <p class="crs-formula">Assumed heat capacity × temperature headroom − net heat gain, with a minimum of zero.</p>
        </div>
        <div class="crs-candidates">
          <h3>Which load fits?</h3>
          <div class="crs-budget-scale" aria-hidden="true"><span>0</span><span data-crs="scaleMax">5 Wh</span></div>
          <ol class="crs-options" aria-label="Candidate loads in selection order"></ol>
          <p class="crs-option-note">The marker shows the available capacity. The model takes the first load that fits, in the order shown.</p>
        </div>
        <footer class="crs-footer"><p>Simulated heat data only. Lin wakes on Saturday at 18:00 in both scenarios.</p><a href="./assets/routing-scenarios.csv" download>Download simulation data (CSV)</a></footer>
      </section>
    `;

    this.scrubber = this.querySelector('#crs-time');
    this.options = this.querySelector('.crs-options');
    this.history = this.querySelector('.crs-history');
    this.weather = 'sun';
    this.makeOptions();
    this.updateHistory();
    this.update();

    this.scrubber.addEventListener('input', () => this.update());
    this.querySelector('[data-handover]').addEventListener('click', () => {
      this.scrubber.value = HANDOVER_HOUR;
      this.update();
    });
    this.querySelector('.crs-weather').addEventListener('change', event => {
      if (!event.target.matches('input[type="radio"]')) return;
      this.weather = event.target.value;
      this.updateHistory();
      this.update();
    });
  }

  makeOptions() {
    const candidates = visitAt(HANDOVER_HOUR).routes;
    for (const route of candidates) {
      const row = document.createElement('li');
      row.className = 'crs-option';
      row.innerHTML = `<span class="crs-option-name">${route.name}</span><span class="crs-option-bar" aria-hidden="true"><span class="crs-option-fill"></span><span class="crs-budget-marker"></span></span><span class="crs-option-load">${route.heat} Wh</span><span class="crs-option-status"></span>`;
      this.options.append(row);
    }
  }

  updateHistory() {
    const samples = Array.from({ length: SAMPLE_COUNT }, (_, index) => visitAt(index * STEP_HOURS, this.weather));
    for (const panel of PANELS) {
      const track = this.querySelector(`[data-track="${panel}"]`);
      track.replaceChildren();
      const fragment = document.createDocumentFragment();
      for (const sample of samples) {
        const mark = document.createElement('span');
        mark.dataset.destination = sample[`${panel}Destination`];
        fragment.append(mark);
      }
      const cursor = document.createElement('i');
      cursor.className = 'crs-history-cursor';
      fragment.append(cursor);
      track.append(fragment);
      track.style.setProperty('--crs-sample-count', SAMPLE_COUNT);
    }
  }

  drawCircuits(state) {
    const destinations = [state.shoulderDestination, state.backDestination];
    for (const [index, panel] of PANELS.entries()) {
      const destination = destinations[index];
      const pipe = this.querySelector(`[data-pipe="${panel}"]`);
      const path = pipePath(panel, destination);
      for (const line of pipe.querySelectorAll('path')) line.setAttribute('d', path.d);
      const endpoint = pipe.querySelector('.crs-endpoint');
      endpoint.setAttribute('cx', path.x);
      endpoint.setAttribute('cy', path.y);
      pipe.dataset.destination = destination;
      this.querySelector(`[data-panel="${panel}"]`).dataset.destination = destination;
    }
    for (const socket of this.querySelectorAll('[data-socket]')) {
      socket.dataset.connected = String(destinations.includes(socket.dataset.socket));
    }
    this.querySelector('.crs-schematic').setAttribute('aria-label', `Shoulder: ${DESTINATIONS[destinations[0]]}. Back: ${DESTINATIONS[destinations[1]]}.`);
  }

  update() {
    const state = visitAt(Number(this.scrubber.value), this.weather);
    const written = {
      date: clock(state),
      temperature: `${twoDecimals(state.tankTemperature)} °C`,
      limit: `${twoDecimals(state.upperTemperature)} °C`,
      gain: `${twoDecimals(state.environmentalGain)} Wh`,
      capacity: twoDecimals(state.headroom),
      shoulderHeat: `${state.shoulderHeat} Wh`,
      backHeat: `${state.backHeat} Wh`,
      shoulderDestination: DESTINATIONS[state.shoulderDestination],
      backDestination: DESTINATIONS[state.backDestination],
    };
    const scaleMax = Math.max(...state.routes.map(route => route.heat), Math.ceil(state.headroom));
    written.scaleMax = `${scaleMax} Wh`;
    for (const [field, value] of Object.entries(written)) this.querySelector(`[data-crs="${field}"]`).textContent = value;
    this.scrubber.setAttribute('aria-valuetext', clock(state));

    const rows = this.options.children;
    state.routes.forEach((route, index) => {
      const row = rows[index];
      const selected = state.active && route.name === state.route.name;
      row.dataset.selected = String(selected);
      row.dataset.fits = String(route.fits);
      row.style.setProperty('--crs-load', `${100 * route.heat / scaleMax}%`);
      row.style.setProperty('--crs-headroom', `${100 * state.headroom / scaleMax}%`);
      row.querySelector('.crs-option-status').textContent = selected ? 'Selected' : route.fits ? 'Fits' : 'Over budget';
    });
    this.drawCircuits(state);

    const message = this.querySelector('[data-crs="message"]');
    if (state.isFitting) message.textContent = 'Lin is being fitted. Both connections are still off.';
    else if (state.phase === 'return') message.textContent = 'Lin wakes at the agreed time. Both circuits are disconnected.';
    else if (state.standby) message.textContent = `The primary tank has room for ${twoDecimals(state.headroom)} Wh. The shoulder goes to the reserve culture and the back to clinic equipment.`;
    else if (state.route.shoulder && state.route.back) message.textContent = `The primary tank has room for ${twoDecimals(state.headroom)} Wh. Both loads fit.`;
    else if (state.route.shoulder) message.textContent = `The primary tank has room for ${twoDecimals(state.headroom)} Wh. The shoulder stays with the algae. A nurse confirms the back circuit's move to clinic equipment.`;
    else message.textContent = `The primary tank has room for ${twoDecimals(state.headroom)} Wh. The back stays with the algae. The shoulder goes to clinic equipment.`;

    const position = 100 * state.elapsed / END_HOUR;
    this.history.style.setProperty('--crs-position', `${position}%`);
    this.history.setAttribute('aria-label', `${state.weekday} ${state.value}. Shoulder: ${DESTINATIONS[state.shoulderDestination]}. Back: ${DESTINATIONS[state.backDestination]}. ${this.weather === 'cloud' ? 'Overcast' : 'Clear'} synthetic route trace.`);
  }
}

customElements.define('clinic-routing-study', ClinicRoutingStudy);

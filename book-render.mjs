import { sourceSlides } from './source-slides.mjs';
import { media, photographyReferences } from './media.mjs?v=19';
import { PRESETS, visitAt } from './prototype/model.js';

export const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

const sun = visitAt(PRESETS.handover, 'sun');
const cloud = visitAt(PRESETS.handover, 'cloud');
const short = id => sourceSlides[id].blocks.find(block => block.role === 'title')?.text.trim();

export function slideTitle(id) {
  return short(id).replaceAll('\n', ' ');
}

function photo(item, variant = '') {
  if (!item) return '';
  return `<figure class="photograph ${variant}"><img src="${escape(item.src)}" alt="${escape(item.alt)}" decoding="async" draggable="false"></figure>`;
}

function pairedExposure(first, second, scene) {
  return `<div class="paired-exposure ${scene}" ${second ? 'data-replay' : ''}>
    ${photo(first, 'exposure-first')}${photo(second, 'exposure-second')}
  </div>`;
}

function liveView(frame, description, type = '') {
  if (!/^https?:$/.test(location.protocol) || matchMedia('(prefers-reduced-motion: reduce)').matches) return '';
  return `<iframe class="scene-window ${type}" src="./prototype/index.html?frame=${encodeURIComponent(frame)}&clean=1&embed=1&v=silver-wardrobe" title="${escape(description)}" tabindex="-1" aria-hidden="true"></iframe>`;
}

function context(id) {
  const lines = sourceSlides[id].lines;
  const used = new Set();
  function text(i, tag = 'p', style = '') {
    if (!lines[i]) throw new Error(`Slide ${id} has no original line ${i}`);
    used.add(i);
    const headingId = tag === 'h1' ? ' id="slide-title"' : '';
    return `<${tag}${headingId} class="original ${style}" data-line="${i}">${escape(lines[i])}</${tag}>`;
  }
  const label = i => text(i, 'h2', 'label');
  const pair = (a, b) => `<section class="caption-group">${label(a)}${text(b)}</section>`;
  const title = (i = 0, kicker) => `<header class="leaf-heading">${kicker == null ? '' : text(kicker, 'p', 'kicker')}${text(i, 'h1')}</header>`;
  return {
    text, label, pair, title, lines, used,
    photo: (i = 0, variant = '') => photo(media[id]?.[i], variant),
  };
}

function cover({ title, text }) {
  return `<div class="entrance-view">
      ${photo({src:'assets/clinic-visit-frontage.webp',alt:'Warren Court, with the Clinic’s glazed heat exchange gallery and pipework above the entrance.'})}
    </div>
    <div class="entrance-sign">
      <div>${title()}${text(1, 'p', 'opening-subtitle')}</div>
      ${text(2, 'p', 'opening-credit')}
    </div>`;
}

function street({ title, text, pair }) {
  return `<div class="street-image">${photo({src:'assets/clinic-reception-push-still.webp',alt:'The reception counter, with copper service gauges, an illuminated root system behind glass and six narrow culture vessels.'})}</div>
    <div class="street-caption">
      <div class="street-atlas-title">${title(1, 0)}${text(6, 'p', 'street-small')}</div>
      <div class="street-atlas-notes">${pair(2, 3)}${pair(4, 5)}</div>
    </div>`;
}

function homes({ title, pair }) {
  return `<div class="inventory-intro">${title()}${pair(7, 8)}</div>
    ${pairedExposure(media['03'][0], media['03'][1], 'inventory-exposure')}
    <div class="exposure-captions">${pair(1, 2)}${pair(3, 4)}${pair(5, 6)}</div>`;
}

function weather({ title, label }) {
  return `<div class="season-window">${pairedExposure(media['04'][0], media['04'][1], 'weather-exposure')}</div>
    <div class="season-notes">${title()}<div class="weather-copy">${label(1)}${label(2)}${label(3)}</div></div>`;
}

function twoWays({ title, photo, pair }) {
  return `<div class="margin-copy">${title()}<div class="side-notes reciprocity-notes">${pair(1, 2)}
      <div class="reciprocity-arrows" role="img" aria-label="Care flows in both directions"><span></span><span></span></div>
      ${pair(3, 4)}</div></div>
    <div class="care-print observation-window">${photo()}${liveView('cover', 'Lin’s dormancy room inside the Clinic')}</div>`;
}

function system({ title, text, label, pair, photo }) {
  return `${title()}<div class="department-section">
    <div class="section-shell">
      <section class="section-intake">${label(1)}${text(4, 'p', 'section-plan')}${text(5)}</section>
      <section class="section-ward">
        <header class="section-ward-sign">${label(2)}</header>
        <div class="section-bays">${media['06'].map((_, i) => `<div class="section-bay">
          ${photo(i, 'section-mechanism')}${pair(6 + i * 2, 7 + i * 2)}
        </div>`).join('')}</div>
      </section>
      <section class="section-wake">${label(3)}${text(12, 'p', 'section-plan')}</section>
    </div>
    <div class="section-plant" role="img" aria-label="Intake coordinates three parallel care activities during dormancy. The kitchen’s preparation leads to the first meal at waking."></div>
    ${text(13, 'p', 'section-caption')}
  </div>`;
}

function booking({ title, text, label, photo }) {
  return `${title()}<div class="booking-spread">
    <div class="room-print">${photo()}${text(14, 'p', 'print-caption')}</div>
    <div class="paper-slips">
      ${text(1, 'p', 'booking-lead')}
      <div class="receipt">
        ${text(2, 'p', 'kicker')}${label(4)}${text(6)}
        <div class="receipt-days">${[8, 9, 10].map(i => text(i, 'span')).join('')}</div>${text(12)}
      </div>
      <div class="receipt waitlist">${text(3, 'p', 'kicker')}${label(5)}${text(7)}
        ${text(11, 'p', 'receipt-clock')}${text(13)}
      </div>
    </div>
  </div>`;
}

function thursday({ title, text, label, photo }) {
  return `<div class="date-window">${photo()}</div>
    <div class="date-ledger">
      <header>${title()}${text(1, 'p', 'date-context')}</header>
      <div class="date-register">
        <section class="date-entry">
          <div class="date-line">${text(5, 'p', 'date-source')}${text(7, 'p', 'date-duration')}</div>
          ${label(2)}
          <div class="date-terms">${text(9)}${text(11, 'strong')}</div>
        </section>
        <section class="date-entry date-entry-open">
          <div class="date-line">${text(6, 'p', 'date-source')}${text(8, 'p', 'date-duration')}</div>
          ${label(3)}
          <div class="date-terms">${text(10)}${text(12, 'strong')}</div>
        </section>
      </div>
      ${text(4, 'p', 'date-booked')}
    </div>`;
}

function diary({ title, text, photo }) {
  return `<div class="diary-room">${photo()}</div>
    <div class="diary-desk-surface" aria-hidden="true"></div>
    <clinic-journal aria-hidden="true"></clinic-journal>
    <div class="diary-volume desk-spread journal-copy">
      <div class="diary-facing-leaf">
        ${title(1, 0)}
        ${text(2, 'p', 'diary-date')}
        ${text(3, 'p', 'diary-ink')}
      </div>
      <blockquote class="diary-writing">${text(4, 'p')}</blockquote>
    </div>`;
}

function checkIn({ title, pair, photo: originalPhoto }) {
  const seam = {src:'assets/intake-silver-weave.webp',alt:'A fitted platinum-silver second-skin garment with a fused neckline, thin conductive seams and a flush green shoulder fitting.'};
  const couplings = {src:'assets/intake-silver-couplings.webp',alt:'Separate green and copper dry-break fittings sit in retaining cups at the intake bench.'};
  return `<section class="intake-visit">
    <article class="intake-copy">
      ${title()}
      <div class="side-notes">${pair(1, 2)}${pair(3, 4)}${pair(5, 6)}</div>
    </article>
    <div class="intake-exhibit">
      <figure class="intake-window" role="img" aria-label="A close-fitting silver second-skin garment on a fitting form. The inspection arm raises a thin side-seam layer while the two dry-break fittings stay capped in separate rests.">
        <clinic-intake-alcove aria-hidden="true"></clinic-intake-alcove>
      </figure>
      <div class="intake-strip">
        ${originalPhoto(2, 'intake-plan')}${originalPhoto(3, 'intake-courtyard')}
        ${photo(seam, 'intake-fitting')}${photo(couplings, 'intake-connectors')}
      </div>
    </div>
  </section>`;
}

function partners({ title, pair, photo }) {
  return `${title()}<div class="partner-spread">
    ${[0, 1, 2].map(i => `<div>${photo(i)}${pair(1 + i * 2, 2 + i * 2)}</div>`).join('')}
  </div>`;
}

function exchange({ title, pair, photo }) {
  return `<div class="culture-copy margin-copy">${title(1, 0)}
    <div class="culture-witness side-notes">${pair(2, 3)}${pair(4, 5)}${pair(6, 7)}</div>
  </div>
  <div class="culture-observation">
    <clinic-exchange aria-hidden="true"></clinic-exchange>
    ${photo(0, 'culture-original')}
  </div>`;
}

function kitchen({ title, pair, text, photo }) {
  return `<div class="pantry-copy">
      ${title(1, 0)}
      <div class="pantry-before">${pair(2, 3)}</div>
      <div class="pantry-feeding">${pair(4, 5)}</div>
      <div class="pantry-serving">${text(6, 'h2', 'label')}</div>
    </div>
    <div class="pantry-window">
      <div class="pantry-stills">${photo(0)}${photo(1)}</div>
      <clinic-kitchen aria-hidden="true"></clinic-kitchen>
    </div>`;
}

function wardFlowSheet() {
  return `<svg class="ward-flow-sheet" viewBox="0 0 556 255" role="img" aria-label="Independent outdoor fresh intake and separate exhaust. Room return air crosses one of two routes, through the living filter in normal operation or through an overhead bypass during maintenance. Both merge into the return-to-room duct. The conceptual exhaust is independent of this loop.">
    <rect class="ward-paper" width="556" height="255"/>
    <path class="ward-envelope" d="M73 188V73H239L338 49H509V188Z M242 73V188"/>
    <path class="ward-construction" d="M76 185H507 M117 176H176M135 168H179V176M123 176V158H134L144 167M370 168H468V184H370Z M391 168V154Q388 147 381 146M392 159Q401 149 407 151M417 168V149Q421 138 430 138M418 156Q411 147 406 147M442 168V155Q444 145 452 144"/>
    <path class="ward-ambient-flow" d="M16 117H106V129 M109 172H16"/>
    <path class="ward-room-flow" d="M193 153V91H262 M503 91V31H146V113"/>
    <path class="ward-root-flow" d="M262 91H299L332 132H390V163H472L503 138V91"/>
    <path class="ward-bypass-flow" d="M262 91L288 67H475L503 91"/>
    <path class="ward-pulse pulse-fresh" d="M16 117H106V129"/>
    <path class="ward-pulse pulse-return" d="M193 153V91H262 M503 91V31H146V113"/>
    <path class="ward-pulse pulse-root" d="M262 91H299L332 132H390V163H472L503 138V91"/>
    <path class="ward-pulse pulse-bypass" d="M262 91L288 67H475L503 91"/>
    <g class="ward-flow-tips">
      <path class="ambient-tip" d="M101 125l5 9 5-9 M20 167l-9 5 9 5"/>
      <path class="room-tip" d="M225 86l9 5-9 5 M335 26l-9 5 9 5 M141 109l5 9 5-9"/>
      <path class="root-tip" d="M385 152l5 9 5-9 M485 158l9-5-1 9"/>
      <path class="bypass-tip" d="M411 62l9 5-9 5"/>
    </g>
    <circle class="ward-damper" cx="262" cy="91" r="5"/>
    <circle class="ward-damper" cx="503" cy="91" r="5"/>
    <g class="ward-tiny-labels">
      <text x="16" y="105">Fresh intake</text><text x="16" y="160">Exhaust</text>
      <text x="157" y="48">Back to room</text><text x="352" y="58">Service bypass</text>
      <text x="113" y="208">Lin’s dormancy room</text><text x="338" y="208">Maintained living filter</text>
    </g>
    <g class="ward-flow-key">
      <path class="ward-ambient-flow" d="M17 232h23"/><text x="47" y="236">Fresh air &amp; exhaust</text>
      <path class="ward-room-flow" d="M207 232h23"/><text x="237" y="236">Room return loop</text>
      <path class="ward-root-flow" d="M355 232h23"/><text x="386" y="236">Filter branch</text>
    </g>
  </svg>`;
}

function roomAir({ title, pair, photo }) {
  return `${title(1, 0)}<div class="air-observation">
      ${photo(0)}${liveView('wardservice', 'The planted living filter, its overhead maintenance bypass and independent outdoor-air supply', 'air-live')}
    </div>
    <div class="air-inspection"><div class="air-notes">${pair(2, 3)}${pair(4, 5)}${pair(6, 7)}</div>
      <figure class="air-flow-figure">${wardFlowSheet()}</figure>
    </div>`;
}

function prescription({ title, text, label }) {
  return `<div class="living-order">
    <clinic-care-order aria-hidden="true"></clinic-care-order>
    <div class="order-caption">
      <div class="order-instructions">
        ${title()}
        <section class="living-order-state">
          ${label(1)}
          <div class="order-route">${text(2)}
            <svg class="order-lanes" viewBox="0 0 90 20" aria-hidden="true">
              <path class="shoulder-track" d="M0 5h87l-6-4"/>
              <path class="back-track" d="M0 15h87l-6 4"/>
            </svg>
            ${text(3)}
          </div>
        </section>
        <section class="living-order-handover">${label(4)}${text(5)}</section>
      </div>
      <section class="living-order-wake">${label(6)}${text(7)}</section>
    </div>
  </div>`;
}

function garment({ title, pair }) {
  return `${title()}<div class="garment-spread">
    <aside>${pair(1, 2)}${pair(3, 4)}</aside>
    <div class="blank-frame garment-view">${pair(5, 6)}</div>
    <div class="blank-frame fitting-view">${pair(7, 8)}</div>
  </div>`;
}

function threeDays({ title, pair, photo }) {
  const animated = /^https?:$/.test(location.protocol) && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shots = ['night', 'sun', 'wake'];
  return `<section class="stay-sequence">
    ${title()}
    <div class="stay-windows">
      ${shots.map((shot, day) => `<div class="stay-exposure stay-exposure-${day + 1}">
        <div class="stay-scene">
          ${photo(day)}
          ${animated ? `<img class="stay-cinema" src="assets/stay-scene-${shot}-v2.webp?v=silver-wardrobe" alt="" decoding="async" draggable="false" aria-hidden="true">` : ''}
        </div>
        ${pair(1 + day * 2, 2 + day * 2)}
      </div>`).join('')}
    </div>
  </section>`;
}

function thermal({ title, text, photo }) {
  const maximum = sun.shoulderHeat + sun.backHeat;
  const heat = [sun.shoulderHeat, sun.backHeat, maximum];
  const limit = 100 - sun.headroom / maximum * 100;
  return `${photo(0, 'thermal-room')}${title()}<div class="thermal-layout">
    <section class="thermal-plate thermal-instrument">
      <div class="thermal-head">${text(1, 'p', 'kicker')}${text(2)}</div>
      <div class="thermal-chart" style="--tank-reference:${limit}%;--shoulder-share:${sun.shoulderHeat / maximum * 100}%">
        <div class="thermal-samples">
          ${heat.map((value, i) => `<div class="thermal-sample" data-fluid="${['shoulders','back','combined'][i]}" style="--charge:${value / maximum * 100}%">
            <span class="thermal-vial" aria-hidden="true">
              <span class="thermal-sight"><span class="thermal-fluid"></span></span>
            </span>
            <div class="thermal-reading">${text(4 + i * 2, 'strong')}${text(5 + i * 2, 'span')}</div>
          </div>`).join('')}
        </div>
        <div class="thermal-calibration"><div class="thermal-limiter">${text(3, 'strong')}</div></div>
      </div>
      <div class="thermal-foot">${text(13, 'p')}</div>
    </section>
    <aside class="routing-note">${text(10)}${text(11)}${text(12, 'p', 'nurse-note')}</aside>
  </div>`;
}

// The paths are projected from the physical back-line geometry in the two matched renders.
const handoverRoutes = {
  clinic: { path: 'M397 561L407 572L416 584L422 598L431 648L439 694L445 725L450 744L451 744L450 724L453 707L465 695L481 685L492 680L496 678', end: [496, 678], label: 'Clinic cooling' },
  algae: { path: 'M396 556L412 571L419 576L426 575L429 554L427 523L430 496L449 471L480 455L533 445L614 438L690 431L732 421L743 412L747 396L746 378L743 356L743 339L749 330L756 326', end: [756, 326], label: 'Algae tank' },
};

function handover({ title, text, photo }) {
  const weather = text(3, 'p', 'friday-comparison')
    .replace('Sun → Overcast', '<span>Sun</span> <span class="weather-direction">→</span> <span>Overcast</span>');
  const frame = (index, state) => {
    const route = handoverRoutes[state.backDestination];
    return `<section class="friday-case">
      <div class="friday-view">
        ${photo(index)}
        <svg class="friday-route" viewBox="0 0 1120 872" aria-hidden="true">
          <path class="route-outline" d="${route.path}"/>
          <path class="route-sweep" d="${route.path}" pathLength="1"/>
          <circle cx="${route.end[0]}" cy="${route.end[1]}" r="15"/>
        </svg>
      </div>
      <p class="friday-destination"><small>Orange back line</small><strong>${route.label}</strong></p>
    </section>`;
  };
  return `<section class="friday-study">
    <header class="friday-masthead">
      <div>${title()}${text(1, 'p', 'friday-room')}</div>
      ${text(2, 'p', 'friday-clock')}
    </header>
    <div class="friday-exposure" aria-label="The green shoulder line stays with the algae in both weather cases. In sun the back line switches to clinic cooling. Under clouds it stays with the algae.">
      ${weather}
      ${frame(0, sun)}${frame(2, cloud)}
    </div>
    <aside class="friday-record">${text(4, 'p')}${photo(1)}</aside>
  </section>`;
}

function reference({ title, lines, used, photo }) {
  used.add(2);
  const linked = escape(lines[2])
    .replace('Lucy McRae:', '<strong class="reference-artist">Lucy McRae:</strong>')
    .replace(/https:\/\/www\.lucymcrae\.net\/[a-z-]+/g,
      url => `<a href="${url}" target="_blank" rel="noopener">${url}</a>`);
  const creditedPrint = (work, layout) => `<figure class="${layout}">
    <a href="${escape(work.url)}" class="reference-source-link" target="_blank" rel="noopener noreferrer">
      <img src="${escape(work.src)}" alt="${escape(work.alt)}" decoding="async" draggable="false">
      <span class="reference-plate-credit"><strong>${escape(work.title)}</strong><span>${escape(work.credit)}</span></span>
    </a>
  </figure>`;
  return `<div class="reference-study">
    <div class="reference-description">
      ${title(1, 0)}
      <p class="original credited-links" data-line="2">${linked}</p>
    </div>
    <div class="reference-edit">
      <div class="reference-lead-prints">${photographyReferences.map(work => creditedPrint(work, 'reference-lead-print')).join('')}</div>
      <div class="reference-contact-sheet">
        ${media['23'].map((work, i) => work.title ? creditedPrint(work, 'photograph reference-credited-contact') : photo(i)).join('')}
      </div>
    </div>
  </div>`;
}

function photographs({ title, text }) {
  return `${title(0, 1)}<div class="shot-captions">
    ${[2, 4, 6, 8, 10].map(i => `<section class="blank-frame planned-shot">${text(i + 1, 'h2', 'label')}${text(i)}</section>`).join('')}
  </div>`;
}

function ending({ title, pair, label, text }) {
  return `<div class="case-worktable">
    <div class="worktable-test">
      ${label(1)}
      <div class="suit-sample" role="img" aria-label="A life-size garment pattern with the green shoulder hose coupled at the right side seam, and the amber back hose released at its own fitting.">
        <div class="sample-textile"><span class="sample-zip"></span><span class="sample-yoke"></span><span class="sample-back"></span></div>
        <span class="sample-hose sample-shoulder-in"></span>
        <span class="sample-hose sample-back-in"></span>
        <span class="sample-mount"></span>
        <span class="sample-hose sample-shoulder-out"></span>
        <span class="sample-hose sample-back-out"></span>
        <span class="sample-fitting sample-connected"></span>
        <span class="sample-fitting sample-open-port"></span>
        <span class="sample-fitting sample-released"></span>
      </div>
    </div>
    <div class="worktable-projects">
      ${title()}
      ${text(9, 'p', 'worktable-question')}
      <div class="worktable-sequence">
        ${pair(4, 10)}${pair(5, 7)}${pair(6, 8)}
      </div>
      <aside class="ending-reference" aria-label="Photographic reference">${text(2)}${text(3)}</aside>
    </div>
  </div>`;
}

const layouts = {
  '01': ['folio-cover', cover], '02': ['folio-street', street],
  '03': ['folio-side', homes], '04': ['folio-side', weather], '05': ['folio-side', twoWays],
  '06': ['folio-system', system], '07': ['folio-booking', booking], '08': ['folio-diary', diary],
  '09': ['folio-booking', thursday], '10': ['folio-side', checkIn], '11': ['folio-gallery', partners],
  '12': ['folio-side', exchange], '13': ['folio-kitchen', kitchen], '14': ['folio-side', roomAir],
  '15': ['folio-diary', diary], '16': ['folio-prescription', prescription],
  '17': ['folio-garment', garment], '18': ['folio-gallery', threeDays], '19': ['folio-thermal', thermal],
  '20': ['folio-handover', handover], '21': ['folio-diary', diary],
  '22': ['folio-diary', diary], '23': ['folio-references', reference],
  '24': ['folio-photographs', photographs], '25': ['folio-ending', ending],
};

export function renderLeaf(id) {
  const [format, render] = layouts[id];
  const page = context(id);
  const body = render(page);
  if (page.used.size !== page.lines.length) {
    throw new Error(`Slide ${id} did not render all original text.`);
  }
  return `<article class="slide ${format} at-${id}" tabindex="-1" aria-labelledby="slide-title">${body}</article>`;
}

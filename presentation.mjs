import { slides } from './slides.mjs?v=2';
import { media } from './media.mjs?v=19';
import { escape, renderLeaf, slideTitle } from './book-render.mjs?v=28';

const get = selector => document.querySelector(selector);
const stage = get('#stage');
const index = get('#index-dialog');
const next = get('#next');
const prev = get('#prev');
let selected = 0;
let currentView;
let indexOpener;
let replayTimer;
const warmedImages = new Map();
const motion = matchMedia('(prefers-reduced-motion: reduce)');

async function playExposure(view) {
  clearTimeout(replayTimer);
  const pair = view.querySelector('[data-replay]');
  if (!pair) return;
  const images = [...pair.querySelectorAll('img')];
  if (motion.matches) return;
  await Promise.all(images.map(image => image.decode().catch(() => {})));
  if (view !== currentView || motion.matches) return;
  replayTimer = setTimeout(() => {
    if (view !== currentView || !images[1]?.naturalWidth) return;
    pair.classList.add('after');
    pair.closest('.slide').classList.add('after-exposure');
  }, 2450);
}

const doorwayAfter = new Set(['02', '04', '07', '09', '16', '20', '22']);
const paperKinds = new Set(['diary', 'references', 'ending']);
const spatialPages = new Set(['01', '02', '07']);
let roomsModule;

function openSpatialView(view, current, previous) {
  if (current.id === '01') {
    const entrance = view.querySelector('.entrance-view');
    const still = entrance.querySelector('img');
    const useBuiltTitle = () => { if (still.naturalWidth) entrance.dataset.sceneTitle = ''; };
    if (still.complete) useBuiltTitle();
    else still.addEventListener('load', useBuiltTitle, {once:true});
  }
  if (motion.matches || !spatialPages.has(current.id)) return;
  function openRoom() {
    if (currentView !== view) return;
    roomsModule ??= import('./visit-rooms.mjs?v=25');
    roomsModule.then(({ showVisitRoom }) => {
      if (currentView === view) showVisitRoom(view, previous.id);
    }).catch(() => view.classList.remove('visit-travel'));
  }
  if (current.id === '01' && !roomsModule) {
    // Paint the pre-rendered opening before compiling the first GPU scene.
    view.querySelector('.entrance-view img').decode().catch(() => {}).then(() => {
      requestAnimationFrame(() => requestAnimationFrame(openRoom));
    });
  } else {
    openRoom();
  }
}

function mountView(slide, previous, backward) {
  const outgoing = currentView;
  const template = document.createElement('template');
  template.innerHTML = renderLeaf(slide.id);
  const incoming = template.content.firstElementChild;
  if (!outgoing || motion.matches || Math.abs(Number(slide.id) - Number(previous.id)) !== 1) {
    stage.replaceChildren(incoming);
    return incoming;
  }

  stage.querySelector('.departing')?.remove();
  outgoing.classList.add('departing');
  outgoing.inert = true;
  outgoing.querySelector('#slide-title').removeAttribute('id');
  stage.append(incoming);
  const throughDoor = doorwayAfter.has(backward ? slide.id : previous.id);
  const openingBook = paperKinds.has(slide.kind) || paperKinds.has(previous.kind);
  const spatialCut = !backward && (slide.id === '02' || slide.id === '08');
  const wardCut = slide.id === '16' || previous.id === '16';
  incoming.classList.add('entering');
  incoming.dataset.arrival = spatialCut ? 'room' : wardCut ? 'cut' : throughDoor ? 'door' : openingBook ? 'paper' : 'cut';
  incoming.dataset.direction = backward ? 'back' : 'forward';
  const settle = () => {
    outgoing.remove();
    incoming.classList.remove('entering');
    clearTimeout(cleanup);
  };
  const cleanup = setTimeout(settle, 720);
  incoming.addEventListener('animationend', event => {
    if (event.target === incoming) settle();
  });
  return incoming;
}

function showSlide(position, moveFocus = false, setHash = true) {
  const targetIndex = Math.max(0, Math.min(position, slides.length - 1));
  if (currentView && selected === targetIndex) return;
  const previous = slides[selected];
  const backward = targetIndex < selected;
  selected = targetIndex;
  const slide = slides[selected];
  currentView = mountView(slide, previous, backward);
  openSpatialView(currentView, slide, previous);
  playExposure(currentView);
  document.body.dataset.current = slide.id;
  stage.scrollTop = 0;
  get('#counter').innerHTML = `${slide.id} <small>of</small> ${slides.length}`;
  get('#progress').value = selected + 1;
  prev.disabled = selected === 0;
  next.disabled = selected === slides.length - 1;
  get('#announcement').textContent = `Slide ${selected + 1} of ${slides.length}. ${slideTitle(slide.id)}`;
  index.querySelectorAll('[data-jump]').forEach(button => {
    if (button.dataset.jump === slide.id) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  if (setHash && location.protocol !== 'file:') history.replaceState(null, '', `#s${slide.id}`);
  if (moveFocus) currentView.focus({ preventScroll: true });
  warmSlideImages(selected);
}

function warmSlideImages(position) {
  const nearby = slides.slice(Math.max(0, position - 1), position + 3);
  const sources = new Set(nearby.flatMap(slide => (media[slide.id] ?? []).map(asset => asset.src)));
  for (const src of sources) {
    if (warmedImages.has(src)) continue;
    const preload = new Image();
    preload.src = src;
    warmedImages.set(src, preload);
    preload.decode().catch(() => {
      if (warmedImages.get(src) === preload) warmedImages.delete(src);
    });
  }
  for (const src of warmedImages.keys()) {
    if (!sources.has(src)) warmedImages.delete(src);
  }
}

function indexFromHash() {
  const match = /^#s?(\d{1,2})$/.exec(location.hash);
  if (!match) return 0;
  return Math.max(0, Math.min(Number(match[1]) - 1, slides.length - 1));
}

function openIndex() {
  indexOpener = document.activeElement;
  index.showModal();
  index.querySelector('[aria-current="step"]')?.focus();
}

function closeIndex() {
  if (index.open) index.close();
}

const visitIndex = [
  [{ title: 'Warren Court', from: 1, through: 6 }],
  [{ title: 'Lin’s stay', from: 7, through: 16 }],
  [{ title: 'Proof of concept', from: 17, through: 20 },
   { title: 'Lin’s diary', from: 21, through: 22 },
   { title: 'Next semester', from: 23, through: 25 }],
];
get('#index-list').innerHTML = visitIndex.map(column => `<div class="index-column">${column.map(group => `<section>
  <h3>${escape(group.title)}</h3>
  ${slides.slice(group.from - 1, group.through).map(slide =>
    `<button data-jump="${slide.id}" type="button"><span>${slide.id}</span>${escape(slideTitle(slide.id))}</button>`).join('')}
</section>`).join('')}</div>`).join('');

next.addEventListener('click', () => showSlide(selected + 1));
prev.addEventListener('click', () => showSlide(selected - 1));
get('#index-button').addEventListener('click', openIndex);
get('#index-close').addEventListener('click', closeIndex);
index.addEventListener('close', () => indexOpener?.focus());
index.addEventListener('click', event => {
  const button = event.target.closest('[data-jump]');
  if (button) {
    closeIndex();
    showSlide(Number(button.dataset.jump) - 1, true);
  } else if (event.target === index) {
    const bounds = index.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeIndex();
  }
});
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else get('#announcement').textContent = 'Use your browser’s full-screen command.';
  } catch {
    get('#announcement').textContent = 'Use your browser’s full-screen command.';
  }
}

get('#fullscreen-button').addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', () => {
  get('#fullscreen-button').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
});
document.addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || event.target.matches('input, textarea, select, [contenteditable=true]')) return;
  if (index.open) return;
  const key = event.key;
  const button = event.target.closest('button, a');
  if (key === 'ArrowRight' || key === 'PageDown' || key === ' ' && !button) {
    event.preventDefault();
    showSlide(selected + 1, true);
  } else if (key === 'ArrowLeft' || key === 'PageUp') {
    event.preventDefault();
    showSlide(selected - 1, true);
  } else if (key === 'Home' || key === 'End') {
    event.preventDefault();
    showSlide(key === 'Home' ? 0 : slides.length - 1, true);
  } else if (key.toLowerCase() === 'i') {
    openIndex();
  } else if (key.toLowerCase() === 'f') {
    toggleFullscreen();
  }
});
window.addEventListener('hashchange', () => showSlide(indexFromHash(), true, false));
window.addEventListener('message', event => {
  const scene = currentView?.querySelector('.scene-window');
  if (scene && event.source === scene.contentWindow && event.origin === location.origin && event.data === 'clinic-scene-ready') {
    scene.classList.add('is-ready');
  }
});
showSlide(indexFromHash(), false, false);

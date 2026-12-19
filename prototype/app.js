import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { visitAt, handovers, bookingStories, PRESETS, END_HOUR, SAMPLE_MINUTES } from './model.js';
import { frames } from './frames.js?v=ward-observation';
import { AIR_REFERENCE, airReferenceFor } from './air-reference.js';
import { buildInteriorReflections, buildStreetSky } from './atmosphere.js';

const $ = id => document.getElementById(id);
const panel = $('side-content');
const viewport = $('viewport');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const places = {
  block: {
    name:'Neighborhood', title:'Warren Court', kicker:'Fictional near-future New York',
    cameras:{street:'Street level',overview:'Block model',courtyard:'Courtyard',frontage:'Clinic frontage',gallery:'Thermal gallery'},
    module:() => import('./neighborhood.js').then(m=>m.buildNeighborhood)
  },
  room: {
    name:'Room 001', title:'Before Thursday', kicker:'Lin’s apartment',
    cameras:{overview:'Room view',window:'At the window',notice:'Booking notice',desk:'Booking desk'},
    module:() => import('./room.js?v=11').then(m=>m.buildRoom)
  },
  living: {
    name:'Living Environments', title:'Living Environments', kicker:'Lin’s resting environment',
    cameras:{overview:'Ward and plant bay',ward:'Dormancy room',filter:'Complete filter unit',airflow:'Air paths'},
    module:() => import('./living-environments.js?v=silver-wardrobe').then(m=>T=>m.buildLivingEnvironments(T,{inspection:wardInspection}))
  },
  clinic: {
    name:'Clinic', title:'Human Rewilding Clinic', kicker:'Three-day stay',
    cameras:{intake:'Fitting',hero:'Rest room',cooling:'Garment detail',handover:'Heat routing',bay:'Algae bay',overview:'Cutaway'},
    module:() => import('./clinic.js?v=silver-wardrobe').then(m=>m.buildClinic)
  }
};

const parameters = new URLSearchParams(location.search);
const selectedFrame = frames[parameters.get('frame')];
const cleanFrame = Boolean(selectedFrame && parameters.get('clean') === '1');
const wardInspection = cleanFrame && selectedFrame.inspection === true && parameters.get('embed') === '1';
const wardPoster = wardInspection && parameters.get('poster') === '1';
const wardPlateAspect = 1.6;
document.documentElement.classList.toggle('photo-mode', cleanFrame);
document.documentElement.classList.toggle('evidence-mode', Boolean(selectedFrame?.evidence && !cleanFrame));
const labels = {
  kitchen:['Shared kitchen','While Lin sleeps'], meal:['The first meal','Saturday, after waking'],
  environment:['Living Environments','During Lin’s dormancy'], inventory:['The managed apartment','Residential management'],
  seasons:['The same window','Room 001'], records:['The handover record','Saturday, 6:00 pm'],
  exchange:['Lin’s care in progress','Shoulders and back'], intake:['The fitting','Thursday'],
  return:['Back by the window','Room 001']
};

const view = {
  place:'block', mode:'overview', camera:'overview', booking:'waitlist', elapsed:0,
  weather:parameters.get('weather')==='cloud'?'cloud':'sun',
  playing:false, timer:0, sequence:0, fly:null, hotNodes:[], expanded:false,
  season:selectedFrame?.season ?? 'winter', inventory:selectedFrame?.inventory ?? 'before',
  dough:selectedFrame?.dough ?? 'ready',
  airRoute:(parameters.get('airRoute') ?? selectedFrame?.airRoute) === 'bypass' ? 'bypass' : 'root'
};
const models = new Map();
let three;
let current = null;
let currentKey = '';
let lastFrame = 0;
let wardShot;

function timeLabel(v) { return `Day ${v.day}, ${v.value}`; }
function format(n, digits=1) { return Number(n).toFixed(digits); }
const button = (label, attr, cls='quiet-button') => `<button type="button" class="${cls}" ${attr}>${label}</button>`;
const row = (label, detail, attr) => `<button type="button" class="text-button" ${attr}>${label}<span>${detail}</span></button>`;
const heading = (tag, title, description='') => `<p class="kicker">${tag}</p><h2>${title}</h2>${description ? `<p>${description}</p>` : ''}`;

function renderBlock() {
  if (view.mode==='kitchen' || view.mode==='meal') {
    const meal=view.mode==='meal', slow=view.dough==='slow';
    const body=meal ? (slow?'The dough needs longer. Lin has the plain rice she chose in advance. The starter keeps its feeding schedule.':'The sourdough is ready. Lin has the familiar plain loaf she chose before dormancy.')
      : 'While Lin sleeps, the kitchen feeds the shared starter, sets some aside for later batches, and prepares the dough for her first meal.';
    return heading(meal?'Saturday, after waking':'While Lin sleeps',meal?'The first meal':'The shared starter',body)
      +'<div class="control-line">'
      +button('Starter','data-mode="kitchen" data-camera-target="starter" aria-pressed="'+!meal+'"')
      +button('First meal','data-mode="meal" data-camera-target="kitchen" aria-pressed="'+meal+'"')+'</div>'
      +(meal?'<div class="control-line conditions" aria-label="Fermentation conditions">'
        +button('Dough ready','data-dough="ready" aria-pressed="'+!slow+'"')
        +button('Needs longer','data-dough="slow" aria-pressed="'+slow+'"')+'</div>'
        +row('The resting environment','During the stay','data-place="living" data-mode-target="environment" data-camera-target="ward"'):'')
      +row('Back to the courtyard','Warren Court','data-mode="overview" data-camera-target="courtyard"');
  }
  return heading('Fictional near-future New York','Three days off duty',
    'At home, a bell from her father’s room means Lin gets up. For three days, Rosa, his home care aide, can take over.')
    +'<p class="fine">The Clinic’s algae bay exchanges heat with dormancy garments. The shared kitchen prepares her first meal. Living Environments maintains the planted filter and its connection to the ward’s ventilation.</p>'
    +row('Room 001','The booking notice','data-place="room" data-camera-target="notice"')
    +row('Human Rewilding Clinic','Fitting and dormancy','data-place="clinic" data-camera-target="intake"')
    +row('The shared kitchen','Starter and first meal','data-mode="kitchen" data-camera-target="starter"')
    +row('Living Environments','The ward and its air system','data-place="living" data-mode-target="environment" data-camera-target="overview"')
    +row('Why residents book','Winter and summer','data-place="room" data-mode-target="seasons" data-camera-target="seasonal"')
    +row('Residential management','A separately managed home','data-place="room" data-mode-target="inventory" data-camera-target="inventory"');
}

function renderRoom() {
  if (view.mode==='seasons') {
    const winter=view.season==='winter';
    return heading('The same window','Room 001 through the seasons',
      winter?'During a cold spell, a resident can book a stay when the apartment is hard to keep warm.':'During a heat wave, a resident can book a stay when the apartment stays hot late into the night.')
      +'<div class="control-line" aria-label="Season">'
      +button('Winter cold','data-season="winter" aria-pressed="'+winter+'"')
      +button('Summer heat','data-season="summer" aria-pressed="'+!winter+'"')+'</div>'
      +'<p class="fine scene-response">Two possible seasons, shown from one window. Lin’s own visit is a break from caregiving.</p>'
      +row('See Lin’s booking','Room 001','data-mode="booking" data-camera-target="notice"');
  }
  if (view.mode==='inventory') {
    const before=view.inventory==='before';
    return heading('Residential management','A separate managed apartment',
      before?'Before departure, staff photograph the room to record the arrangement, including this plant and pot.':'Staff return the room to the recorded arrangement. A different plant stands in the original pot.')
      +'<div class="control-line" aria-label="Room inventory">'
      +button('Before departure','data-inventory="before" aria-pressed="'+before+'"')
      +button('On return','data-inventory="after" aria-pressed="'+!before+'"')+'</div>'
      +row('Back to Warren Court','Neighborhood','data-place="block" data-camera-target="street"');
  }
  if (view.mode==='return') {
    return heading('Lin’s diary','Back by the window')
      +`<blockquote class="diary"><p>Dad and Rosa were halfway through a card game when I got home. I almost asked how the morning had gone. Dad told me to wait until they finished so he wouldn’t lose his place.</p><p>I left my bag by the window and sat down.</p></blockquote>`
      +row('Review the exchange','Day two','data-jump="handover"')
      +row('Back to the booking','Before Thursday','data-mode="booking"');
  }
  if (view.mode==='window') {
    return heading('Lin’s apartment','Room 001','Rosa, her father’s home care aide, usually arrives from the courtyard. Lin watches for her from here.')
      +`<p class="fine">The clinic shares the block with the kitchen, its environmental services wing and a privately managed building. Lin needs time off, her father’s cover and the clinic date to coincide.</p>`
      +row('Look at the offer','Booking desk','data-mode="booking" data-camera-target="desk"')
      +row('Show the shared courtyard','Neighborhood','data-place="block" data-camera-target="courtyard"');
  }
  const story=bookingStories[view.booking];
  if (selectedFrame?.evidence && parameters.get('frame')==='booking') {
    return heading('Room 001','Three booking notices')
      +'<ol class="booking-evidence">'+Object.values(bookingStories).map(s=>'<li><b>'+s.label+'</b><span>'+s.date+'</span><strong>'+s.status+'</strong></li>').join('')+'</ol>'
      +row('Go to the fitting','Thursday','data-place="clinic" data-mode-target="intake" data-camera-target="intake"');
  }
  return heading('Appointment notice','The Thursday she can use')
    +`<div class="tabs-inline" aria-label="Booking history">${Object.entries(bookingStories).map(([k,x])=>button(x.label,`data-booking="${k}" aria-pressed="${k===view.booking}"`,'')).join('')}</div>`
    +`<div class="case-slip"><p class="kicker">${story.date}</p><h3>${story.title}</h3><p>${story.detail}</p><p class="slip-status">${story.status}</p></div>`
    +(view.booking==='waitlist'?`<blockquote class="diary"><p>I left the offer open until the clock ran out. Then I went upstairs and made lunch.</p></blockquote>`:'')
    +(view.booking!=='released'?button(view.booking==='waitlist'?'See the next offer':'See the clinic release',`data-booking="${view.booking==='waitlist'?'resale':'released'}"`,'primary'):button('Go to the fitting','data-place="clinic" data-mode-target="intake" data-camera-target="intake"','primary'));
}

function renderClinic() {
  if (view.mode==='records') {
    const entry=visitAt(PRESETS.handover,view.weather);
    const records=handovers(view.weather).slice(1);
    const log=records.length?'<details class="details"><summary>See the full handover log</summary><table><thead><tr><th>Time</th><th>Shoulder</th><th>Back</th></tr></thead><tbody>'+records.map(r=>'<tr><td>'+timeLabel(r)+'</td><td>'+DEST[r.shoulderDestination]+'</td><td>'+DEST[r.backDestination]+'</td></tr>').join('')+'</tbody></table></details>':'';
    return heading('Care record','She slept through it','Lin wakes Saturday at 6:00 pm. The nurse shows her what changed while she slept.')
      +'<div class="case-slip record-card"><p class="kicker">'+entry.weekday+' · '+entry.value+'</p><h3>'+(view.weather==='sun'?'Back panel transferred':'Both panels stayed connected')+'</h3><dl><div><dt>Shoulders</dt><dd>'+DEST[entry.shoulderDestination]+'</dd></div><div><dt>Back</dt><dd>'+DEST[entry.backDestination]+'</dd></div><div><dt>Confirmed by</dt><dd>Nurse on duty</dd></div></dl></div>'
      +'<p class="fine">Living Environments maintains the room’s air circuit throughout the stay. The filter path and its service bypass are separate from the garment’s heat circuit.</p>'
      +row('Open Living Environments','The same resting room','data-place="living" data-mode-target="environment" data-camera-target="ward"')
      +log+button('Go to Lin’s first meal','data-place="block" data-mode-target="meal" data-camera-target="kitchen"','primary')
      +row('Review the simulation','Algae bay','data-jump="handover"');
  }
  if (view.mode==='intake') {
    return heading('Intake and fitting','The skin suit',
     'Lin comes for uninterrupted rest. Before she sleeps, she tries a suit that transfers heat from her shoulders and back to a separate algae tank. She asks who takes over if the tank gets too warm.')
      +`<blockquote class="diary"><p>The nurse said she would. I asked her to put that on the form.</p></blockquote>`
      +button('Follow the three-day visit','data-jump="morning"','primary')
      +'<hr class="side-rule"><h3>Also in Lin’s care plan</h3>'
      +row('A familiar first meal','Prepared while she sleeps','data-place="block" data-mode-target="kitchen" data-camera-target="starter"')
      +row('The resting environment','Maintained while Lin sleeps','data-place="living" data-mode-target="environment" data-camera-target="ward"');
  }
  return heading('Lin’s visit','The exchange')
    +`<div class="control-line" aria-label="Light conditions">
        ${button('Sun','data-weather="sun" aria-pressed="true"')}
        ${button('Overcast','data-weather="cloud" aria-pressed="false"')}
      </div>
      <div class="trace-head"><h3>Visit timeline</h3><time id="case-clock"></time></div>
      <input type="range" id="case-time" min="0" max="${END_HOUR}" step="0.25" value="${view.elapsed}" aria-label="Elapsed visit time">
      <div class="control-line">
        ${button('Play','id="play-visit" aria-pressed="false"')}
        ${button('Day two','data-clock="handover"')}
        ${button('Waking','data-clock="waking"')}
      </div>
      <div class="route-labels">
        <div id="route-shoulder"><span>Shoulder</span><strong></strong></div>
        <div id="route-back"><span>Back</span><strong></strong></div>
      </div>
      <div class="chart-wrap">
        <canvas id="heat-chart" role="img" aria-label="Modeled heat capacity remaining in the algae tank through the visit"></canvas>
        <div class="readings"><span id="reading-temp"></span><span id="reading-limit"></span></div>
      </div>
      <p class="fine" id="route-description" aria-live="polite"></p>
      <details class="details"><summary>How the routing is calculated</summary>
        <p>The model multiplies the tank’s remaining temperature margin by its heat capacity, then subtracts the heat expected from the room and sun over the next ${SAMPLE_MINUTES} minutes. A shoulder panel needs 2 Wh and the back needs 3 Wh.</p>
        <table><thead><tr><th>Tank route</th><th>Heat</th><th>Fits</th></tr></thead><tbody id="route-table"></tbody></table>
        <p class="fine">Simulated heat inputs. Staff confirm each transfer in Lin’s story. The calculation describes heat routing.</p>
      </details>
      ${row('The resting environment','A separate air circuit','data-place="living" data-mode-target="environment" data-camera-target="ward"')}
      ${row('Open the care record','Day three','data-mode="records" data-clock="waking" data-camera-target="records"')}`;
}

function renderLiving() {
  const reference=airReferenceFor(view.airRoute);
  const inUse=reference.filterInUse;
  return heading('During the three-day stay','Living Environments',
    'The planted filter sits in a service bay beside Lin’s dormancy room. Staff keep the air circuit running while she sleeps.')
    +'<div class="control-line air-controls" aria-label="Return-air route">'
    +button('Filter in use','data-air-route="root" aria-pressed="'+inUse+'"')
    +button('Service bypass','data-air-route="bypass" aria-pressed="'+!inUse+'"')+'</div>'
    +'<p class="scene-response" aria-live="polite">'+(inUse
      ?'Return air takes the complete filter-unit path before rejoining the existing ventilation circuit.'
      :'Return air takes the service bypass. The planted unit can be inspected without stopping the room’s baseline ventilation.')+'</p>'
    +'<dl class="air-service-state"><div><dt>Fresh-air supply</dt><dd>Maintained independently</dd></div><div><dt>Plant-bay care</dt><dd>Maintained by staff</dd></div></dl>'
    +'<section class="air-reference" aria-label="Single-pass MEK research reference"><p class="kicker">Single-pass research reference</p>'
    +'<h3>One unit, one compound</h3><p class="fine">Normalized MEK concentration. These are reference values, not readings from Lin’s room.</p>'
    +'<div class="air-reference-values"><div><span>Path inlet</span><strong>100</strong></div><div><span>'+(inUse?'Unit outlet':'Bypass outlet')+'</span><strong>'+format(reference.outlet,reference.outlet===100?0:1)+'</strong></div></div>'
    +'<p class="fine">'+(inUse
      ?'The normalized outlet is about 43, using 56.6% average removal across the complete tested system.'
      :'The bypass example leaves the normalized concentration unchanged. It has no filter-removal credit.')+'</p></section>'
    +'<details class="details"><summary>What this reference shows</summary>'
    +'<p><a href="'+AIR_REFERENCE.doi+'" target="_blank" rel="noopener noreferrer">Torpy et al., 2018</a> reported mean 56.6% single-pass removal of MEK by the complete tested system under their test conditions.</p>'
    +'<p>The reference does not measure this Clinic, isolate root performance, predict room-wide concentration or establish medical benefit. Other compounds and airflow conditions may behave differently.</p>'
    +'<p class="fine">The drawing is a proposed air-path section. Existing fresh-air supply and exhaust remain independent. No room-air or plant-growth simulation is claimed.</p></details>'
    +row('See the heat exchange','A separate circuit','data-jump="handover"')
    +row('The first meal','After waking','data-place="block" data-mode-target="meal" data-camera-target="kitchen"')
    +row('Return to Room 001','Going home','data-place="room" data-mode-target="return" data-camera-target="window"');
}

function renderPanel() {
  panel.innerHTML = view.place==='block' ? renderBlock() : view.place==='room' ? renderRoom() : view.place==='living' ? renderLiving() : renderClinic();
  $('visit').scrollTop=0;
  const [title,kicker] = labels[view.mode] ?? [places[view.place].title,places[view.place].kicker];
  $('scene-title').textContent=title;
  $('scene-kicker').textContent=kicker;
  document.body.dataset.mode=view.mode;
  document.body.dataset.place=view.place;
  document.querySelectorAll('.mast nav button').forEach(b=>{
    const mode=b.dataset.modeTarget;
    const matches=mode ? (mode===view.mode || mode==='kitchen' && view.mode==='meal') : (view.place!=='block' || !['kitchen','meal'].includes(view.mode));
    const active=b.dataset.place===view.place && matches;
    b.classList.toggle('selected',active);
    if (active) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
  });
  refreshExchange();
}

const DEST = {algae:'Algae tank', clinic:'Clinic equipment', standby:'Standby culture', off:'Disconnected'};
function refreshExchange() {
  const v = visitAt(view.elapsed,view.weather);
  const time = $('case-time');
  if (!time) return;
  time.value = v.elapsed;
  time.setAttribute('aria-valuetext',timeLabel(v));
  $('case-clock').textContent=timeLabel(v);
  for (const [id, dest] of [['route-shoulder',v.shoulderDestination],['route-back',v.backDestination]]) {
    const element=$(id);
    element.className=dest==='clinic'?'mechanical':dest==='algae'||dest==='standby'?'live':'off';
    element.querySelector('strong').textContent=DEST[dest];
  }
  $('reading-temp').textContent=`Tank ${format(v.tankTemperature)} °C`;
  $('reading-limit').textContent=`Room for ${format(v.headroom)} Wh`;
  const label = !v.active ? (v.isFitting ? 'The garment is fitted before the exchange opens.' : 'At the agreed time, Lin wakes. Both garment circuits are disconnected.') : v.standby ? 'The care team moves the shoulder line to a shared standby tank.' : v.shoulderDestination===v.backDestination ? 'The algae tank can receive heat from both panels.' : `Staff keep the ${v.shoulderDestination==='algae'?'shoulder':'back'} line connected. Clinic equipment takes the other line.`;
  if ($('route-description').textContent!==label) $('route-description').textContent=label;
  $('route-table').innerHTML = v.routes.map(o=>`<tr${v.active && o.name===v.route.name?' class="current-route"':''}><td>${o.name}</td><td>${o.heat} Wh</td><td>${o.fits?'Yes':'No'}</td></tr>`).join('');
  $('play-visit').textContent=view.playing?'Pause':'Play';
  $('play-visit').setAttribute('aria-pressed',String(view.playing));
  panel.querySelectorAll('[data-weather]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.weather===view.weather)));
  drawChart(v);
}

function drawChart(v) {
  const canvas=$('heat-chart');
  const w=Math.max(160,canvas.clientWidth);
  const h=108, pixel=Math.min(2,devicePixelRatio || 1);
  if (canvas.width!==Math.round(w*pixel)||canvas.height!==Math.round(h*pixel)) {
    canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel);
  }
  const g=canvas.getContext('2d');
  if(!g)return;
  g.setTransform(pixel,0,0,pixel,0,0);
  g.clearRect(0,0,w,h);
  const left=12,right=w-12,top=10,bottom=84;
  const samples=[];
  for(let t=0;t<=END_HOUR;t+=0.5)samples.push(visitAt(t,view.weather).headroom);
  const max=Math.max(30,...samples);
  const X=t=>left+t/END_HOUR*(right-left);
  const Y=val=>bottom-Math.min(max,val)/max*(bottom-top);
  g.lineWidth=1;g.strokeStyle='#b8c3af';g.beginPath();
  for(const at of [0,24,48,57]){g.moveTo(X(at),top);g.lineTo(X(at),bottom);}
  g.moveTo(left,bottom);g.lineTo(right,bottom);g.stroke();
  g.strokeStyle='#a77e46';g.setLineDash([3,4]);g.beginPath();g.moveTo(left,Y(5));g.lineTo(right,Y(5));g.stroke();g.setLineDash([]);
  g.beginPath();g.moveTo(left,bottom);
  samples.forEach((y,i)=>g.lineTo(X(i/2),Y(y)));
  g.lineTo(right,bottom);g.closePath();g.fillStyle='#bfd0b7';g.fill();
  g.beginPath();samples.forEach((y,i)=>i?g.lineTo(X(i/2),Y(y)):g.moveTo(left,Y(y)));
  g.lineWidth=1.6;g.strokeStyle='#48694f';g.stroke();
  g.beginPath();g.moveTo(X(v.elapsed),top);g.lineTo(X(v.elapsed),bottom);g.strokeStyle='#284438';g.lineWidth=1;g.stroke();
  g.beginPath();g.arc(X(v.elapsed),Y(v.headroom),3,0,Math.PI*2);g.fillStyle='#20392e';g.fill();
  g.font='11px Arial';g.fillStyle='#566758';
  g.fillText('Thu',left,103);g.fillText('Fri',X(24),103);g.fillText('Sat',X(48),103);
}

function lightsFor(key) {
  const {sun, hemi, fill, renderer, sky, fog, scene, streetSky, interiorReflections}=three;
  const street=key==='block'&&!['kitchen','meal'].includes(view.mode);
  const room=key==='room';
  const clinic=key==='clinic'||key==='living';
  const winter=room && view.mode==='seasons' && view.season==='winter';
  sky.set(street ? 0x728c9a : room ? 0x566c7a : 0x344a4d);
  scene.background=street ? streetSky : sky;
  scene.environment=street ? streetSky : interiorReflections;
  fog.color.copy(sky);
  fog.density=street ? .012 : 0;
  hemi.color.set(street || winter ? 0xb9d7f1 : 0xcbdad7);
  hemi.groundColor.set(street ? 0x4b4e46 : 0x746258);
  hemi.intensity=street ? .92 : room ? .42 : clinic ? .47 : .64;
  three.keyIntensity=street ? 1.16 : room ? .12 : clinic ? .80 : .48;
  sun.color.set(winter ? 0xbfd9ff : street ? 0xffdfb3 : 0xffe0bc);
  sun.position.set(street ? -19 : -9, street ? 13 : 13.5, street ? 3 : 7);
  const center=street ? [0, 0, -1] : key==='block' ? [5, 1, -8] : [0, .8, 0];
  sun.target.position.set(...center);
  const shadowSize=street ? 27 : key==='block' ? 11 : room ? 5 : 9;
  Object.assign(sun.shadow.camera,{left:-shadowSize,right:shadowSize,top:shadowSize,bottom:-shadowSize});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=street ? .042 : .018;
  sun.shadow.needsUpdate=true;
  fill.color.set(street ? 0xa2c9f0 : 0xb2d6e1);
  fill.intensity=street ? .45 : room ? .16 : clinic ? .40 : .29;
  renderer.toneMappingExposure=street ? 1.23 : room ? 1.12 : 1.19;
  scene.environmentIntensity=street ? .52 : .40;
  if(key==='living' && wardInspection) {
    sky.set(0x203033);
    fog.color.copy(sky);
    fog.density=.013;
    hemi.intensity=.38;
    fill.color.set(0x8db8d0);
    fill.intensity=.31;
    three.keyIntensity=.60;
    renderer.toneMappingExposure=1.16;
    scene.environmentIntensity=.58;
  }
}

function setupRenderer() {
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.domElement.tabIndex=0;
  renderer.domElement.setAttribute('aria-label','Three-dimensional scene. Use the arrow keys to pan.');
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  viewport.appendChild(renderer.domElement);
  const scene=new THREE.Scene(), sky=new THREE.Color(0xa9b7aa);
  const streetSky=buildStreetSky(THREE);
  const interiorReflections=buildInteriorReflections(THREE);
  scene.background=sky;
  scene.environment=interiorReflections;
  const fog=new THREE.FogExp2(sky,0.0045);
  scene.fog=fog;
  const camera=new THREE.PerspectiveCamera(43,1,0.045,320);
  camera.position.set(32,28,36);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;
  controls.listenToKeyEvents(renderer.domElement);
  controls.dampingFactor=0.08;
  controls.maxPolarAngle=Math.PI*.66;
  controls.minDistance=0.42;
  controls.maxDistance=140;
  controls.target.set(0,2,0);
  controls.update();
  controls.addEventListener('start',()=>{view.fly=null;});
  const hemi=new THREE.HemisphereLight(0xe5efe4,0x5d5445,1.5);
  const sun=new THREE.DirectionalLight(0xffdfae,2.5);
  sun.position.set(-18,27,13);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:95});
  sun.shadow.bias=-0.00024;
  sun.shadow.normalBias=0.045;
  const fill=new THREE.DirectionalLight(0xa9c3ca,0.6);
  fill.position.set(19,9,-16);
  scene.add(hemi,sun,sun.target,fill);
  three={renderer,scene,sky,fog,camera,controls,hemi,sun,fill,streetSky,interiorReflections,width:0,height:0,keyIntensity:1.1};
  const resize=()=>{
    const width=Math.max(1,viewport.clientWidth),height=Math.max(1,viewport.clientHeight);
    three.width=width;three.height=height;
    camera.aspect=width/height;
    frameProjection(camera,wardInspection ? current?.views.inspection.fov : camera.fov);
    renderer.setPixelRatio(Math.min(width<750?1.4:1.7, devicePixelRatio||1));
    renderer.setSize(width,height,false);
    if ($('case-time')) drawChart(visitAt(view.elapsed,view.weather));
  };
  new ResizeObserver(resize).observe(viewport);
  resize();
  renderer.domElement.addEventListener('webglcontextlost',ev=>{
    ev.preventDefault();$('loading').textContent='The 3D viewport lost its connection. The case and calculations are still available.';$('loading').hidden=false;
  });
  renderer.domElement.addEventListener('webglcontextrestored',()=>{$('loading').hidden=Boolean(current);if(!current)setPlace(view.place,view.mode,view.camera);});
  renderer.setAnimationLoop(frame);
}

function showViews() {
  const av=current?.views??{};
  const options = {
    kitchen:{kitchen:'Kitchen table',starter:'Starter detail'},
    meal:{kitchen:'First meal',starter:'Starter detail'},
    environment:places.living.cameras,
    inventory:{inventory:'Matched view'},seasons:{seasonal:'Same window'},records:{records:'Records desk'}
  }[view.mode] ?? places[view.place].cameras;
  $('view-options').innerHTML=Object.entries(options).filter(([key])=>key in av).map(([key,label])=>button(label,`data-camera="${key}" aria-pressed="${key===view.camera}"`,'')).join('');
}
const fallbackCameras={hero:'suit',exchange:'handover',starter:'kitchen',notice:'desk',inventory:'window',seasonal:'window'};
function frameProjection(camera, fov=43) {
  if (wardInspection) {
    // Use the same virtual film gate as the poster. A wider presentation
    // crops the top and bottom of both the still and live camera equally.
    const vertical = THREE.MathUtils.degToRad(fov);
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(vertical/2)*Math.min(1,wardPlateAspect/camera.aspect)));
  } else {
    camera.fov=fov;
  }
  camera.updateProjectionMatrix();
}

function chooseCamera(name, direct=false) {
  if (!current || !three) return;
  const key=name in current.views ? name : fallbackCameras[name] ?? 'overview';
  const spec=current.views[key]??current.views.overview;
  if(!spec)return;
  view.camera=key;
  const {camera,controls}=three;
  camera.fov=spec.fov??43;
  frameProjection(camera, camera.fov);
  const position=new THREE.Vector3(...spec.position), target=new THREE.Vector3(...spec.target);
  const outdoorView=view.place==='block' && ['overview','street','courtyard','frontage','gallery','kitchenExterior'].includes(key);
  const offset=position.clone().sub(target);
  const spherical=new THREE.Spherical().setFromVector3(offset);
  const broadOrbit=outdoorView && ['overview','courtyard'].includes(key) || ['clinic','living'].includes(view.place) && key==='overview';
  controls.enablePan=broadOrbit;
  controls.minDistance=spherical.radius*(broadOrbit ? .48 : outdoorView ? .88 : .82);
  controls.maxDistance=spherical.radius*(broadOrbit ? 2.4 : outdoorView ? 1.27 : 1.12);
  controls.minPolarAngle=broadOrbit ? .10 : Math.max(.15,spherical.phi-.16);
  controls.maxPolarAngle=broadOrbit ? Math.PI*.52 : Math.min(Math.PI*.83,spherical.phi+.14);
  controls.minAzimuthAngle=broadOrbit ? -Infinity : spherical.theta-.28;
  controls.maxAzimuthAngle=broadOrbit ? +Infinity : spherical.theta+.28;
  three.renderer.domElement.setAttribute('aria-label',broadOrbit ? 'Three-dimensional scene. Use arrow keys to pan.' : 'Three-dimensional scene. Drag to inspect the view.');
  const nearbyCamera=camera.position.distanceTo(position)<.65 && controls.target.distanceTo(target)<.65;
  if(direct||reduceMotion||!nearbyCamera){camera.position.copy(position);controls.target.copy(target);controls.update();view.fly=null;}
  else view.fly={from:camera.position.clone(),fromTarget:controls.target.clone(),position,target,started:performance.now()};
  showViews();
}
function setupHotspots() {
  $('hotspots').replaceChildren();
  view.hotNodes = (current?.hotspots??[]).map(point=>{
    const el=document.createElement('button');
    el.type='button';el.className='hotspot';el.textContent=point.label;el.dataset.hotspot=point.id;
    $('hotspots').append(el);
    return {el,p:new THREE.Vector3(...point.position)};
  });
}
function projectHotspots() {
  if (cleanFrame) return;
  const {camera,width,height}=three;
  const xOut=new THREE.Vector3(), visible=[];
  for(const {el,p} of view.hotNodes){
    xOut.copy(p).project(camera);
    const x=(xOut.x*.5+.5)*width,y=(.5-xOut.y*.5)*height;
    const canFit=xOut.z>-1&&xOut.z<1&&x>30&&x<width-30&&y>100&&y<height-50;
    const crowded=visible.some(q=>Math.abs(q.x-x)<83&&Math.abs(q.y-y)<26);
    const hideForCloseView=['inventory','seasons','kitchen','meal','records'].includes(view.mode);
    el.hidden=hideForCloseView||!canFit||crowded;
    if(!el.hidden){el.style.left=`${x}px`;el.style.top=`${y}px`;visible.push({x,y});}
  }
}

function advanceWardInspection(now) {
  if(!wardInspection || wardPoster || currentKey!=='living' || reduceMotion) return;
  wardShot ??= now;
  if(now-wardShot>=4260 && view.airRoute==='root'){
    view.airRoute='bypass';
    window.parent.postMessage({type:'clinic-ward-route',mode:'bypass'},location.origin);
  }
}

function frame(now) {
  if(!three)return;
  const dt=lastFrame?Math.min(.06,(now-lastFrame)/1000):0;
  lastFrame=now;
  if(view.playing && view.place==='clinic' && view.mode==='exchange'){
    view.timer+=dt;
    if(view.timer>.145){
      const t=view.elapsed+.25;
      view.timer=0;
      if(t>=END_HOUR)view.playing=false;
      setElapsed(Math.min(END_HOUR,t));
    }
  }
  if(view.fly){
    const f=view.fly,k=Math.min(1,(now-f.started)/740),e=k*k*(3-2*k);
    three.camera.position.lerpVectors(f.from,f.position,e);
    three.controls.target.lerpVectors(f.fromTarget,f.target,e);
    if(k>=1)view.fly=null;
  }
  advanceWardInspection(now);
  three.controls.update();
  if(current){
    const status=visitAt(view.elapsed,view.weather);
    current.update?.({...status,season:view.mode==='seasons'?view.season:undefined,inventory:view.mode==='inventory'?view.inventory:undefined,
      booking:view.booking,dough:view.dough,airRoute:view.airRoute,mode:view.mode,camera:view.camera},wardPoster ? 0 : dt);
    three.sun.intensity=three.keyIntensity*(view.place==='clinic'&&view.weather!=='sun'?.52:1);
  }
  three.renderer.render(three.scene,three.camera);
  if(current && !document.documentElement.dataset.sceneReady){
    document.documentElement.dataset.sceneReady=currentKey;
    if(cleanFrame && parameters.get('embed')==='1' && window.parent!==window){
      window.parent.postMessage('clinic-scene-ready', location.origin);
    }
  }
  projectHotspots();
}

function setElapsed(t){
  view.elapsed=Math.max(0,Math.min(END_HOUR,t));
  refreshExchange();
}
async function setPlace(key, mode, camera='overview'){
  // Preserve old nursery links without reopening the superseded nursery scene.
  if(key==='nursery'||key==='block' && mode==='nursery'){key='living';mode='environment';camera='ward';}
  if(!Object.hasOwn(places,key))return;
  const changing=key!==currentKey;
  view.playing=false;view.timer=0;view.place=key;
  view.mode=mode??(key==='block'?'overview':key==='room'?'booking':key==='living'?'environment':'intake');
  view.camera=camera;
  if(changing)delete document.documentElement.dataset.sceneReady;
  if(key==='clinic' && view.mode==='intake' || key==='room' && view.mode==='booking') view.elapsed=0;
  if((key==='room' && view.mode==='return') || ['meal','records'].includes(view.mode))view.elapsed=END_HOUR;
  history.replaceState(null,'',`#${key}`);
  renderPanel();
  if(!three)return;
  const seq=++view.sequence;
  if(changing){
    $('loading').hidden=false;$('loading').textContent=`Opening ${places[key].name.toLowerCase()}`;
    try {
      if(!models.has(key)){
        const pending=places[key].module().then(build=>build(THREE));
        models.set(key,pending);
        pending.catch(()=>{ if(models.get(key)===pending)models.delete(key); });
      }
      const next=await models.get(key);
      if(seq!==view.sequence)return;
      if(current?.root)three.scene.remove(current.root);
      current=next;currentKey=key;
      three.scene.add(current.root);
      lightsFor(key);
      chooseCamera(camera,true);
      setupHotspots();
      $('loading').hidden=true;
    } catch(e){
      if(seq!==view.sequence)return;
      $('loading').textContent='The spatial model could not open. The visit record is still available.';
      console.error(e);
    }
  } else { $('loading').hidden=true; lightsFor(key); chooseCamera(camera); }
}
function setMode(mode,camera){
  if(mode==='nursery'){setPlace('living','environment','ward');return;}
  view.playing=false;view.mode=mode;
  if(view.place==='clinic' && mode==='intake' || view.place==='room' && mode==='booking')view.elapsed=0;
  if(['records','meal','return'].includes(mode))view.elapsed=END_HOUR;
  renderPanel();
  if(three)lightsFor(view.place);
  if(camera)chooseCamera(camera);
}
function jump(preset){
  view.elapsed=PRESETS[preset]??0;
  setPlace('clinic','exchange','handover');
}
function hotspot(id){
  switch(view.place){
    case 'block':
      if(id==='room'||id==='booking')setPlace('room','booking','desk');
      else if(id==='clinic')setPlace('clinic','intake','overview');
      else if(id==='nursery'||id==='living')setPlace('living','environment','overview');
      else if(id==='kitchen')setMode(id,id);
      break;
    case 'living':
      if(['filter','airflow','ward'].includes(id))chooseCamera(id);
      else chooseCamera('overview');
      break;
    case 'room':
      if(id==='return')setMode('return','window');
      else if(id==='window')setMode('window','window');
      else setMode('booking','desk');
      break;
    case 'clinic':
      if(id==='tank'||id==='lab')jump('handover');
      else if(id==='suit')setMode('intake','suit');
      else if(id==='records')setMode('records','records');
      else setMode('intake','intake');
      break;
  }
}

$('index-items').innerHTML = row('The neighborhood','Context','data-place="block"')
  +row('The first booking notice','Room 001','data-place="room"')
  +row('The fitting','Day one','data-place="clinic" data-mode-target="intake" data-camera-target="intake"')
  +row('The afternoon handover','Day two','data-jump="handover"')
  +row('The resting environment','During dormancy','data-place="living" data-mode-target="environment" data-camera-target="ward"')
  +row('The care record','Saturday, 6:00 pm','data-place="clinic" data-mode-target="records" data-camera-target="records"')
  +row('The first meal','After waking','data-place="block" data-mode-target="meal" data-camera-target="kitchen"')
  +row('Back by the window','Day three','data-place="room" data-mode-target="return" data-camera-target="window"');

document.addEventListener('click',ev=>{
  const b=ev.target.closest('button, a[data-place]');
  if(!b)return;
  const a=b.dataset;
  if(b.id==='open-index'){ $('index-dialog').showModal(); return; }
  if(b.id==='close-index'){ $('index-dialog').close(); return; }
  if(b.id==='expand'){
    view.expanded=!view.expanded;
    b.setAttribute('aria-pressed',String(view.expanded));
    b.textContent=view.expanded?'Close expanded view':'Expand scene';
    document.querySelector('.workbench').classList.toggle('enlarged',view.expanded);
    return;
  }
  if(b.id==='save-still'){
    if (!three || !current || !$('loading').hidden) return;
    three.renderer.render(three.scene,three.camera);
    const link=document.createElement('a');
    link.download='warren-court-'+view.place+'-'+view.mode
      +(view.place==='clinic'?'‑'+view.weather:'')+'.png';
    link.href=three.renderer.domElement.toDataURL('image/png');
    link.click();
    return;
  }
  if(b.id==='play-visit'){
    if(!view.playing&&view.elapsed>=END_HOUR)setElapsed(0);
    view.playing=!view.playing;refreshExchange();return;
  }
  if($('index-dialog').open)$('index-dialog').close();
  if(a.place){ev.preventDefault();setPlace(a.place,a.modeTarget,a.cameraTarget||'overview');return;}
  if(a.hotspot){hotspot(a.hotspot);return;}
  if(a.jump){jump(a.jump);return;}
  if(a.camera){chooseCamera(a.camera);return;}
  if(a.booking){view.booking=a.booking;renderPanel();return;}
  for(const key of ['season','inventory','dough','airRoute']){
    if(!a[key])continue;
    view[key]=a[key]; renderPanel();
    if(three)lightsFor(view.place);
    const attribute=key==='airRoute'?'air-route':key;
    panel.querySelector('[data-'+attribute+'="'+a[key]+'"]')?.focus({preventScroll:true});
    return;
  }
  if(a.weather){view.weather=a.weather;refreshExchange();return;}
  if(a.clock){view.playing=false;setElapsed(PRESETS[a.clock]);}
  if(a.mode)setMode(a.mode,a.cameraTarget);
});
document.addEventListener('input',ev=>{
  if(ev.target.id==='case-time'){view.playing=false;setElapsed(Number(ev.target.value));}
});
window.addEventListener('hashchange',()=>{
  const key=location.hash.slice(1);
  if((Object.hasOwn(places,key)||key==='nursery') && key!==view.place)setPlace(key);
});

try {setupRenderer();} catch(e){
  $('loading').textContent='This browser could not start the 3D view. The case, heat model and air-filter reference remain available.';
  console.warn(e);
}
const start=location.hash.slice(1);
if(selectedFrame){
  view.elapsed=selectedFrame.elapsed??0;
  setPlace(selectedFrame.place,selectedFrame.mode,selectedFrame.camera);
}else{
  setPlace(Object.hasOwn(places,start)||start==='nursery'?start:'block',undefined,start==='room'?'notice':start==='clinic'?'intake':start==='living'?'overview':'street');
}

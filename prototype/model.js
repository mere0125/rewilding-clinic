export const END_HOUR = 57;
export const HANDOVER_HOUR = 30;
export const PRESETS = { intake: 0, morning: 24, handover: HANDOVER_HOUR, waking: END_HOUR };
export const SAMPLE_MINUTES = 30;
const HEAT_CAPACITY = 25;
const UPPER_TEMPERATURE = 24;
const SHOULDER_WH = 2;
const BACK_WH = 3;

// Fictional observations and forecast inputs, anchored to local clock time.
// Heat values are net environmental gains over the following half hour.
const CLEAR_TRACE = [
  [0, 21.4, 2], [4, 21.9, 5.5], [6, 22.4, 7.0], [9, 22.5, 4],
  [14, 21.9, -1], [20, 21.3, -0.5], [24, 21.8, 2.5], [28, 22.6, 7],
  [29.5, 23.15, 9], [30, 23.5, 10], [31, 23.54, 7], [33, 23.18, 4.0],
  [36, 22.7, 0], [43, 21.9, -1], [48, 21.95, 2], [52, 22.4, 6], [57, 22.25, 1.5]
];

const ROUTES = [
  { name: 'Both panels', shoulder: true, back: true, heat: SHOULDER_WH + BACK_WH },
  { name: 'Back only', shoulder: false, back: true, heat: BACK_WH },
  { name: 'Shoulders only', shoulder: true, back: false, heat: SHOULDER_WH },
  { name: 'Neither panel', shoulder: false, back: false, heat: 0 }
];
const clampTime = time => Math.max(0, Math.min(END_HOUR, Number(time) || 0));

export function clockAt(time) {
  const minutes = Math.round(clampTime(time) * 60) + 9 * 60;
  const day = 1 + Math.floor(minutes / 1440);
  const hour = Math.floor((minutes % 1440) / 60);
  const minute = minutes % 60;
  const value = String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
  return { day, hour: hour + minute / 60, value, weekday: ['Thursday', 'Friday', 'Saturday'][day-1] };
}

export function chooseRoute(limit) {
  return ROUTES.find(option => option.heat <= Math.max(0, limit) + 1e-8) ?? ROUTES.at(-1);
}

function traceAt(time, weather) {
  const right = CLEAR_TRACE.findIndex(row => row[0] > time);
  if (right < 0) return weather === 'cloud' ? [21.95, 0.675] : CLEAR_TRACE.at(-1).slice(1);
  const old = CLEAR_TRACE[Math.max(0, right - 1)];
  const next = CLEAR_TRACE[right];
  const portion = (time - old[0]) / (next[0] - old[0]);
  const temp = old[1] + (next[1] - old[1]) * portion;
  const gain = old[2] + (next[2] - old[2]) * portion;
  return weather === 'cloud' ? [temp - (gain > 0 ? 0.3 : 0.08), gain > 0 ? gain * 0.45 : gain] : [temp, gain];
}

export function visitAt(time, weather = 'sun') {
  const elapsed = clampTime(time);
  const conditions = weather === 'cloud' ? 'cloud' : 'sun';
  const date = clockAt(elapsed);
  const [tankTemperature, environmentalGain] = traceAt(elapsed, conditions);
  const headroom = Math.max(0, HEAT_CAPACITY * (UPPER_TEMPERATURE - tankTemperature) - environmentalGain);
  const route = chooseRoute(headroom);
  const phase = elapsed >= END_HOUR ? 'return' : 'visit';
  const isFitting = elapsed < 0.5;
  const active = phase === 'visit' && !isFitting;
  const standby = active && route.heat === 0;
  const shoulderDestination = !active ? 'off' : route.shoulder ? 'algae' : standby ? 'standby' : 'clinic';
  const backDestination = !active ? 'off' : route.back ? 'algae' : 'clinic';
  const description = !active ? (isFitting ? 'Fitting before dormancy' : 'Woke on schedule') : standby ? 'Shared reserve partner in use' : shoulderDestination !== backDestination ? 'Split between algae and equipment' : 'Both panels connected to algae';
  return {
    ...date, elapsed, weather: conditions, phase, active, isFitting, standby, description,
    upperTemperature: UPPER_TEMPERATURE, tankTemperature, environmentalGain, headroom, route,
    shoulderDestination, backDestination, shoulderHeat: SHOULDER_WH, backHeat: BACK_WH,
    routes: ROUTES.map(option => ({ ...option, fits: option.heat <= headroom + 1e-8 }))
  };
}

export function handovers(weather = 'sun') {
  const changes = [];
  let previous = '';
  for (let t = 0.5; t < END_HOUR; t += 0.25) {
    const v = visitAt(t, weather);
    const signature = [v.shoulderDestination, v.backDestination].join(':');
    if (signature !== previous) { changes.push(v); previous = signature; }
  }
  return changes;
}

export const bookingStories = {
  waitlist: {label:'Same-day offer', date:'11:08 Thursday', title:'An opening, until noon', detail:'Lin gets a low-cost cancellation notice. Her father’s aide cannot start until tomorrow. Lin lets the offer expire.', status:'Offer expired'},
  resale: {label:'Resale bundle', date:'A later Thursday', title:'The date she can use', detail:'This date matches her leave and her father’s cover. A residential manager holds it in an expensive package with home care included.', status:'Outside Lin’s budget'},
  released: {label:'Clinic release', date:'Thursday to Saturday', title:'Three days, finally booked', detail:'The hold comes back to the clinic. Lin calls the aide before paying the posted advance rate. The clinic arranges the same backup coverage as it does for every visit.', status:'Confirmed at the clinic'}
};


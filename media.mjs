const cover = {
  src: 'assets/clinic-cover.webp?v=silver-wardrobe',
  alt: 'Lin lies beside two translucent green algae tanks, connected to a bedside unit by the cooling garment.',
  label: 'Lin’s dormancy room',
};

const room = {
  src: 'assets/room-001-rebuilt.webp',
  alt: 'Lin’s apartment desk and lamp sit beneath a window overlooking the brick building opposite.',
  label: 'Room 001 · Lin’s home',
};

const algae = {
  src: 'assets/algae-dormancy.webp?v=silver-wardrobe',
  alt: 'The bed, green algae tanks, and both cooling circuits in the clinic’s exchange room.',
  label: 'Day 1 · Both circuits to the tank',
};

const fitting = {
  src: 'assets/garment-fitting-study.webp?v=silver-wardrobe',
  alt: 'A fitted, short-sleeved top with visible lines across the shoulders and separate green and amber hoses.',
  label: 'Three.js fitting study',
};

const ports = {
  src: 'assets/garment-ports.webp?v=silver-wardrobe',
  alt: 'A close-up of the green shoulder hose and amber back hose attached to separate bedside hookups.',
  label: 'Two independent connections',
};

const starter = {
  src: 'assets/kitchen-starter.webp',
  alt: 'A jar labeled mother starter beside a reserved portion, a bowl of dough and storage jars.',
  label: 'While Lin sleeps · The shared starter',
};

const meal = {
  src: 'assets/kitchen-first-meal.webp',
  alt: 'Sliced sourdough and a covered bowl labeled plain rice on the clinic kitchen counter.',
  label: 'After waking · Sourdough, with rice as backup',
};

const ward = {
  src: 'assets/living-ward-overview.webp?v=silver-wardrobe',
  alt: 'A cutaway model with Lin’s bed on the left, a planted filter behind glass on the right, and overhead air ducts.',
  label: 'Living Environments · Ward and filter',
};

const handover = {
  src: 'assets/day-two-handover.webp?v=silver-wardrobe',
  alt: 'The green shoulder route stays connected to the algae tank while the amber back line leads to clinic cooling equipment.',
  label: 'Day 2 · The back circuit changes route',
};

const record = {
  src: 'assets/handover-record.webp',
  alt: 'Website case record for Friday afternoon. It lists each circuit destination and the nurse who confirmed the handover.',
  label: 'The handover record Lin reads after waking',
};

const instituteOfIsolation = {
  src: 'assets/reference-institute-isolation.webp',
  alt: 'A reclining performer suspended inside a circular rig against dark red architecture.',
  title: 'Institute of Isolation',
  credit: 'Film still',
  url: 'https://www.lucymcrae.net/institute-of-isolation',
};

export const media = {
  '01': [cover],
  '02': [{
    src: 'assets/warren-court.webp',
    alt: 'Warren Court street frontage, with the illuminated rooftop heat exchange gallery above the clinic beside brick housing.',
    label: 'Warren Court · The rooftop exchange gallery',
  }],
  '03': [{
    src: 'assets/managed-home-plant-before.webp',
    alt: 'Room inventory view with the original plant on the windowsill.',
    label: 'Before departure · The inventory photo',
  }, {
    src: 'assets/managed-home-plant-return.webp',
    alt: 'Return view of the same windowsill with a different plant in the original pot.',
    label: 'On return · A similar plant in the same pot',
  }],
  '04': [{
    src: 'assets/room-winter-rebuilt.webp',
    alt: 'Room 001’s window during a winter cold spell.',
    label: 'Winter cold',
  }, {
    src: 'assets/room-heatwave-rebuilt.webp',
    alt: 'The same apartment window in summer heat.',
    label: 'Summer heat',
  }],
  '05': [algae],
  '06': [
    {
      src: 'assets/department-dormancy-exchange-cinema.webp',
      alt: 'The shoulder and back circuits each have their own supply and return connections and a sealed coil submerged in the algae culture.',
    }, {
      src: 'assets/department-dormancy-starter.webp?v=section-cinema',
      alt: 'The kitchen keeps and feeds the mother starter. A portion of active starter goes into a separate bowl of dough for the first meal.',
    }, {
      src: 'assets/department-dormancy-air-cinema.webp',
      alt: 'A branch of the room’s return air passes through the enclosed living root bed and rejoins the room’s circulating air. Outdoor air is supplied separately.',
    },
  ],
  '07': [room],
  '08': [room],
  '09': [room],
  '10': [fitting, ports, {
    src: 'assets/checkin-clinic-plan.webp',
    alt: 'Clinic cutaway with the intake desk, skin suit, algae service bay and care record labeled.',
  }, {
    src: 'assets/checkin-warren-court.webp',
    alt: 'Warren Court courtyard, with the shared kitchen on the left and Living Environments on the right.',
  }],
  '11': [{
    src: 'assets/partner-living-culture.webp',
    alt: 'Close view of the clinic’s primary algae vessel. A suspended green culture surrounds the submerged heat exchanger beneath a visible liquid surface.',
  }, starter, {
    src: 'assets/room-air-original.webp',
    alt: 'The slide’s original close view of the room air system, with exposed roots behind glass below the growing bed.',
  }],
  '12': [{
    src: 'assets/exchange-garment-loop.webp?v=silver-wardrobe',
    alt: 'The two keyed fittings each carry a separate supply and return. Warm garment fluid gives heat to the algae culture through two sealed coils and returns to the suit cooler.',
  }],
  '13': [starter, meal],
  '14': [{...ward, src: 'assets/living-ward-observation.webp?v=silver-wardrobe'}, {
    src: 'assets/living-ward-section.webp',
    alt: 'Architectural section separates the fresh-air supply and exhaust from the room-air route through the maintained living filter.',
    label: 'Section through the dormancy room and living filter',
  }],
  '15': [fitting],
  '16': [{
    src: 'assets/clinic-fitting-portrait.webp?v=silver-wardrobe',
    alt: 'Lin’s bed, with two independent garment lines running through a bedside manifold to the algae vessels and clinic cooling equipment.',
  }],
  '18': [{
    src: 'assets/stay-observation-night.webp?v=silver-wardrobe',
    alt: 'Thursday night seen across the bed, with both garment lines running to the algae tank.',
  }, {
    src: 'assets/stay-observation-sun.webp?v=silver-wardrobe',
    alt: 'Friday afternoon at the algae bay. Sunlight crosses the window and strikes the glass vessel while Lin sleeps.',
  }, {
    src: 'assets/stay-observation-wake.webp?v=silver-wardrobe',
    alt: 'The bedside clock shows 18:00, Lin’s agreed waking time.',
  }],
  '19': [handover],
  '20': [{
    src: 'assets/friday-matched-sun.webp?v=silver-wardrobe',
    alt: 'Friday at 3 pm in sun. The shoulders stay with the algae tank and the back route runs to clinic cooling.',
  }, {...record, src: 'assets/friday-record-study.webp'}, {
    src: 'assets/friday-matched-cloud.webp?v=silver-wardrobe',
    alt: 'The same Friday afternoon in overcast light, with both circuits routed to the algae tank.',
  }],
  '21': [record],
  '22': [room],
  '23': [{
    src: 'assets/reference-compression-cradle.webp',
    alt: 'Overhead view of an orange-clad figure resting among padded white forms in Lucy McRae’s Compression Cradle.',
  }, {
    src: 'assets/reference-weighted-garment.webp',
    alt: 'Close view of buckles, fabric, and padding in a Lucy McRae wearable study.',
  }, {
    src: 'assets/reference-handwritten-study.webp',
    alt: 'Handwritten speculative treatment form with front and back body diagrams.',
  }, {
    src: 'assets/reference-pigment-study.webp',
    alt: 'Two pale forms with streams of purple and pink material.',
  }, instituteOfIsolation, {
    src: 'assets/reference-body-diagram.webp',
    alt: 'Technical drawings of three full-body configurations for a wearable study.',
  }],
};

export const photographyReferences = [
  {
    src: 'assets/reference-wrapping-study.webp',
    alt: 'Two attendants wrap a reclining person in a transparent pneumatic garment in a lab.',
    title: 'Swallowable Parfum Live Lab',
    credit: 'Artist’s project archive',
    url: 'https://www.lucymcrae.net/swallowable-parfum/',
  },
  {
    src: 'assets/reference-future-survival-kit.webp',
    alt: 'Close-up photograph of ochre fabric, buckles and straps worn around the legs.',
    title: 'Future Survival Kit',
    credit: 'Photo by Ariel Fisher',
    url: 'https://www.lucymcrae.net/future-survival-kit',
  },
  {
    src: 'assets/reference-future-day-spa.webp',
    alt: 'A reclining figure beneath a reflective membrane stretched into radiating creases.',
    title: 'Future Day Spa',
    credit: 'Artist’s project archive',
    url: 'https://www.lucymcrae.net/future-day-spa',
  },
];

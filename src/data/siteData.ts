export type ChapterId =
  | 'hero'
  | 'creed'
  | 'work'
  | 'craft'
  | 'process'
  | 'contact'
  | 'footer';

export type AnchorKey = 'sword' | 'wings' | 'cloth' | 'head';

export interface CameraPreset {
  pos: [number, number, number];
  look: [number, number, number];
  angelX?: number;
  angelY?: number;
  angelRotY?: number;
  wingSpread?: number;
  haloAlpha?: number;
  rayAlpha?: number;
  silkAlpha?: number;
}

export interface WorkItem {
  id: string;
  num: string;
  name: string;
  bgWord: string;
  summary: string;
  scope: string;
  year: string;
  tags: string[];
  align: 'left' | 'right';
  showStartCta?: boolean;
  camera: CameraPreset;
}

export interface CraftItem {
  id: string;
  num: string;
  part: string;
  title: string;
  description: string;
  items: string[];
  align: 'left' | 'right';
  anchorKey: AnchorKey;
  camera: CameraPreset;
}

export interface ProcessStep {
  num: string;
  weeks: string;
  roman: string;
  title: string;
  description: string;
}

export const WORK_ITEMS: WorkItem[] = [
  {
    id: 'nocturne',
    num: '01',
    name: 'NOCTURNE AUDIO',
    bgWord: 'NOCTURNE',
    summary:
      'A headphone brand that sounds like three in the morning. We gave it a mark you can hear.',
    scope: 'Identity and launch film',
    year: '2026',
    tags: ['Naming', 'Mark and type', 'Launch film', 'Sound logo'],
    align: 'right',
    camera: {
      pos: [0.18, 0.18, 6.75],
      look: [0.18, 0.18, 0],
      angelX: -1.05,
      angelY: 0,
      angelRotY: 0.14,
      wingSpread: 0.74,
      haloAlpha: 0.48,
      rayAlpha: 0.45,
      silkAlpha: 1.0,
    },
  },
  {
    id: 'ferrous',
    num: '02',
    name: 'FERROUS CYCLES',
    bgWord: 'FERROUS',
    summary:
      'A steel bicycle you can take apart in the browser, bolt by bolt, then order as you built it.',
    scope: 'Live 3D site',
    year: '2026',
    tags: ['Real-time 3D', 'Configurator', 'Art direction', 'Build'],
    align: 'left',
    camera: {
      pos: [-0.18, 0.18, 6.75],
      look: [-0.18, 0.18, 0],
      angelX: 1.05,
      angelY: 0,
      angelRotY: -0.14,
      wingSpread: 0.68,
      haloAlpha: 0.35,
      rayAlpha: 0.42,
      silkAlpha: 0.9,
    },
  },
  {
    id: 'vesper',
    num: '03',
    name: 'VESPER HOTEL',
    bgWord: 'VESPER',
    summary:
      'Forty rooms and one evening sky. Every key card, sign and matchbook is drawn from it.',
    scope: 'Brand world',
    year: '2025',
    tags: ['Identity', 'Signage', 'Print', 'Site'],
    align: 'right',
    camera: {
      pos: [0.16, 0.16, 6.65],
      look: [0.16, 0.16, 0],
      angelX: -1.02,
      angelY: 0,
      angelRotY: 0.16,
      wingSpread: 0.62,
      haloAlpha: 0.68,
      rayAlpha: 0.56,
      silkAlpha: 0.85,
    },
  },
  {
    id: 'tempest',
    num: '04',
    name: 'TEMPEST OUTERWEAR',
    bgWord: 'TEMPEST',
    summary:
      'Shot in real rain, on purpose. The jacket was the only dry thing on set.',
    scope: 'Campaign film',
    year: '2025',
    tags: ['Concept', 'Direction', 'Edit and grade', 'Cutdowns'],
    align: 'left',
    camera: {
      pos: [-0.18, 0.18, 6.8],
      look: [-0.18, 0.18, 0],
      angelX: 1.02,
      angelY: 0,
      angelRotY: -0.16,
      wingSpread: 0.86,
      haloAlpha: 0.44,
      rayAlpha: 0.68,
      silkAlpha: 1.05,
    },
  },
  {
    id: 'plume',
    num: '05',
    name: 'PLUME AERIAL',
    bgWord: 'PLUME',
    summary:
      'A drone show company needed a logo that could fly. So it does.',
    scope: 'Motion system',
    year: '2025',
    tags: ['Logo motion', 'Show titles', 'Toolkit', 'Sound'],
    align: 'right',
    showStartCta: true,
    camera: {
      pos: [0.18, 0.18, 6.8],
      look: [0.18, 0.18, 0],
      angelX: -1.0,
      angelY: 0,
      angelRotY: 0.1,
      wingSpread: 1.05,
      haloAlpha: 0.95,
      rayAlpha: 0.82,
      silkAlpha: 1.0,
    },
  },
];

export const CRAFT_ITEMS: CraftItem[] = [
  {
    id: 'sword',
    num: '01',
    part: 'THE SWORD',
    title: 'IDENTITY',
    description:
      'The thing you carry into every room. Names, marks, type and the rules that keep them sharp.',
    items: ['Naming', 'Marks and type', 'Guidelines', 'Packaging'],
    align: 'right',
    anchorKey: 'sword',
    camera: {
      pos: [0.58, -0.18, 2.38],
      look: [0.88, -0.22, 0.25],
      angelX: 0,
      angelY: 0,
      angelRotY: 0.08,
      wingSpread: 0.56,
      haloAlpha: 0.25,
      rayAlpha: 0.15,
      silkAlpha: 0.15,
    },
  },
  {
    id: 'wings',
    num: '02',
    part: 'THE WINGS',
    title: 'MOTION',
    description:
      'What makes a still thing feel alive. Launch films, title sequences, logo motion and the sound under them.',
    items: ['Launch films', 'Title design', 'Logo motion', 'Sound'],
    align: 'left',
    anchorKey: 'wings',
    camera: {
      pos: [-0.62, 1.52, 2.75],
      look: [-0.80, 1.46, 0.0],
      angelX: 0,
      angelY: 0,
      angelRotY: -0.08,
      wingSpread: 0.96,
      haloAlpha: 0.35,
      rayAlpha: 0.72,
      silkAlpha: 0.22,
    },
  },
  {
    id: 'cloth',
    num: '03',
    part: 'THE CLOTH',
    title: 'LIVE 3D',
    description:
      'Sites and installations that answer back. Real-time 3D in the browser, built to run on the phone in your hand.',
    items: ['Web experiences', 'Configurators', 'Installations', 'Performance'],
    align: 'right',
    anchorKey: 'cloth',
    camera: {
      pos: [0.35, -0.74, 2.25],
      look: [0.42, -0.76, 0.22],
      angelX: 0,
      angelY: 0,
      angelRotY: 0.1,
      wingSpread: 0.58,
      haloAlpha: 0.2,
      rayAlpha: 0.12,
      silkAlpha: 0.12,
    },
  },
  {
    id: 'head',
    num: '04',
    part: 'THE BOWED HEAD',
    title: 'DIRECTION',
    description:
      'One idea, held all the way through. Strategy, art direction and the nerve to cut what does not serve it.',
    items: ['Strategy', 'Art direction', 'Campaign concepts', 'The edit'],
    align: 'left',
    anchorKey: 'head',
    camera: {
      pos: [-0.45, 1.54, 1.98],
      look: [-0.36, 1.50, 0.22],
      angelX: 0,
      angelY: 0,
      angelRotY: -0.08,
      wingSpread: 0.78,
      haloAlpha: 1.0,
      rayAlpha: 0.68,
      silkAlpha: 0.2,
    },
  },
];

export const PROCESS_STEPS: ProcessStep[] = [
  {
    num: '01',
    weeks: 'WEEKS 1 TO 2',
    roman: 'I',
    title: 'LISTEN',
    description:
      'Two weeks of questions before one sketch. We are looking for the single true thing about you.',
  },
  {
    num: '02',
    weeks: 'WEEKS 3 TO 5',
    roman: 'II',
    title: 'DRAW',
    description:
      'Three directions, each built far enough to judge. You pick one. We burn the other two.',
  },
  {
    num: '03',
    weeks: 'WEEKS 6 TO 11',
    roman: 'III',
    title: 'BUILD',
    description:
      'A small team, a cut every day and a link you can open at any hour. No big reveal.',
  },
  {
    num: '04',
    weeks: 'WEEK 12 ON',
    roman: 'IV',
    title: 'RAISE',
    description:
      'Launch is not a handoff. We stay until the mark holds its own weight in the dark.',
  },
];

export const CHAPTER_SKY_DIM: Record<ChapterId, number> = {
  hero: 0,
  creed: 0.16,
  work: 0.12,
  craft: 0.34,
  process: 0.28,
  contact: 0.10,
  footer: 0.24,
};

export const STATIC_CAMERA_PRESETS: Record<
  'hero' | 'creed' | 'craftIntro' | 'process' | 'contact' | 'footer',
  CameraPreset
> = {
  hero: {
    pos: [0.05, 0.56, 5.42],
    look: [0.0, 0.54, 0],
    angelX: 0.18,
    angelY: 0.0,
    angelRotY: 0.0,
    wingSpread: 0.92,
    haloAlpha: 1.0,
    rayAlpha: 0.72,
    silkAlpha: 1.0,
  },
  creed: {
    pos: [-0.22, 0.78, 3.95],
    look: [-0.15, 0.72, 0],
    angelX: 0.55,
    angelY: 0.0,
    angelRotY: -0.06,
    wingSpread: 0.94,
    haloAlpha: 0.45,
    rayAlpha: 0.74,
    silkAlpha: 0.75,
  },
  craftIntro: {
    pos: [-0.32, 0.48, 4.95],
    look: [-0.24, 0.35, 0],
    angelX: 0.95,
    angelY: 0.0,
    angelRotY: -0.1,
    wingSpread: 0.85,
    haloAlpha: 0.32,
    rayAlpha: 0.58,
    silkAlpha: 0.68,
  },
  process: {
    pos: [-0.22, 0.42, 5.65],
    look: [0, 0.24, 0],
    angelX: 0.95,
    angelY: 0.0,
    angelRotY: -0.12,
    wingSpread: 0.78,
    haloAlpha: 0.28,
    rayAlpha: 0.42,
    silkAlpha: 0.55,
  },
  contact: {
    pos: [0.32, 0.32, 5.6],
    look: [0.28, 0.24, 0],
    angelX: -0.92,
    angelY: 0.0,
    angelRotY: 0.08,
    wingSpread: 0.82,
    haloAlpha: 0.96,
    rayAlpha: 0.76,
    silkAlpha: 0.88,
  },
  footer: {
    pos: [0, 0.28, 5.75],
    look: [0, 0.24, 0],
    angelX: 0,
    angelY: 0.0,
    angelRotY: 0,
    wingSpread: 0.9,
    haloAlpha: 0.98,
    rayAlpha: 0.78,
    silkAlpha: 0.95,
  },
};

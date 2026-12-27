export type StickerCategory = 'All' | 'Math' | 'Physics' | 'Chemistry' | 'Biology' | 'Stamps';

export interface StickerItem {
  id: string;
  label: string;
  category: Exclude<StickerCategory, 'All'>;
  keywords: string[];
  width: number;
  height: number;
  svg: string;
}

export function stickerToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const S = (inner: string, w = 160, h = 160) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none">${inner}</svg>`;

export const STICKER_CATEGORIES: StickerCategory[] = [
  'All',
  'Math',
  'Physics',
  'Chemistry',
  'Biology',
  'Stamps',
];

export const STICKER_LIBRARY: StickerItem[] = [
  // ---- MATH ----
  {
    id: 'math-cube',
    label: '3D Cube',
    category: 'Math',
    keywords: ['cube', '3d', 'solid', 'geometry', 'volume'],
    width: 150,
    height: 150,
    svg: S(`
      <polygon points="80,22 132,50 80,78 28,50" fill="#dbeafe" stroke="#1d4ed8" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="28,50 80,78 80,136 28,108" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="132,50 80,78 80,136 132,108" fill="#93c5fd" stroke="#1d4ed8" stroke-width="3.5" stroke-linejoin="round"/>
      <line x1="80" y1="22" x2="80" y2="80" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="5 4" opacity="0.5"/>
    `),
  },
  {
    id: 'math-cylinder',
    label: 'Cylinder',
    category: 'Math',
    keywords: ['cylinder', '3d', 'solid', 'geometry', 'volume'],
    width: 140,
    height: 160,
    svg: S(`
      <path d="M32,42 L32,122 A48,18 0 0,0 128,122 L128,42 Z" fill="#dcfce7" stroke="#15803d" stroke-width="3.5"/>
      <ellipse cx="80" cy="42" rx="48" ry="18" fill="#bbf7d0" stroke="#15803d" stroke-width="3.5"/>
      <path d="M32,122 A48,18 0 0,1 128,122" stroke="#15803d" stroke-width="2" stroke-dasharray="5 4" opacity="0.6"/>
    `),
  },
  {
    id: 'math-cone',
    label: 'Cone',
    category: 'Math',
    keywords: ['cone', '3d', 'solid', 'geometry'],
    width: 140,
    height: 160,
    svg: S(`
      <path d="M80,22 L30,126 A50,16 0 0,0 130,126 Z" fill="#fef3c7" stroke="#b45309" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M30,126 A50,16 0 0,1 130,126" stroke="#b45309" stroke-width="2" stroke-dasharray="5 4"/>
      <line x1="80" y1="22" x2="80" y2="126" stroke="#b45309" stroke-width="2" stroke-dasharray="4 4"/>
      <line x1="80" y1="126" x2="130" y2="126" stroke="#b45309" stroke-width="2.5"/>
      <text x="100" y="121" fill="#92400e" font-size="14" font-family="Georgia,serif" font-style="italic">r</text>
      <text x="66" y="84" fill="#92400e" font-size="14" font-family="Georgia,serif" font-style="italic">h</text>
    `),
  },
  {
    id: 'math-sphere',
    label: 'Sphere',
    category: 'Math',
    keywords: ['sphere', 'ball', '3d', 'geometry'],
    width: 140,
    height: 140,
    svg: S(`
      <defs>
        <radialGradient id="sp" cx="35%" cy="32%" r="70%">
          <stop offset="0%" stop-color="#f3e8ff"/>
          <stop offset="65%" stop-color="#c084fc"/>
          <stop offset="100%" stop-color="#7e22ce"/>
        </radialGradient>
      </defs>
      <circle cx="80" cy="80" r="56" fill="url(#sp)" stroke="#6b21a8" stroke-width="3"/>
      <ellipse cx="80" cy="80" rx="56" ry="18" stroke="#581c87" stroke-width="2" stroke-dasharray="5 4"/>
      <line x1="80" y1="80" x2="136" y2="80" stroke="#ffffff" stroke-width="2.5"/>
    `),
  },
  {
    id: 'math-right-tri',
    label: 'Right Triangle',
    category: 'Math',
    keywords: ['triangle', 'pythagoras', 'angle', 'trigonometry'],
    width: 170,
    height: 140,
    svg: S(`
      <polygon points="30,126 144,126 30,26" fill="#e0f2fe" stroke="#0369a1" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="30" y="108" width="18" height="18" stroke="#0369a1" stroke-width="2.5"/>
      <text x="80" y="146" fill="#0c4a6e" font-size="16" font-weight="bold" font-family="Georgia,serif" font-style="italic">b</text>
      <text x="12" y="82" fill="#0c4a6e" font-size="16" font-weight="bold" font-family="Georgia,serif" font-style="italic">a</text>
      <text x="95" y="70" fill="#0c4a6e" font-size="16" font-weight="bold" font-family="Georgia,serif" font-style="italic">c</text>
    `, 170, 156),
  },
  {
    id: 'math-axes',
    label: 'Coordinate Axes',
    category: 'Math',
    keywords: ['graph', 'axes', 'xy', 'coordinate'],
    width: 170,
    height: 170,
    svg: S(`
      <line x1="16" y1="80" x2="144" y2="80" stroke="#1e293b" stroke-width="3"/>
      <polygon points="148,80 136,74 136,86" fill="#1e293b"/>
      <line x1="80" y1="144" x2="80" y2="16" stroke="#1e293b" stroke-width="3"/>
      <polygon points="80,12 74,24 86,24" fill="#1e293b"/>
      <text x="138" y="102" fill="#1e293b" font-size="16" font-family="Georgia,serif" font-style="italic">x</text>
      <text x="92" y="28" fill="#1e293b" font-size="16" font-family="Georgia,serif" font-style="italic">y</text>
      <circle cx="80" cy="80" r="3.5" fill="#2563eb"/>
    `),
  },
  {
    id: 'math-angle',
    label: 'Angle Arc θ',
    category: 'Math',
    keywords: ['angle', 'theta', 'degree', 'geometry'],
    width: 160,
    height: 130,
    svg: S(`
      <line x1="26" y1="108" x2="142" y2="108" stroke="#1e293b" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="26" y1="108" x2="112" y2="28" stroke="#1e293b" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M68,108 A42,42 0 0,0 56,79" stroke="#e11d48" stroke-width="3" fill="rgba(225,29,72,0.12)"/>
      <text x="72" y="92" fill="#be123c" font-size="18" font-family="Georgia,serif" font-style="italic">θ</text>
    `, 160, 130),
  },

  // ---- PHYSICS ----
  {
    id: 'phy-resistor',
    label: 'Resistor',
    category: 'Physics',
    keywords: ['circuit', 'resistor', 'ohm', 'electricity'],
    width: 170,
    height: 80,
    svg: S(`
      <line x1="8" y1="40" x2="36" y2="40" stroke="#1e293b" stroke-width="3.5"/>
      <polyline points="36,40 46,20 62,60 78,20 94,60 110,20 124,40" stroke="#dc2626" stroke-width="3.5" stroke-linejoin="round" fill="none"/>
      <line x1="124" y1="40" x2="162" y2="40" stroke="#1e293b" stroke-width="3.5"/>
      <text x="76" y="16" fill="#991b1b" font-size="14" font-weight="bold" font-family="sans-serif">R</text>
    `, 170, 80),
  },
  {
    id: 'phy-battery',
    label: 'Battery Cell',
    category: 'Physics',
    keywords: ['circuit', 'battery', 'voltage', 'power'],
    width: 150,
    height: 90,
    svg: S(`
      <line x1="10" y1="45" x2="64" y2="45" stroke="#1e293b" stroke-width="3.5"/>
      <line x1="64" y1="18" x2="64" y2="72" stroke="#1e293b" stroke-width="3.5"/>
      <line x1="84" y1="30" x2="84" y2="60" stroke="#1e293b" stroke-width="5"/>
      <line x1="84" y1="45" x2="140" y2="45" stroke="#1e293b" stroke-width="3.5"/>
      <text x="48" y="26" fill="#dc2626" font-size="18" font-weight="bold">+</text>
      <text x="90" y="28" fill="#2563eb" font-size="20" font-weight="bold">−</text>
    `, 150, 90),
  },
  {
    id: 'phy-bulb',
    label: 'Light Bulb',
    category: 'Physics',
    keywords: ['circuit', 'bulb', 'lamp', 'electricity'],
    width: 130,
    height: 110,
    svg: S(`
      <line x1="8" y1="55" x2="36" y2="55" stroke="#1e293b" stroke-width="3.5"/>
      <line x1="94" y1="55" x2="122" y2="55" stroke="#1e293b" stroke-width="3.5"/>
      <circle cx="65" cy="55" r="29" fill="#fef9c3" stroke="#ca8a04" stroke-width="3.5"/>
      <line x1="45" y1="35" x2="85" y2="75" stroke="#ca8a04" stroke-width="3"/>
      <line x1="85" y1="35" x2="45" y2="75" stroke="#ca8a04" stroke-width="3"/>
    `, 130, 110),
  },
  {
    id: 'phy-pulley',
    label: 'Pulley',
    category: 'Physics',
    keywords: ['pulley', 'mechanics', 'force', 'rope'],
    width: 140,
    height: 170,
    svg: S(`
      <rect x="34" y="10" width="72" height="10" rx="3" fill="#475569"/>
      <line x1="70" y1="20" x2="70" y2="56" stroke="#334155" stroke-width="4"/>
      <line x1="42" y1="56" x2="42" y2="122" stroke="#b45309" stroke-width="3"/>
      <line x1="98" y1="56" x2="98" y2="136" stroke="#b45309" stroke-width="3"/>
      <circle cx="70" cy="56" r="28" fill="#e2e8f0" stroke="#334155" stroke-width="4"/>
      <circle cx="70" cy="56" r="6" fill="#334155"/>
      <rect x="26" y="122" width="32" height="28" rx="4" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="2.5"/>
      <rect x="82" y="136" width="32" height="26" rx="4" fill="#fecaca" stroke="#b91c1c" stroke-width="2.5"/>
    `, 140, 170),
  },
  {
    id: 'phy-lens',
    label: 'Convex Lens',
    category: 'Physics',
    keywords: ['lens', 'optics', 'light', 'convex'],
    width: 160,
    height: 150,
    svg: S(`
      <line x1="12" y1="75" x2="148" y2="75" stroke="#64748b" stroke-width="1.8" stroke-dasharray="5 4"/>
      <path d="M80,18 Q118,75 80,132 Q42,75 80,18 Z" fill="rgba(125,211,252,0.45)" stroke="#0284c7" stroke-width="3"/>
      <circle cx="34" cy="75" r="3.5" fill="#dc2626"/>
      <circle cx="126" cy="75" r="3.5" fill="#dc2626"/>
      <text x="28" y="96" fill="#dc2626" font-size="13" font-weight="bold">F</text>
      <text x="122" y="96" fill="#dc2626" font-size="13" font-weight="bold">F</text>
    `, 160, 150),
  },
  {
    id: 'phy-vector',
    label: 'Force Vector',
    category: 'Physics',
    keywords: ['vector', 'force', 'arrow', 'velocity'],
    width: 160,
    height: 100,
    svg: S(`
      <line x1="20" y1="76" x2="132" y2="28" stroke="#2563eb" stroke-width="5" stroke-linecap="round"/>
      <polygon points="144,22 120,22 128,42" fill="#2563eb"/>
      <text x="68" y="38" fill="#1d4ed8" font-size="22" font-weight="bold" font-family="Georgia,serif" font-style="italic">F</text>
      <line x1="69" y1="18" x2="86" y2="18" stroke="#1d4ed8" stroke-width="2.2" stroke-linecap="round"/>
      <polyline points="82,14 87,18 82,22" stroke="#1d4ed8" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    `, 160, 100),
  },
  {
    id: 'phy-magnet',
    label: 'Bar Magnet',
    category: 'Physics',
    keywords: ['magnet', 'north', 'south', 'magnetic'],
    width: 170,
    height: 70,
    svg: S(`
      <rect x="15" y="18" width="70" height="36" rx="4" fill="#ef4444" stroke="#991b1b" stroke-width="2.5"/>
      <rect x="85" y="18" width="70" height="36" rx="4" fill="#3b82f6" stroke="#1e40af" stroke-width="2.5"/>
      <text x="50" y="42" text-anchor="middle" fill="#fff" font-size="18" font-weight="bold" font-family="sans-serif">N</text>
      <text x="120" y="42" text-anchor="middle" fill="#fff" font-size="18" font-weight="bold" font-family="sans-serif">S</text>
    `, 170, 70),
  },

  // ---- CHEMISTRY ----
  {
    id: 'chem-beaker',
    label: 'Beaker',
    category: 'Chemistry',
    keywords: ['beaker', 'lab', 'chemistry', 'liquid'],
    width: 130,
    height: 150,
    svg: S(`
      <path d="M28,28 L34,126 A10,10 0 0,0 44,134 L94,134 A10,10 0 0,0 104,126 L108,28" fill="#f0f9ff" stroke="#334155" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M32,78 L106,78 L104,125 A9,9 0 0,1 94,133 L44,133 A9,9 0 0,1 34,125 Z" fill="#38bdf8" opacity="0.65"/>
      <line x1="22" y1="28" x2="112" y2="28" stroke="#334155" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="46" y1="60" x2="58" y2="60" stroke="#475569" stroke-width="2"/>
      <line x1="46" y1="84" x2="58" y2="84" stroke="#475569" stroke-width="2"/>
      <line x1="46" y1="108" x2="58" y2="108" stroke="#475569" stroke-width="2"/>
      <circle cx="66" cy="96" r="4" fill="#fff" opacity="0.8"/>
      <circle cx="80" cy="112" r="3" fill="#fff" opacity="0.8"/>
    `, 130, 150),
  },
  {
    id: 'chem-flask',
    label: 'Conical Flask',
    category: 'Chemistry',
    keywords: ['flask', 'erlenmeyer', 'lab', 'chemistry'],
    width: 140,
    height: 160,
    svg: S(`
      <path d="M56,22 L56,56 L22,126 A10,10 0 0,0 32,140 L108,140 A10,10 0 0,0 118,126 L84,56 L84,22" fill="#f0fdf4" stroke="#334155" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M36,96 L104,96 L117,125 A9,9 0 0,1 108,139 L32,139 A9,9 0 0,1 23,125 Z" fill="#4ade80" opacity="0.65"/>
      <line x1="48" y1="22" x2="92" y2="22" stroke="#334155" stroke-width="4" stroke-linecap="round"/>
      <circle cx="62" cy="114" r="4" fill="#fff" opacity="0.85"/>
      <circle cx="78" cy="122" r="3" fill="#fff" opacity="0.85"/>
    `, 140, 160),
  },
  {
    id: 'chem-benzene',
    label: 'Benzene Ring',
    category: 'Chemistry',
    keywords: ['benzene', 'organic', 'hexagon', 'carbon'],
    width: 140,
    height: 140,
    svg: S(`
      <polygon points="70,16 118,43 118,97 70,124 22,97 22,43" fill="rgba(241,245,249,0.5)" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="70" cy="70" r="30" stroke="#2563eb" stroke-width="3.5"/>
    `, 140, 140),
  },
  {
    id: 'chem-atom',
    label: 'Atom Model',
    category: 'Chemistry',
    keywords: ['atom', 'electron', 'nucleus', 'orbit'],
    width: 150,
    height: 150,
    svg: S(`
      <ellipse cx="75" cy="75" rx="60" ry="22" stroke="#2563eb" stroke-width="2.5" transform="rotate(0 75 75)"/>
      <ellipse cx="75" cy="75" rx="60" ry="22" stroke="#7c3aed" stroke-width="2.5" transform="rotate(60 75 75)"/>
      <ellipse cx="75" cy="75" rx="60" ry="22" stroke="#0891b2" stroke-width="2.5" transform="rotate(120 75 75)"/>
      <circle cx="75" cy="75" r="10" fill="#ef4444"/>
      <circle cx="135" cy="75" r="4.5" fill="#2563eb"/>
      <circle cx="45" cy="23" r="4.5" fill="#7c3aed"/>
      <circle cx="45" cy="127" r="4.5" fill="#0891b2"/>
    `, 150, 150),
  },

  // ---- BIOLOGY ----
  {
    id: 'bio-cell',
    label: 'Animal Cell',
    category: 'Biology',
    keywords: ['cell', 'biology', 'nucleus', 'animal'],
    width: 160,
    height: 140,
    svg: S(`
      <path d="M26,74 C20,38 56,14 96,20 C132,26 146,56 138,88 C130,118 92,130 56,120 C32,114 30,96 26,74 Z" fill="#fce7f3" stroke="#be185d" stroke-width="3.5"/>
      <circle cx="78" cy="68" r="22" fill="#f9a8d4" stroke="#9d174d" stroke-width="2.5"/>
      <circle cx="80" cy="68" r="8" fill="#831843"/>
      <ellipse cx="48" cy="52" rx="10" ry="5" transform="rotate(-25 48 52)" fill="#fb923c" stroke="#c2410c" stroke-width="1.5"/>
      <ellipse cx="114" cy="90" rx="10" ry="5" transform="rotate(30 114 90)" fill="#fb923c" stroke="#c2410c" stroke-width="1.5"/>
      <circle cx="112" cy="46" r="5" fill="#38bdf8"/>
    `, 160, 140),
  },
  {
    id: 'bio-plant-cell',
    label: 'Plant Cell',
    category: 'Biology',
    keywords: ['plant', 'cell', 'biology', 'chloroplast'],
    width: 160,
    height: 130,
    svg: S(`
      <rect x="14" y="16" width="132" height="98" rx="18" fill="#dcfce7" stroke="#15803d" stroke-width="5"/>
      <rect x="24" y="26" width="112" height="78" rx="12" fill="#bbf7d0" stroke="#16a34a" stroke-width="2"/>
      <path d="M58,42 C82,36 122,42 122,68 C122,92 84,96 62,88 C52,84 52,48 58,42 Z" fill="#bae6fd" stroke="#0284c7" stroke-width="2"/>
      <circle cx="42" cy="64" r="13" fill="#c084fc" stroke="#7e22ce" stroke-width="2"/>
      <ellipse cx="48" cy="36" rx="9" ry="4.5" fill="#22c55e" stroke="#14532d" stroke-width="1.5"/>
      <ellipse cx="110" cy="36" rx="9" ry="4.5" fill="#22c55e" stroke="#14532d" stroke-width="1.5"/>
      <ellipse cx="46" cy="94" rx="9" ry="4.5" fill="#22c55e" stroke="#14532d" stroke-width="1.5"/>
    `, 160, 130),
  },
  {
    id: 'bio-dna',
    label: 'DNA Helix',
    category: 'Biology',
    keywords: ['dna', 'genetics', 'helix', 'biology'],
    width: 110,
    height: 160,
    svg: S(`
      <path d="M26,16 C86,44 26,84 86,112 C62,128 38,140 26,146" stroke="#2563eb" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M84,16 C24,44 84,84 24,112 C48,128 72,140 84,146" stroke="#dc2626" stroke-width="4.5" stroke-linecap="round"/>
      <line x1="36" y1="28" x2="74" y2="28" stroke="#f59e0b" stroke-width="3.5"/>
      <line x1="48" y1="48" x2="62" y2="48" stroke="#16a34a" stroke-width="3.5"/>
      <line x1="36" y1="74" x2="74" y2="74" stroke="#f59e0b" stroke-width="3.5"/>
      <line x1="48" y1="96" x2="62" y2="96" stroke="#16a34a" stroke-width="3.5"/>
      <line x1="36" y1="122" x2="74" y2="122" stroke="#f59e0b" stroke-width="3.5"/>
    `, 110, 160),
  },

  // ---- TEACHING STAMPS ----
  {
    id: 'stamp-check',
    label: 'Checkmark',
    category: 'Stamps',
    keywords: ['check', 'correct', 'done', 'good'],
    width: 110,
    height: 110,
    svg: S(`
      <circle cx="55" cy="55" r="46" fill="#22c55e" stroke="#15803d" stroke-width="4"/>
      <polyline points="32,57 48,72 79,38" stroke="#ffffff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    `, 110, 110),
  },
  {
    id: 'stamp-star',
    label: 'Gold Star',
    category: 'Stamps',
    keywords: ['star', 'reward', 'great', 'award'],
    width: 120,
    height: 120,
    svg: S(`
      <polygon points="60,12 74,43 108,46 82,69 90,104 60,86 30,104 38,69 12,46 46,43" fill="#facc15" stroke="#ca8a04" stroke-width="4" stroke-linejoin="round"/>
    `, 120, 120),
  },
  {
    id: 'stamp-key',
    label: 'Key Point',
    category: 'Stamps',
    keywords: ['key', 'point', 'important', 'stamp'],
    width: 190,
    height: 68,
    svg: S(`
      <rect x="6" y="8" width="178" height="52" rx="14" fill="#dbeafe" stroke="#2563eb" stroke-width="3.5"/>
      <text x="95" y="42" text-anchor="middle" fill="#1e40af" font-size="22" font-weight="800" font-family="sans-serif" letter-spacing="0.5">KEY POINT</text>
    `, 190, 68),
  },
  {
    id: 'stamp-exam',
    label: 'Exam Tip',
    category: 'Stamps',
    keywords: ['exam', 'tip', 'test', 'important'],
    width: 184,
    height: 68,
    svg: S(`
      <rect x="6" y="8" width="172" height="52" rx="14" fill="#fee2e2" stroke="#dc2626" stroke-width="3.5"/>
      <text x="92" y="42" text-anchor="middle" fill="#991b1b" font-size="22" font-weight="800" font-family="sans-serif" letter-spacing="0.5">EXAM TIP ★</text>
    `, 184, 68),
  },
  {
    id: 'stamp-homework',
    label: 'Homework',
    category: 'Stamps',
    keywords: ['homework', 'assignment', 'task', 'stamp'],
    width: 196,
    height: 68,
    svg: S(`
      <rect x="6" y="8" width="184" height="52" rx="14" fill="#f3e8ff" stroke="#7c3aed" stroke-width="3.5"/>
      <text x="98" y="42" text-anchor="middle" fill="#5b21b6" font-size="21" font-weight="800" font-family="sans-serif" letter-spacing="0.5">HOMEWORK</text>
    `, 196, 68),
  },
  {
    id: 'stamp-great',
    label: 'Great Work!',
    category: 'Stamps',
    keywords: ['great', 'work', 'praise', 'badge'],
    width: 204,
    height: 68,
    svg: S(`
      <rect x="6" y="8" width="192" height="52" rx="26" fill="#dcfce7" stroke="#16a34a" stroke-width="3.5"/>
      <text x="102" y="42" text-anchor="middle" fill="#166534" font-size="21" font-weight="800" font-family="sans-serif">GREAT WORK!</text>
    `, 204, 68),
  },
];

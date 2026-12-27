import type { BoardElement, ConnectorElement, PageBackground, ShapeElement, StickyElement, TextElement } from '../types/board';
import { createId } from '../utils/id';

export type TemplateCategory = 'All' | 'Teaching' | 'Planning' | 'Diagrams' | 'Math & Science';

export interface BoardTemplate {
  id: string;
  name: string;
  category: Exclude<TemplateCategory, 'All'>;
  description: string;
  accent: string;
  background?: Partial<PageBackground>;
  build: () => BoardElement[];
}

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'All',
  'Teaching',
  'Planning',
  'Diagrams',
  'Math & Science',
];

function txt(
  x: number,
  y: number,
  w: number,
  h: number,
  html: string,
  fontSize = 20,
  align: TextElement['textAlign'] = 'left',
  color = 'auto'
): TextElement {
  const now = Date.now();
  return {
    id: createId('txt'),
    type: 'text',
    x,
    y,
    width: w,
    height: h,
    rotation: 0,
    opacity: 1,
    textHtml: html,
    color,
    fontSize,
    fontFamily: 'sans',
    textAlign: align,
    createdAt: now,
    updatedAt: now,
  };
}

function box(
  x: number,
  y: number,
  w: number,
  h: number,
  opts: Partial<ShapeElement> = {}
): ShapeElement {
  const now = Date.now();
  return {
    id: createId('shp'),
    type: 'shape',
    shapeKind: 'roundRect',
    x,
    y,
    width: w,
    height: h,
    rotation: 0,
    opacity: 1,
    strokeColor: '#334155',
    fillColor: 'rgba(241, 245, 249, 0.72)',
    strokeWidth: 2,
    lineStyle: 'solid',
    createdAt: now,
    updatedAt: now,
    ...opts,
  };
}

function sticky(x: number, y: number, w: number, h: number, color: string, textHtml: string): StickyElement {
  const now = Date.now();
  return {
    id: createId('stk'),
    type: 'sticky',
    x,
    y,
    width: w,
    height: h,
    rotation: 0,
    opacity: 1,
    color,
    textHtml,
    fontFamily: 'sans',
    textAlign: 'left',
    createdAt: now,
    updatedAt: now,
  };
}

function arrow(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  opts: Partial<ConnectorElement> = {}
): ConnectorElement {
  const now = Date.now();
  return {
    id: createId('con'),
    type: 'connector',
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    width: Math.max(Math.abs(x2 - x1), 2),
    height: Math.max(Math.abs(y2 - y1), 2),
    startX: x1,
    startY: y1,
    endX: x2,
    endY: y2,
    rotation: 0,
    opacity: 1,
    routing: 'straight',
    startHead: 'none',
    endHead: 'arrow',
    strokeColor: '#475569',
    strokeWidth: 2.4,
    lineStyle: 'solid',
    createdAt: now,
    updatedAt: now,
    ...opts,
  };
}

export const BOARD_TEMPLATES: BoardTemplate[] = [
  {
    id: 'lesson-plan',
    name: 'Blank Lesson Plan',
    category: 'Teaching',
    description: 'Goals, warm-up, main lesson, practice & exit ticket',
    accent: '#2563eb',
    background: { pattern: 'blank' },
    build: () => [
      txt(-560, -310, 800, 48, '<b>Lesson Plan</b>', 32),
      txt(-560, -264, 520, 28, 'Topic: ____________________   Date: ___________   Grade: _____', 15),
      box(-560, -210, 540, 145, { strokeColor: '#2563eb', fillColor: 'rgba(219,234,254,0.6)', textHtml: '<b>Learning Objectives</b><br>• Students will be able to...', textColor: '#1e3a8a', textAlign: 'left', fontSize: 16 }),
      box(20, -210, 540, 145, { strokeColor: '#16a34a', fillColor: 'rgba(220,252,231,0.6)', textHtml: '<b>Warm-Up (5 mins)</b><br>Opening question or hook...', textColor: '#14532d', textAlign: 'left', fontSize: 16 }),
      box(-560, -35, 1120, 185, { strokeColor: '#7c3aed', fillColor: 'rgba(243,232,255,0.55)', textHtml: '<b>Direct Instruction &amp; Guided Practice</b>', textColor: '#581c87', textAlign: 'left', fontSize: 16 }),
      box(-560, 180, 540, 130, { strokeColor: '#ea580c', fillColor: 'rgba(255,237,213,0.65)', textHtml: '<b>Exit Ticket / Check</b>', textColor: '#7c2d12', textAlign: 'left', fontSize: 16 }),
      box(20, 180, 540, 130, { strokeColor: '#475569', fillColor: 'rgba(241,245,249,0.8)', textHtml: '<b>Materials &amp; Homework</b>', textColor: '#1e293b', textAlign: 'left', fontSize: 16 }),
    ],
  },
  {
    id: 'cornell-notes',
    name: 'Cornell Notes Sheet',
    category: 'Teaching',
    description: 'Classic cue column, main notes & bottom summary',
    accent: '#0284c7',
    background: { pattern: 'ruled', gridSpacing: 30 },
    build: () => [
      box(-560, -310, 1120, 72, { shapeKind: 'rect', strokeColor: '#0284c7', fillColor: 'rgba(224,242,254,0.75)', textHtml: '<b>Topic / Chapter Title</b>', textColor: '#0c4a6e', fontSize: 24, textAlign: 'left' }),
      box(-560, -238, 300, 390, { shapeKind: 'rect', strokeColor: '#0284c7', fillColor: 'rgba(248,250,252,0.7)', textHtml: '<b>Cues &amp; Key Questions</b>', textColor: '#0369a1', fontSize: 16, textAlign: 'left' }),
      box(-260, -238, 820, 390, { shapeKind: 'rect', strokeColor: '#0284c7', fillColor: 'rgba(255,255,255,0.2)', textHtml: '<b>Class Notes</b>', textColor: '#334155', fontSize: 16, textAlign: 'left' }),
      box(-560, 152, 1120, 150, { shapeKind: 'rect', strokeColor: '#0284c7', fillColor: 'rgba(224,242,254,0.6)', textHtml: '<b>Summary (in your own words)</b>', textColor: '#0c4a6e', fontSize: 16, textAlign: 'left' }),
    ],
  },
  {
    id: 'mind-map',
    name: 'Mind Map',
    category: 'Diagrams',
    description: 'Central idea branching into 4 colorful sub-topics',
    accent: '#9333ea',
    background: { pattern: 'dotted' },
    build: () => {
      const c = box(-120, -55, 240, 110, { shapeKind: 'ellipse', strokeColor: '#7c3aed', fillColor: '#ede9fe', strokeWidth: 3, textHtml: '<b>Central Topic</b>', textColor: '#4c1d95', fontSize: 22, textAlign: 'center' });
      const b1 = box(-470, -220, 210, 90, { strokeColor: '#2563eb', fillColor: '#dbeafe', textHtml: '<b>Idea 1</b>', textColor: '#1e3a8a', fontSize: 18, textAlign: 'center' });
      const b2 = box(260, -220, 210, 90, { strokeColor: '#16a34a', fillColor: '#dcfce7', textHtml: '<b>Idea 2</b>', textColor: '#14532d', fontSize: 18, textAlign: 'center' });
      const b3 = box(-470, 130, 210, 90, { strokeColor: '#ea580c', fillColor: '#ffedd5', textHtml: '<b>Idea 3</b>', textColor: '#7c2d12', fontSize: 18, textAlign: 'center' });
      const b4 = box(260, 130, 210, 90, { strokeColor: '#db2777', fillColor: '#fce7f3', textHtml: '<b>Idea 4</b>', textColor: '#831843', fontSize: 18, textAlign: 'center' });
      return [
        c, b1, b2, b3, b4,
        arrow(-100, -30, -260, -175, { routing: 'curved', strokeColor: '#2563eb', startBinding: { elementId: c.id, anchor: 'left' }, endBinding: { elementId: b1.id, anchor: 'right' } }),
        arrow(100, -30, 260, -175, { routing: 'curved', strokeColor: '#16a34a', startBinding: { elementId: c.id, anchor: 'right' }, endBinding: { elementId: b2.id, anchor: 'left' } }),
        arrow(-100, 30, -260, 175, { routing: 'curved', strokeColor: '#ea580c', startBinding: { elementId: c.id, anchor: 'left' }, endBinding: { elementId: b3.id, anchor: 'right' } }),
        arrow(100, 30, 260, 175, { routing: 'curved', strokeColor: '#db2777', startBinding: { elementId: c.id, anchor: 'right' }, endBinding: { elementId: b4.id, anchor: 'left' } }),
      ];
    },
  },
  {
    id: 'flowchart-starter',
    name: 'Flowchart Starter',
    category: 'Diagrams',
    description: 'Start → Process → Decision diamond with Yes/No branches',
    accent: '#0891b2',
    background: { pattern: 'grid' },
    build: () => {
      const s = box(-490, -50, 180, 90, { shapeKind: 'roundRect', strokeColor: '#0284c7', fillColor: '#e0f2fe', textHtml: '<b>Start</b>', textColor: '#0c4a6e', fontSize: 18, textAlign: 'center' });
      const p = box(-220, -50, 200, 90, { shapeKind: 'rect', strokeColor: '#334155', fillColor: '#f1f5f9', textHtml: '<b>Step 1</b><br>Process action', textColor: '#0f172a', fontSize: 16, textAlign: 'center' });
      const d = box(80, -85, 170, 160, { shapeKind: 'diamond', strokeColor: '#ca8a04', fillColor: '#fef9c3', textHtml: '<b>Valid?</b>', textColor: '#713f12', fontSize: 16, textAlign: 'center' });
      const y = box(340, -145, 190, 82, { strokeColor: '#16a34a', fillColor: '#dcfce7', textHtml: '<b>Yes → Done</b>', textColor: '#14532d', fontSize: 16, textAlign: 'center' });
      const n = box(340, 55, 190, 82, { strokeColor: '#dc2626', fillColor: '#fee2e2', textHtml: '<b>No → Retry</b>', textColor: '#991b1b', fontSize: 16, textAlign: 'center' });
      return [
        s, p, d, y, n,
        arrow(-310, -5, -220, -5, { startBinding: { elementId: s.id, anchor: 'right' }, endBinding: { elementId: p.id, anchor: 'left' } }),
        arrow(-20, -5, 80, -5, { startBinding: { elementId: p.id, anchor: 'right' }, endBinding: { elementId: d.id, anchor: 'left' } }),
        arrow(165, -85, 340, -104, { routing: 'elbow', strokeColor: '#16a34a', startBinding: { elementId: d.id, anchor: 'top' }, endBinding: { elementId: y.id, anchor: 'left' } }),
        arrow(165, 75, 340, 96, { routing: 'elbow', strokeColor: '#dc2626', startBinding: { elementId: d.id, anchor: 'bottom' }, endBinding: { elementId: n.id, anchor: 'left' } }),
      ];
    },
  },
  {
    id: 'venn-2',
    name: 'Venn Diagram (2 Circles)',
    category: 'Diagrams',
    description: 'Compare and contrast two topics cleanly',
    accent: '#2563eb',
    background: { pattern: 'blank' },
    build: () => [
      txt(-320, -305, 640, 48, '<b>Compare &amp; Contrast</b>', 28, 'center'),
      box(-350, -210, 420, 420, { shapeKind: 'ellipse', strokeColor: '#2563eb', fillColor: 'rgba(59,130,246,0.18)', strokeWidth: 3 }),
      box(-70, -210, 420, 420, { shapeKind: 'ellipse', strokeColor: '#16a34a', fillColor: 'rgba(34,197,94,0.18)', strokeWidth: 3 }),
      txt(-290, -120, 190, 40, '<b>Topic A</b>', 22, 'center', '#1d4ed8'),
      txt(100, -120, 190, 40, '<b>Topic B</b>', 22, 'center', '#15803d'),
      txt(-65, -18, 130, 40, '<b>Both</b>', 20, 'center', '#334155'),
    ],
  },
  {
    id: 'venn-3',
    name: 'Venn Diagram (3 Circles)',
    category: 'Diagrams',
    description: 'Explore overlaps between three ideas or sets',
    accent: '#7c3aed',
    background: { pattern: 'blank' },
    build: () => [
      txt(-300, -320, 600, 42, '<b>3-Set Venn Diagram</b>', 26, 'center'),
      box(-175, -245, 350, 350, { shapeKind: 'ellipse', strokeColor: '#2563eb', fillColor: 'rgba(59,130,246,0.18)', strokeWidth: 3 }),
      box(-295, -55, 350, 350, { shapeKind: 'ellipse', strokeColor: '#ea580c', fillColor: 'rgba(249,115,22,0.18)', strokeWidth: 3 }),
      box(-55, -55, 350, 350, { shapeKind: 'ellipse', strokeColor: '#16a34a', fillColor: 'rgba(34,197,94,0.18)', strokeWidth: 3 }),
      txt(-70, -185, 140, 36, '<b>Set A</b>', 20, 'center', '#1d4ed8'),
      txt(-230, 140, 140, 36, '<b>Set B</b>', 20, 'center', '#c2410c'),
      txt(95, 140, 140, 36, '<b>Set C</b>', 20, 'center', '#15803d'),
    ],
  },
  {
    id: 't-chart',
    name: 'T-Chart / Pros & Cons',
    category: 'Teaching',
    description: 'Two-column comparison layout with crisp dividers',
    accent: '#16a34a',
    background: { pattern: 'ruled' },
    build: () => [
      txt(-400, -305, 800, 48, '<b>Pros &amp; Cons / T-Chart</b>', 28, 'center'),
      box(-540, -230, 520, 64, { strokeColor: '#16a34a', fillColor: '#dcfce7', textHtml: '<b>✓ Pros / Arguments For</b>', textColor: '#14532d', fontSize: 20, textAlign: 'center' }),
      box(20, -230, 520, 64, { strokeColor: '#dc2626', fillColor: '#fee2e2', textHtml: '<b>✗ Cons / Arguments Against</b>', textColor: '#991b1b', fontSize: 20, textAlign: 'center' }),
      box(-540, -166, 520, 440, { shapeKind: 'rect', strokeColor: '#16a34a', fillColor: 'rgba(220,252,231,0.18)' }),
      box(20, -166, 520, 440, { shapeKind: 'rect', strokeColor: '#dc2626', fillColor: 'rgba(254,226,226,0.18)' }),
    ],
  },
  {
    id: 'kwl-chart',
    name: 'KWL Chart',
    category: 'Teaching',
    description: 'Know • Want to Know • Learned reading reflection',
    accent: '#f59e0b',
    background: { pattern: 'blank' },
    build: () => [
      txt(-420, -305, 840, 48, '<b>KWL Reflection Chart</b>', 28, 'center'),
      box(-560, -230, 355, 76, { strokeColor: '#2563eb', fillColor: '#dbeafe', textHtml: '<b>K — What I Know</b>', textColor: '#1e3a8a', fontSize: 19, textAlign: 'center' }),
      box(-177, -230, 355, 76, { strokeColor: '#ca8a04', fillColor: '#fef9c3', textHtml: '<b>W — Want to Know</b>', textColor: '#713f12', fontSize: 19, textAlign: 'center' }),
      box(205, -230, 355, 76, { strokeColor: '#16a34a', fillColor: '#dcfce7', textHtml: '<b>L — What I Learned</b>', textColor: '#14532d', fontSize: 19, textAlign: 'center' }),
      box(-560, -154, 355, 430, { shapeKind: 'rect', strokeColor: '#2563eb', fillColor: 'rgba(219,234,254,0.22)' }),
      box(-177, -154, 355, 430, { shapeKind: 'rect', strokeColor: '#ca8a04', fillColor: 'rgba(254,249,195,0.22)' }),
      box(205, -154, 355, 430, { shapeKind: 'rect', strokeColor: '#16a34a', fillColor: 'rgba(220,252,231,0.22)' }),
    ],
  },
  {
    id: 'kanban-board',
    name: 'Kanban Board',
    category: 'Planning',
    description: 'To Do, In Progress & Done columns with starter notes',
    accent: '#6366f1',
    background: { pattern: 'dotted' },
    build: () => [
      txt(-420, -305, 840, 44, '<b>Project &amp; Task Board</b>', 28, 'center'),
      box(-560, -235, 355, 515, { strokeColor: '#64748b', fillColor: 'rgba(241,245,249,0.55)' }),
      box(-177, -235, 355, 515, { strokeColor: '#2563eb', fillColor: 'rgba(219,234,254,0.35)' }),
      box(205, -235, 355, 515, { strokeColor: '#16a34a', fillColor: 'rgba(220,252,231,0.35)' }),
      txt(-540, -220, 315, 34, '<b>To Do</b>', 20, 'center', '#334155'),
      txt(-157, -220, 315, 34, '<b>In Progress</b>', 20, 'center', '#1d4ed8'),
      txt(225, -220, 315, 34, '<b>Done</b>', 20, 'center', '#15803d'),
      sticky(-520, -165, 275, 110, '#fef08a', 'Research key facts'),
      sticky(-137, -165, 275, 110, '#bae6fd', 'Draft slides &amp; examples'),
      sticky(245, -165, 275, 110, '#bbf7d0', 'Pick team topic'),
    ],
  },
  {
    id: 'timeline',
    name: 'Timeline',
    category: 'Planning',
    description: 'Horizontal milestone timeline with 4 event cards',
    accent: '#0ea5e9',
    background: { pattern: 'blank' },
    build: () => [
      txt(-400, -295, 800, 44, '<b>Event Timeline</b>', 28, 'center'),
      arrow(-530, 0, 530, 0, { strokeWidth: 4.5, strokeColor: '#0284c7' }),
      box(-480, -170, 210, 120, { strokeColor: '#0284c7', fillColor: '#e0f2fe', textHtml: '<b>Phase 1</b><br>Milestone details', textColor: '#0c4a6e', fontSize: 15, textAlign: 'center' }),
      box(-200, 50, 210, 120, { strokeColor: '#7c3aed', fillColor: '#f3e8ff', textHtml: '<b>Phase 2</b><br>Milestone details', textColor: '#581c87', fontSize: 15, textAlign: 'center' }),
      box(80, -170, 210, 120, { strokeColor: '#16a34a', fillColor: '#dcfce7', textHtml: '<b>Phase 3</b><br>Milestone details', textColor: '#14532d', fontSize: 15, textAlign: 'center' }),
      box(310, 50, 210, 120, { strokeColor: '#ea580c', fillColor: '#ffedd5', textHtml: '<b>Phase 4</b><br>Milestone details', textColor: '#7c2d12', fontSize: 15, textAlign: 'center' }),
      box(-386, -11, 22, 22, { shapeKind: 'ellipse', strokeColor: '#0284c7', fillColor: '#0284c7' }),
      box(-106, -11, 22, 22, { shapeKind: 'ellipse', strokeColor: '#7c3aed', fillColor: '#7c3aed' }),
      box(174, -11, 22, 22, { shapeKind: 'ellipse', strokeColor: '#16a34a', fillColor: '#16a34a' }),
      box(404, -11, 22, 22, { shapeKind: 'ellipse', strokeColor: '#ea580c', fillColor: '#ea580c' }),
    ],
  },
  {
    id: 'swot-matrix',
    name: 'SWOT Matrix',
    category: 'Planning',
    description: 'Strengths, Weaknesses, Opportunities & Threats 2×2',
    accent: '#ea580c',
    background: { pattern: 'blank' },
    build: () => [
      txt(-360, -310, 720, 44, '<b>SWOT Matrix</b>', 28, 'center'),
      box(-540, -240, 520, 240, { strokeColor: '#16a34a', fillColor: 'rgba(220,252,231,0.55)', textHtml: '<b>S — Strengths</b><br>What works well today?', textColor: '#14532d', fontSize: 18, textAlign: 'left' }),
      box(20, -240, 520, 240, { strokeColor: '#dc2626', fillColor: 'rgba(254,226,226,0.55)', textHtml: '<b>W — Weaknesses</b><br>What needs improvement?', textColor: '#991b1b', fontSize: 18, textAlign: 'left' }),
      box(-540, 30, 520, 240, { strokeColor: '#2563eb', fillColor: 'rgba(219,234,254,0.55)', textHtml: '<b>O — Opportunities</b><br>Where can we grow?', textColor: '#1e3a8a', fontSize: 18, textAlign: 'left' }),
      box(20, 30, 520, 240, { strokeColor: '#ea580c', fillColor: 'rgba(255,237,213,0.6)', textHtml: '<b>T — Threats</b><br>What risks lie ahead?', textColor: '#7c2d12', fontSize: 18, textAlign: 'left' }),
    ],
  },
  {
    id: 'unit-circle',
    name: 'Unit Circle & Graph Paper',
    category: 'Math & Science',
    description: 'Unit circle with radian axes on coordinate grid paper',
    accent: '#2563eb',
    background: { pattern: 'cartesian', gridSpacing: 36 },
    build: () => [
      txt(-560, -310, 460, 44, '<b>Unit Circle (r = 1)</b>', 26, 'left'),
      box(-216, -216, 432, 432, { shapeKind: 'ellipse', strokeColor: '#2563eb', fillColor: 'rgba(59,130,246,0.08)', strokeWidth: 3.5 }),
      arrow(0, 0, 153, -153, { strokeColor: '#dc2626', strokeWidth: 3, endHead: 'arrow' }),
      txt(228, -20, 90, 32, '<b>(1, 0) • 0</b>', 15, 'left', '#1d4ed8'),
      txt(-46, -252, 110, 32, '<b>(0, 1) • π/2</b>', 15, 'center', '#1d4ed8'),
      txt(-336, -20, 108, 32, '<b>(−1, 0) • π</b>', 15, 'right', '#1d4ed8'),
      txt(-56, 224, 128, 32, '<b>(0, −1) • 3π/2</b>', 15, 'center', '#1d4ed8'),
      sticky(310, -240, 230, 150, '#fef08a', '<b>(cos θ, sin θ)</b><br>cos²θ + sin²θ = 1'),
    ],
  },
  {
    id: 'exam-walkthrough',
    name: 'Exam Question Walkthrough',
    category: 'Math & Science',
    description: 'Given, Formula, Step-by-Step Solution & Final Answer',
    accent: '#dc2626',
    background: { pattern: 'grid', gridSpacing: 32 },
    build: () => [
      box(-560, -305, 1120, 88, { strokeColor: '#334155', fillColor: 'rgba(241,245,249,0.85)', textHtml: '<b>Question:</b> Paste or write the exam problem here', textColor: '#0f172a', fontSize: 19, textAlign: 'left' }),
      box(-560, -190, 380, 180, { strokeColor: '#2563eb', fillColor: 'rgba(219,234,254,0.55)', textHtml: '<b>1. Given Values</b>', textColor: '#1e3a8a', fontSize: 17, textAlign: 'left' }),
      box(-560, 15, 380, 155, { strokeColor: '#7c3aed', fillColor: 'rgba(243,232,255,0.55)', textHtml: '<b>2. Formula Needed</b>', textColor: '#581c87', fontSize: 17, textAlign: 'left' }),
      box(-150, -190, 710, 360, { strokeColor: '#0284c7', fillColor: 'rgba(255,255,255,0.35)', textHtml: '<b>3. Step-by-Step Working</b>', textColor: '#0c4a6e', fontSize: 17, textAlign: 'left' }),
      box(-560, 196, 1120, 96, { strokeColor: '#16a34a', fillColor: 'rgba(220,252,231,0.72)', strokeWidth: 3, textHtml: '<b>Final Answer:</b> ______________________  (check units!)', textColor: '#14532d', fontSize: 20, textAlign: 'left' }),
    ],
  },
];

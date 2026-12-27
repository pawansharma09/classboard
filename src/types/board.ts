export type ThemeMode = 'light' | 'dark' | 'chalkboard';

export type BoardMode = 'infinite' | '16:9' | 'a4' | 'free';

export type BackgroundPattern =
  | 'blank'
  | 'ruled'
  | 'dotted'
  | 'grid'
  | 'isometric'
  | 'cartesian'
  | 'music';

export interface PageBackground {
  pattern: BackgroundPattern;
  /** Empty string uses the active theme's default board color */
  color: string;
  /** Optional uploaded data URL background image */
  imageUrl?: string;
  imageOpacity?: number;
  imageFit?: 'contain' | 'cover';
  gridSpacing?: number;
}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export type InkBrush = 'pen' | 'calligraphy' | 'pencil' | 'highlighter';

export type EraserMode = 'stroke' | 'area';

export type SelectMode = 'box' | 'lasso';

export type LaserMode = 'dot' | 'ink';

export type LineStyle = 'solid' | 'dashed' | 'dotted';

export type ArrowRouting = 'straight' | 'curved' | 'elbow';

export type ArrowHeadType = 'none' | 'arrow' | 'dot' | 'diamond';

export type ShapeKind =
  | 'rect'
  | 'roundRect'
  | 'ellipse'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'hexagon'
  | 'callout';

export type ToolId =
  | 'select'
  | 'hand'
  | 'pen'
  | 'calligraphy'
  | 'pencil'
  | 'highlighter'
  | 'eraser'
  | 'laser'
  | 'shape'
  | 'line'
  | 'arrow'
  | 'text'
  | 'sticky'
  | 'equation';

export type AnchorSide = 'top' | 'right' | 'bottom' | 'left' | 'center';

export interface ConnectorBinding {
  elementId: string;
  anchor: AnchorSide;
}

export interface StrokePoint {
  x: number;
  y: number;
  pressure: number;
  t?: number;
}

export interface TextSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  color?: string;
}

export interface TextBlock {
  spans: TextSpan[];
  listType?: 'none' | 'bullet' | 'number';
  listIndex?: number;
}

export type TextAlign = 'left' | 'center' | 'right';
export type FontFamily = 'sans' | 'serif' | 'hand' | 'mono';

export interface BaseElement {
  id: string;
  type: 'stroke' | 'shape' | 'connector' | 'sticky' | 'text' | 'equation' | 'image' | 'embed' | 'audio';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  flipX?: boolean;
  flipY?: boolean;
  opacity: number;
  locked?: boolean;
  groupId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface StrokeElement extends BaseElement {
  type: 'stroke';
  brush: InkBrush;
  /** Stored relative to (x, y) for fast translation, normalized to world on build */
  points: StrokePoint[];
  /** Sentinel 'auto' adapts cleanly to light/dark/chalkboard themes */
  color: string;
  strokeWidth: number;
  lineStyle: LineStyle;
  /** Seed for deterministic pencil grain texture */
  seed: number;
}

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shapeKind: ShapeKind;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  lineStyle: LineStyle;
  textHtml?: string;
  textColor?: string;
  fontSize?: number;
  fontFamily?: FontFamily;
  textAlign?: TextAlign;
}

export interface ConnectorElement extends BaseElement {
  type: 'connector';
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  /** Optional control point for curved connectors */
  controlOffset?: { x: number; y: number };
  routing: ArrowRouting;
  startHead: ArrowHeadType;
  endHead: ArrowHeadType;
  strokeColor: string;
  strokeWidth: number;
  lineStyle: LineStyle;
  startBinding?: ConnectorBinding;
  endBinding?: ConnectorBinding;
}

export interface StickyElement extends BaseElement {
  type: 'sticky';
  color: string;
  textHtml: string;
  textColor?: string;
  fontFamily: FontFamily;
  textAlign: TextAlign;
}

export interface TextElement extends BaseElement {
  type: 'text';
  textHtml: string;
  color: string;
  fontSize: number;
  fontFamily: FontFamily;
  textAlign: TextAlign;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  autoWidth?: boolean;
}

export interface EquationElement extends BaseElement {
  type: 'equation';
  latex: string;
  color: string;
  fontSize: number;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  alt?: string;
  /** Optional normalized crop region (0..1) */
  crop?: { x: number; y: number; w: number; h: number };
}

export interface EmbedElement extends BaseElement {
  type: 'embed';
  embedKind: 'youtube' | 'link';
  url: string;
  videoId?: string;
  title: string;
  subtitle?: string;
}

export interface AudioElement extends BaseElement {
  type: 'audio';
  audioUrl: string;
  durationSec: number;
  label: string;
  color: string;
}

export type BoardElement =
  | StrokeElement
  | ShapeElement
  | ConnectorElement
  | StickyElement
  | TextElement
  | EquationElement
  | ImageElement
  | EmbedElement
  | AudioElement;

export interface BoardPage {
  id: string;
  title: string;
  elements: BoardElement[];
  background: PageBackground;
  /** Private per-slide Teacher Notes (hidden from exports unless enabled) */
  notes?: string;
}

export interface RulerState {
  visible: boolean;
  x: number;
  y: number;
  angleDeg: number;
  length: number;
  unit: 'cm' | 'in';
}

export interface BoardDocument {
  id: string;
  title: string;
  mode: BoardMode;
  pages: BoardPage[];
  activePageId: string;
  updatedAt: number;
}

export interface ToolStyle {
  strokeColor: string;
  fillColor: string;
  opacity: number;
  strokeWidth: number;
  highlighterWidth: number;
  eraserWidth: number;
  lineStyle: LineStyle;
  arrowRouting: ArrowRouting;
  arrowStartHead: ArrowHeadType;
  arrowEndHead: ArrowHeadType;
  stickyColor: string;
  fontFamily: FontFamily;
  fontSize: number;
  textAlign: TextAlign;
  smartInk: boolean;
  laserColor: string;
  laserFadeSec: 2 | 3 | 5;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface AlignGuide {
  axis: 'x' | 'y';
  value: number;
  start: number;
  end: number;
}

export interface LaserTrailPoint {
  x: number;
  y: number;
  t: number;
  color: string;
  strokeId: number;
  mode?: LaserMode;
  holdMs?: number;
}

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotate' | 'start' | 'end' | 'control';

export type AlignAction =
  | 'left'
  | 'center'
  | 'right'
  | 'top'
  | 'middle'
  | 'bottom'
  | 'distributeH'
  | 'distributeV';

export type ZOrderAction = 'front' | 'forward' | 'backward' | 'back';

export interface ActiveTextEdit {
  elementId: string;
  isNew?: boolean;
}

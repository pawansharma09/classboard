export interface ShortcutEntry {
  keys: string[];
  label: string;
}

export interface ShortcutGroup {
  title: string;
  items: ShortcutEntry[];
}

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Drawing & Tools',
    items: [
      { keys: ['V'], label: 'Select & Move' },
      { keys: ['P'], label: 'Pen' },
      { keys: ['H'], label: 'Highlighter' },
      { keys: ['E'], label: 'Eraser' },
      { keys: ['L'], label: 'Laser Pointer' },
      { keys: ['T'], label: 'Text Box' },
      { keys: ['S'], label: 'Sticky Note' },
      { keys: ['R'], label: 'Rectangle' },
      { keys: ['O'], label: 'Circle / Ellipse' },
      { keys: ['A'], label: 'Arrow Connector' },
      { keys: ['M'], label: 'Math Equation' },
      { keys: ['Space'], label: 'Hold to Pan board' },
    ],
  },
  {
    title: 'Editing & History',
    items: [
      { keys: ['Ctrl', 'Z'], label: 'Undo' },
      { keys: ['Ctrl', 'Y'], label: 'Redo' },
      { keys: ['Ctrl', 'Shift', 'Z'], label: 'Redo (alternate)' },
      { keys: ['Ctrl', 'C'], label: 'Copy selected' },
      { keys: ['Ctrl', 'X'], label: 'Cut selected' },
      { keys: ['Ctrl', 'V'], label: 'Paste' },
      { keys: ['Ctrl', 'D'], label: 'Duplicate' },
      { keys: ['Ctrl', 'A'], label: 'Select all on page' },
      { keys: ['Delete'], label: 'Delete selected' },
      { keys: ['Esc'], label: 'Finish / Deselect' },
    ],
  },
  {
    title: 'Arrange & View',
    items: [
      { keys: ['Ctrl', 'G'], label: 'Group selected' },
      { keys: ['Ctrl', 'Shift', 'G'], label: 'Ungroup' },
      { keys: ['Ctrl', ']'], label: 'Bring forward' },
      { keys: ['Ctrl', '['], label: 'Send backward' },
      { keys: ['Arrows'], label: 'Nudge (Shift for ×10)' },
      { keys: ['Shift'], label: 'Keep shape square / snap 15°' },
      { keys: ['+ / −'], label: 'Zoom in / out' },
      { keys: ['0'], label: 'Fit to screen' },
      { keys: ['1'], label: 'Zoom to 100%' },
      { keys: ['PgUp / PgDn'], label: 'Previous / next slide' },
      { keys: ['?'], label: 'Open shortcuts guide' },
    ],
  },
];

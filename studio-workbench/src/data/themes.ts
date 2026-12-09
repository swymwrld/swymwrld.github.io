export interface ThemeDefinition {
  id: string;
  name: string;
  mode: 'dark' | 'light';
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  inkMuted: string;
  accent: string;
  accentText: string;
  border: string;
  matMajor: string;
  matMinor: string;
  matRuler: string;
  swatches: [string, string, string];
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'olfa-pine',
    name: 'Olfa Pine',
    mode: 'dark',
    bg: '#0c231c',
    surface: '#112e25',
    surfaceAlt: '#16392f',
    ink: '#f0efe9',
    inkMuted: '#a7c2b7',
    accent: '#e2ff54',
    accentText: '#0c231c',
    border: 'rgba(240, 239, 233, 0.14)',
    matMajor: 'rgba(240, 239, 233, 0.16)',
    matMinor: 'rgba(240, 239, 233, 0.055)',
    matRuler: 'rgba(226, 255, 84, 0.55)',
    swatches: ['#0c231c', '#e2ff54', '#f0efe9'],
  },
  {
    id: 'matte-charcoal',
    name: 'Matte Black',
    mode: 'dark',
    bg: '#111214',
    surface: '#181a1d',
    surfaceAlt: '#212429',
    ink: '#f4f4f1',
    inkMuted: '#9ca3af',
    accent: '#ff5232',
    accentText: '#ffffff',
    border: 'rgba(255, 255, 255, 0.12)',
    matMajor: 'rgba(255, 255, 255, 0.12)',
    matMinor: 'rgba(255, 255, 255, 0.045)',
    matRuler: 'rgba(255, 82, 50, 0.5)',
    swatches: ['#111214', '#ff5232', '#f4f4f1'],
  },
  {
    id: 'drafting-ivory',
    name: 'Drafting Board',
    mode: 'light',
    bg: '#f2ede2',
    surface: '#fbf8f1',
    surfaceAlt: '#e6dfd1',
    ink: '#16181c',
    inkMuted: '#57534e',
    accent: '#d9481f',
    accentText: '#ffffff',
    border: 'rgba(22, 24, 28, 0.14)',
    matMajor: 'rgba(22, 24, 28, 0.13)',
    matMinor: 'rgba(22, 24, 28, 0.045)',
    matRuler: 'rgba(217, 72, 31, 0.5)',
    swatches: ['#f2ede2', '#d9481f', '#16181c'],
  },
  {
    id: 'grading-grey',
    name: 'NLE Slate',
    mode: 'dark',
    bg: '#1c1f24',
    surface: '#24282f',
    surfaceAlt: '#2c313a',
    ink: '#f1f5f9',
    inkMuted: '#94a3b8',
    accent: '#38bdf8',
    accentText: '#08121e',
    border: 'rgba(241, 245, 249, 0.12)',
    matMajor: 'rgba(241, 245, 249, 0.12)',
    matMinor: 'rgba(241, 245, 249, 0.04)',
    matRuler: 'rgba(56, 189, 248, 0.5)',
    swatches: ['#1c1f24', '#38bdf8', '#f1f5f9'],
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    mode: 'dark',
    bg: '#091f3d',
    surface: '#0e294e',
    surfaceAlt: '#133563',
    ink: '#f0f7ff',
    inkMuted: '#93c5fd',
    accent: '#fbbf24',
    accentText: '#091f3d',
    border: 'rgba(240, 247, 255, 0.16)',
    matMajor: 'rgba(240, 247, 255, 0.16)',
    matMinor: 'rgba(240, 247, 255, 0.055)',
    matRuler: 'rgba(251, 191, 36, 0.55)',
    swatches: ['#091f3d', '#fbbf24', '#f0f7ff'],
  },
  {
    id: 'warm-kraft',
    name: 'Warm Kraft',
    mode: 'light',
    bg: '#e6dccb',
    surface: '#f1e9dc',
    surfaceAlt: '#d9ccb6',
    ink: '#261d15',
    inkMuted: '#695849',
    accent: '#b91c1c',
    accentText: '#ffffff',
    border: 'rgba(38, 29, 21, 0.16)',
    matMajor: 'rgba(38, 29, 21, 0.15)',
    matMinor: 'rgba(38, 29, 21, 0.05)',
    matRuler: 'rgba(185, 28, 28, 0.55)',
    swatches: ['#e6dccb', '#b91c1c', '#261d15'],
  },
  {
    id: 'mint-mat',
    name: 'Mint Mat',
    mode: 'light',
    bg: '#d9ece2',
    surface: '#edf7f2',
    surfaceAlt: '#c6e2d4',
    ink: '#0c291e',
    inkMuted: '#2b5e4a',
    accent: '#047857',
    accentText: '#ffffff',
    border: 'rgba(12, 41, 30, 0.15)',
    matMajor: 'rgba(12, 41, 30, 0.15)',
    matMinor: 'rgba(12, 41, 30, 0.05)',
    matRuler: 'rgba(4, 120, 87, 0.5)',
    swatches: ['#d9ece2', '#047857', '#0c291e'],
  },
  {
    id: 'burgundy-cut',
    name: 'Crimson Mat',
    mode: 'dark',
    bg: '#1d0b11',
    surface: '#281018',
    surfaceAlt: '#361621',
    ink: '#fdf2f4',
    inkMuted: '#e2a3b0',
    accent: '#fb7185',
    accentText: '#1d0b11',
    border: 'rgba(253, 242, 244, 0.14)',
    matMajor: 'rgba(253, 242, 244, 0.13)',
    matMinor: 'rgba(253, 242, 244, 0.045)',
    matRuler: 'rgba(251, 113, 133, 0.5)',
    swatches: ['#1d0b11', '#fb7185', '#fdf2f4'],
  },
  {
    id: 'espresso-desk',
    name: 'Espresso',
    mode: 'dark',
    bg: '#16100c',
    surface: '#211813',
    surfaceAlt: '#2d211a',
    ink: '#f6ede4',
    inkMuted: '#c6b19e',
    accent: '#e09f3e',
    accentText: '#16100c',
    border: 'rgba(246, 237, 228, 0.14)',
    matMajor: 'rgba(246, 237, 228, 0.13)',
    matMinor: 'rgba(246, 237, 228, 0.045)',
    matRuler: 'rgba(224, 159, 62, 0.5)',
    swatches: ['#16100c', '#e09f3e', '#f6ede4'],
  },
  {
    id: 'midnight-oled',
    name: 'Pitch OLED',
    mode: 'dark',
    bg: '#050506',
    surface: '#0e0e11',
    surfaceAlt: '#17171c',
    ink: '#f4f4f5',
    inkMuted: '#a1a1aa',
    accent: '#a3e635',
    accentText: '#050506',
    border: 'rgba(255, 255, 255, 0.12)',
    matMajor: 'rgba(255, 255, 255, 0.12)',
    matMinor: 'rgba(255, 255, 255, 0.04)',
    matRuler: 'rgba(163, 230, 53, 0.5)',
    swatches: ['#050506', '#a3e635', '#f4f4f5'],
  },
];

export interface HeadingFontOption {
  id: string;
  name: string;
  family: string;
  vibe: string;
}

export const HEADING_FONTS: HeadingFontOption[] = [
  { id: 'syne', name: 'Syne', family: "'Syne', sans-serif", vibe: 'Wide Studio Display' },
  { id: 'bricolage', name: 'Bricolage', family: "'Bricolage Grotesque', sans-serif", vibe: 'Sharp Editorial' },
  { id: 'space', name: 'Space Grotesk', family: "'Space Grotesk', sans-serif", vibe: 'Clean Technical' },
  { id: 'bebas', name: 'Bebas Neue', family: "'Bebas Neue', sans-serif", vibe: 'Tall Cinema Poster' },
  { id: 'instrument', name: 'Instrument Serif', family: "'Instrument Serif', serif", vibe: 'Magazine Serif' },
  { id: 'unbounded', name: 'Unbounded', family: "'Unbounded', sans-serif", vibe: 'Heavy Hardware' },
];

export function applyFontToDocument(font: HeadingFontOption) {
  document.documentElement.style.setProperty('--font-display', font.family);
}

export function applyThemeToDocument(theme: ThemeDefinition) {
  const root = document.documentElement;
  root.style.setProperty('--bg', theme.bg);
  root.style.setProperty('--surface', theme.surface);
  root.style.setProperty('--surface-alt', theme.surfaceAlt);
  root.style.setProperty('--ink', theme.ink);
  root.style.setProperty('--ink-muted', theme.inkMuted);
  root.style.setProperty('--accent', theme.accent);
  root.style.setProperty('--accent-text', theme.accentText);
  root.style.setProperty('--border', theme.border);
  root.style.setProperty('--mat-major', theme.matMajor);
  root.style.setProperty('--mat-minor', theme.matMinor);
  root.style.setProperty('--mat-ruler', theme.matRuler);
  root.setAttribute('data-theme', theme.id);
  root.setAttribute('data-mode', theme.mode);
}

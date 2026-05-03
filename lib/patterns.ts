// lib/patterns.ts — Batik pattern presets

export const BATIK_COLORS = [
  { name: 'Indigo', hex: '#1a237e' },
  { name: 'Sogan', hex: '#8d6e3c' },
  { name: 'Krem', hex: '#f5e6c8' },
  { name: 'Merah', hex: '#c62828' },
  { name: 'Emas', hex: '#ffb300' },
  { name: 'Hitam', hex: '#1a1a1a' },
  { name: 'Ungu', hex: '#6a1b9a' },
  { name: 'Hijau', hex: '#2e7d32' },
];

export const STAMP_PATTERNS: Record<string, number[][]> = {
  kawung: [
    [0,0,0,1,1,0,0,0],
    [0,0,1,0,0,1,0,0],
    [0,1,0,0,0,0,1,0],
    [1,0,0,1,1,0,0,1],
    [1,0,0,1,1,0,0,1],
    [0,1,0,0,0,0,1,0],
    [0,0,1,0,0,1,0,0],
    [0,0,0,1,1,0,0,0],
  ],
  parang: [
    [1,1,0,0,1,0,0,1],
    [0,1,1,0,0,1,0,0],
    [0,0,1,1,0,0,1,0],
    [1,0,0,1,1,0,0,1],
    [0,1,0,0,1,1,0,0],
    [0,0,1,0,0,1,1,0],
    [1,0,0,1,0,0,1,1],
    [1,1,0,0,1,0,0,1],
  ],
  ceplok: [
    [0,0,0,1,0,0,0],
    [0,1,0,1,0,1,0],
    [0,0,1,1,1,0,0],
    [1,1,1,1,1,1,1],
    [0,0,1,1,1,0,0],
    [0,1,0,1,0,1,0],
    [0,0,0,1,0,0,0],
  ],
  'mega-mendung': [
    [0,0,1,1,1,0,0,0,0],
    [0,1,1,1,1,1,0,0,0],
    [1,1,1,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,1,0],
    [0,0,1,1,1,1,1,1,1],
    [0,0,0,1,1,1,1,1,0],
  ],
};

export function getStampPattern(name: string): number[][] {
  return STAMP_PATTERNS[name] || STAMP_PATTERNS.kawung;
}

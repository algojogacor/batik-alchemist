// lib/types.ts — Batik Alchemist

export interface DyeDrop {
  x: number;
  y: number;
  color: string;
  size: number;
  spreadSpeed: number;
  life: number;
}

export interface WaxLine {
  points: { x: number; y: number }[];
  color: string;
  width: number;
}

export interface Stamp {
  x: number;
  y: number;
  pattern: number[][]; // 0=transparent, 1=wax
  size: number;
}

export type Tool = 'wax' | 'dye' | 'stamp' | 'eraser';
export type BatikPattern = 'parang' | 'kawung' | 'mega-mendung' | 'ceplok' | 'free';

export interface GameState {
  tool: Tool;
  color: string;
  pattern: BatikPattern;
  waxLines: WaxLine[];
  dyeDrops: DyeDrop[];
  stamps: Stamp[];
  isDrawing: boolean;
  currentLine: { x: number; y: number }[];
  history: ImageData[];
  historyIndex: number;
}

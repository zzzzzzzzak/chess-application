import { Square, PieceSymbol, Color } from 'chess.js';

export interface Theme {
  name: string;
  light: string;
  dark: string;
  highlight: string;
  check: string;
}

export interface PieceTheme {
  name: string;
  code: 'neo' | 'classic' | 'alpha';
}

export type MoveType = {
  from: Square;
  to: Square;
  promotion?: string;
};

export interface CapturedPieces {
  w: PieceSymbol[];
  b: PieceSymbol[];
}

export interface EngineLine {
  id: number;
  depth: number;
  multipv: number;
  score: {
    value: number; // centipawns
    unit: 'cp' | 'mate';
  };
  pv: string; // Principal Variation (moves string)
}

export interface Evaluation {
  score: number; // centipawns relative to white (e.g. +100 is +1.00)
  isMate: boolean;
  turn: Color;
}

export interface TimeControl {
  name: string;
  initial: number; // in minutes
  increment: number; // in seconds
  category: 'bullet' | 'blitz' | 'rapid' | 'classical' | 'custom';
}

export interface Opening {
  name: string;
  eco: string;
  pgn: string; // The full move sequence to learn
  description?: string;
  explanations?: string[]; // Educational comments indexed by move number
}

export interface FamousGame {
  id: string;
  playerName: string; // The Legend category (e.g., "Magnus Carlsen")
  white: string;
  black: string;
  date: string;
  event: string;
  result: string;
  pgn: string;
  heroColor: 'w' | 'b'; // The side the user will play
  description: string;
  explanations: string[]; // Detailed commentary per move
}

export type HintMove = {
  from: Square;
  to: Square;
} | null;

export type PreMove = {
  from: Square;
  to: Square;
  promotion?: string;
} | null;

export type MoveAnnotation = 'brilliant' | 'great' | 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder' | null;

export type GameMode = 'friend' | 'practice' | 'opening' | 'master_game';

export type GameView = 'home' | 'setup' | 'openings' | 'master_selection' | 'game';
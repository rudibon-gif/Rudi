export type SceneState = 'SPLASH' | 'GARAGE' | 'PLAYING' | 'QUIZ' | 'GAMEOVER' | 'VICTORY';

export type StemPillar = 'S' | 'T' | 'E' | 'M';

export type LearningMode = 'ALL_STEM' | 'S' | 'T' | 'E' | 'M' | 'SPORTS_STEM';

export interface CarSpec {
  id: string;
  name: string;
  roleLabel: string;
  colorHex: number;
  accentHex: number;
  hexCss: string;
  desc: string;
  speedStat: number;
  handlingStat: number;
  turboStat: number;
  baseSpeed: number;
  laneLerpSpeed: number;
  turboBonus: number;
  massKg: number;
  dragCoeff: number;
  engineForceN: number;
}

export interface StemQuestion {
  id: string;
  pillar: StemPillar;
  topic: string;
  isSportsStem?: boolean;
  formulaHint: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  realWorldConnection: string;
}

export interface LiveTelemetry {
  score: number;
  distanceMeters: number;
  targetMeters: number;
  policeGapPct: number;
  speedKmh: number;
  speedMs: number;
  accelMs2: number;
  dragForceN: number;
  kineticEnergyKj: number;
  elapsedSec: number;
  turboRemaining: number;
  slowRemaining: number;
  streak: number;
}

export interface StemMasteryRecord {
  S: { correct: number; total: number };
  T: { correct: number; total: number };
  E: { correct: number; total: number };
  M: { correct: number; total: number };
}

export interface HudToastMessage {
  id: number;
  text: string;
  tone: 'turbo' | 'danger' | 'info';
}

export interface BestRecord {
  highScore: number;
  bestAccuracy: number;
  wins: number;
}

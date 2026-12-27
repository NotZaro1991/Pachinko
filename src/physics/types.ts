import type { GateType } from '../types/game';

export const BOARD_WIDTH = 520;
export const BOARD_HEIGHT = 760;

export const LCD_STAGE_RECT = {
  x: 186,
  y: 254,
  width: 148,
  height: 152,
};

export type BallFlowState =
  | 'entry_channel'
  | 'playfield'
  | 'collection_channel'
  | 'return_channel';

export type PinStyle = 'chrome' | 'gold' | 'neon';

export type BoardSurfaceStyle = 'obsidian' | 'abyss_blue' | 'sakura_lacquer' | 'royal_gold';

export interface PinDef {
  id: string;
  x: number;
  y: number;
  radius: number;
  restitution: number;
  style: PinStyle;
  flash: number;
}

export interface WallSegment {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  restitution: number;
  visible: boolean;
  channel?: 'outer' | 'entry' | 'lcd' | 'collection' | 'return';
}

export interface GateDef {
  id: string;
  type: GateType;
  label: string;
  pointsLabel: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  glow: string;
  flash: number;
}

export interface WindmillDef {
  id: string;
  x: number;
  y: number;
  bladeLength: number;
  angle: number;
  angularVelocity: number;
}

export interface SteelBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  radius: number;
  state: BallFlowState;
  ageSec: number;
  lowMotionSec: number;
  lastAnchorX: number;
  lastAnchorY: number;
  recoveryCount: number;
  scoredGates: Set<string>;
  returnProgress: number;
  trail: Array<{ x: number; y: number }>;
  highlight: boolean;
}

export interface PhysicsParams {
  gravity: number; // px/s^2
  ballRadius: number; // px
  ballSpeedScale: number; // multiplier
  bounce: number; // 0.2..0.92
  friction: number; // 0.001..0.08
  wallBounce: number; // 0.2..0.85
  launcherPower: number; // 30..100
  fireRatePerSec: number; // 1..14
  maxBalls: number; // 20..500
  targetFps: 30 | 60 | 120;
  substeps: number; // 2..6
  boardSurface: BoardSurfaceStyle;
}

export const DEFAULT_PHYSICS_PARAMS: PhysicsParams = {
  gravity: 820,
  ballRadius: 7.8,
  ballSpeedScale: 1.0,
  bounce: 0.62,
  friction: 0.014,
  wallBounce: 0.45,
  launcherPower: 66,
  fireRatePerSec: 4.5,
  maxBalls: 150,
  targetFps: 60,
  substeps: 4,
  boardSurface: 'obsidian',
};

export interface StuckRecoveryLog {
  id: number;
  timestamp: number;
  ballId: number;
  state: BallFlowState;
  cause: 'pin_balance' | 'multi_ball_jam' | 'channel_stall' | 'overlap_resolve';
  x: number;
  y: number;
  action: string;
}

export interface PhysicsDiagnostics {
  fps: number;
  physicsStepMs: number;
  activeBalls: number;
  entryCount: number;
  playfieldCount: number;
  collectionCount: number;
  returnCount: number;
  totalReturned: number;
  collisionsPerSec: number;
  spatialCellsActive: number;
  totalRecoveries: number;
  activeJams: number;
  substeps: number;
}

export interface DebugVisualOptions {
  showSpatialGrid: boolean;
  showVelocityVectors: boolean;
  showBallIds: boolean;
  showFlowZones: boolean;
}

export interface PlayfieldLayoutData {
  name: string;
  boardSurface: BoardSurfaceStyle;
  wallBounce: number;
  pins: Array<{
    id: string;
    x: number;
    y: number;
    radius: number;
    restitution: number;
    style: PinStyle;
  }>;
}

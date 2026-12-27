export type CabinetId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type BallJourneyState =
  | 'READY'
  | 'LAUNCHED'
  | 'IN_MOTION'
  | 'COLLIDING'
  | 'TRANSFERRING'
  | 'COLLECTED'
  | 'SETTLED';

export type RoundState =
  | 'IDLE'
  | 'LOCKED_READY'
  | 'ACTIVE_PLAY'
  | 'WAITING_FOR_BALLS'
  | 'SCORING'
  | 'RESULT';

export type MechanicalMovementKind =
  | 'horizontal_slide'
  | 'vertical_slide'
  | 'rotation'
  | 'pivot'
  | 'spring_bumper'
  | 'gate_toggle'
  | 'moving_platform'
  | 'moving_bridge'
  | 'kicker';

export interface MechanicalObjectConfig {
  id: string;
  label: string;
  kind: MechanicalMovementKind;
  shape: 'rect' | 'circle' | 'cross';
  x: number;
  y: number;
  width: number;
  height: number;
  radius?: number;
  baseAngle: number;
  /** Maximum travel distance (px) for slide/platform/bridge, or max sweep angle (rad) for pivot/gate */
  movementLimit: number;
  /** Angular speed (rad/sec) or cycle frequency (rad/sec) */
  speed: number;
  phase: number;
  /** Full animation cycle duration in milliseconds */
  animationDurationMs: number;
  activationCondition: 'continuous' | 'on_hit' | 'timed_cycle';
  restitution: number;
  kickImpulse?: number;
  color: string;
  glow: string;
}

export interface StaticRailConfig {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness?: number;
  restitution?: number;
  color?: string;
}

export interface MagneticFieldConfig {
  id: string;
  x: number;
  y: number;
  radius: number;
  swirlStrength: number;
  pullStrength: number;
  direction: 1 | -1;
  color: string;
}

export interface FinalCollectionChannelConfig {
  id: string;
  label: string;
  x1: number;
  x2: number;
  y: number;
  points: number;
  color: string;
  glow: string;
}

export interface CabinetConfiguration {
  id: CabinetId;
  code: string;
  englishName: string;
  thaiName: string;
  subtitle: string;
  accentColor: string;
  secondaryColor: string;
  staticRails: StaticRailConfig[];
  mechanisms: MechanicalObjectConfig[];
  magneticFields: MagneticFieldConfig[];
  customPins: Array<[number, number, boolean?]>;
  collectionChannels: FinalCollectionChannelConfig[];
}

export interface BallRecoveryEvent {
  timestamp: number;
  reason: string;
  fromX: number;
  fromY: number;
  action: 'nudge' | 'guided_release';
}

export interface BallJourneyRecord {
  ballId: number;
  state: BallJourneyState;
  launchedAt: number;
  settledAt: number | null;
  destinationId: string | null;
  destinationLabel: string | null;
  destinationType: 'gate' | 'collection_channel' | null;
  pointsEarned: number;
  recoveryCount: number;
  recoveryEvents: BallRecoveryEvent[];
}

export interface RoundLedgerSnapshot {
  cabinetId: CabinetId;
  cabinetCode: string;
  cabinetName: string;
  launchedCount: number;
  activeBallCount: number;
  settledBallCount: number;
  pendingScoreEvents: number;
  allBallsSettled: boolean;
  mechanismsSafe: boolean;
  totalRecoveryEvents: number;
  ledgerCollectionScore: number;
  channelCounts: Record<string, { label: string; count: number; points: number; color: string }>;
  ballRecords: BallJourneyRecord[];
}

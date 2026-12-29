export type CabinetId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type CabinetSoundTheme =
  | 'dragon'
  | 'ocean'
  | 'cyber'
  | 'temple'
  | 'gear'
  | 'phoenix'
  | 'ice'
  | 'storm'
  | 'sakura'
  | 'emperor';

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
  | 'kicker'
  | 'moving_divider'
  | 'timed_gate'
  | 'impact_gate';

export type SpinnerType =
  | 'single'
  | 'double'
  | 'triple'
  | 'counter_rotating'
  | 'variable_speed'
  | 'impact_activated';

export interface SpinnerConfig {
  id: string;
  label: string;
  type: SpinnerType;
  x: number;
  y: number;
  radius: number;
  bladeCount: 2 | 3 | 4;
  angularSpeed: number; // rad/sec
  direction: 1 | -1;
  impactForce: number;
  color: string;
  glow: string;
}

export interface PopBumperConfig {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  kickForce: number;
  points: number;
  color: string;
  glow: string;
}

export interface SlingshotConfig {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  kickForce: number;
  points: number;
  color: string;
}

export interface DropTargetConfig {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  points: number;
  color: string;
}

export interface StandUpTargetConfig {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  points: number;
  color: string;
}

export interface MovingTargetConfig {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  axis: 'x' | 'y';
  range: number;
  speed: number;
  phase: number;
  points: number;
  color: string;
}

export interface RampConfig {
  id: string;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  boostForce: number;
  color: string;
}

export interface SaucerConfig {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  holdMs: number;
  ejectVx: number;
  ejectVy: number;
  points: number;
  triggersMultiball?: boolean;
  color: string;
}

export interface JackpotHoleConfig {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  points: number;
  color: string;
}

export interface FlipperConfig {
  id: string;
  side: 'left' | 'right';
  x: number;
  y: number;
  length: number;
  thickness: number;
  restAngle: number;
  activeAngle: number;
  color: string;
}

export type MissionTargetKind =
  | 'spinner'
  | 'bumper'
  | 'drop_target'
  | 'target'
  | 'saucer'
  | 'jackpot';

export interface CabinetMissionConfig {
  id: string;
  title: string;
  targetKind: MissionTargetKind;
  requiredHits: number;
  rewardPoints: number;
}

export interface CabinetBonusConfig {
  ballSaveDurationSec: number;
  multiballCount: number;
  jackpotDurationSec: number;
  mission: CabinetMissionConfig;
}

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
  boundSkillId: import('../../data/cabinetCustomization').CabinetSkillId;
  originStory: string;
  cabinetMotto: string;
  accentColor: string;
  secondaryColor: string;
  soundTheme: CabinetSoundTheme;
  staticRails: StaticRailConfig[];
  mechanisms: MechanicalObjectConfig[];
  spinners: SpinnerConfig[];
  popBumpers: PopBumperConfig[];
  slingshots: SlingshotConfig[];
  dropTargets: DropTargetConfig[];
  standUpTargets: StandUpTargetConfig[];
  movingTargets: MovingTargetConfig[];
  ramps: RampConfig[];
  saucers: SaucerConfig[];
  jackpotHole: JackpotHoleConfig;
  flippers: FlipperConfig[];
  bonusConfig: CabinetBonusConfig;
  magneticFields: MagneticFieldConfig[];
  customPins: Array<[number, number, boolean?]>;
  collectionChannels: FinalCollectionChannelConfig[];
}

export interface RoundSessionRecord {
  roundNumber: number;
  cabinetId: CabinetId;
  seed: string;
  startedAt: number;
}

export interface BonusSystemSnapshot {
  ballSaveActive: boolean;
  ballSaveRemainingSec: number;
  multiballActive: boolean;
  multiballRemainingSec: number;
  jackpotActive: boolean;
  jackpotRemainingSec: number;
  bonusMultiplier: number;
  missionTitle: string;
  missionProgress: number;
  missionTarget: number;
  missionCompleted: boolean;
  missionRewardPoints: number;
  dropTargetsRemaining: number;
  dropTargetsTotal: number;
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

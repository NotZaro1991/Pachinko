import {
  DEFAULT_FEVER_SYSTEM_CONFIG,
  GODDESS_ELEMENT_CONFIGS,
  GODDESS_ELEMENT_ORDER,
  type ActiveFeverPerksSummary,
  type FeverGameplayEvent,
  type FeverJackpotRecord,
  type FeverMachineEvent,
  type FeverMachineSnapshot,
  type FeverMachineState,
  type FeverSystemConfig,
  type FeverTier,
  type GoddessElementId,
  type GoddessEnergyStatus,
  type JackpotKind,
} from './types';

/**
 * Classic Automatic Tiered Five Goddess Fever Transitions:
 * - IDLE -> FEVER_START (at 1 goddess unlocked)
 * - FEVER_ACTIVE -> SUPER_FEVER_START (when 3 goddesses unlocked) or FEVER_END
 * - SUPER_FEVER_ACTIVE -> OVERDRIVE_START (when 5 goddesses unlocked) or JACKPOT
 * - OVERDRIVE_ACTIVE -> JACKPOT -> FEVER_END -> IDLE
 */
export const ALLOWED_FEVER_TRANSITIONS: Record<FeverMachineState, FeverMachineState[]> = {
  IDLE: ['FEVER_START', 'SUPER_FEVER_START', 'OVERDRIVE_START'],
  FEVER_START: ['FEVER_ACTIVE'],
  FEVER_ACTIVE: ['SUPER_FEVER_START', 'OVERDRIVE_START', 'FEVER_END'],
  SUPER_FEVER_START: ['SUPER_FEVER_ACTIVE'],
  SUPER_FEVER_ACTIVE: ['OVERDRIVE_START', 'JACKPOT', 'FEVER_END'],
  OVERDRIVE_START: ['OVERDRIVE_ACTIVE'],
  OVERDRIVE_ACTIVE: ['JACKPOT', 'FEVER_END'],
  JACKPOT: ['FEVER_END'],
  FEVER_END: ['IDLE'],
};

const STORAGE_KEY = 'five_goddess_fever_classic_v1';
const MAX_PROCESSED_EVENT_IDS = 500;

/** Mulberry32 deterministic seeded PRNG for reproducible tests & balanced rolls */
export class SeededRandom {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0 || 0x9e3779b9;
  }

  public next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  public nextInt(minInclusive: number, maxInclusive: number): number {
    const lo = Math.min(minInclusive, maxInclusive);
    const hi = Math.max(minInclusive, maxInclusive);
    return lo + Math.floor(this.next() * (hi - lo + 1));
  }
}

export type FeverEventListener = (event: FeverMachineEvent) => void;

interface PersistedClassicFeverPayload {
  goddesses: Record<GoddessElementId, { energy: number; unlocked: boolean }>;
  cycleCount: number;
  seed: number;
}

function createInitialGoddesses(): Record<GoddessElementId, GoddessEnergyStatus> {
  return {
    LUCK: { id: 'LUCK', energy: 0, unlocked: false, pulseTick: 0 },
    WATER: { id: 'WATER', energy: 0, unlocked: false, pulseTick: 0 },
    FIRE: { id: 'FIRE', energy: 0, unlocked: false, pulseTick: 0 },
    NATURE: { id: 'NATURE', energy: 0, unlocked: false, pulseTick: 0 },
    LIGHT: { id: 'LIGHT', energy: 0, unlocked: false, pulseTick: 0 },
  };
}

function getTierForState(state: FeverMachineState, activeJackpot: FeverJackpotRecord | null): FeverTier {
  switch (state) {
    case 'FEVER_START':
    case 'FEVER_ACTIVE':
      return 1;
    case 'SUPER_FEVER_START':
    case 'SUPER_FEVER_ACTIVE':
      return 2;
    case 'OVERDRIVE_START':
    case 'OVERDRIVE_ACTIVE':
      return 3;
    case 'JACKPOT':
      return activeJackpot?.kind === 'GODDESS_JACKPOT' ? 3 : 2;
    case 'IDLE':
    case 'FEVER_END':
    default:
      return 0;
  }
}

export function getMaxSelectableForTier(tier: FeverTier): 0 | 1 | 2 | 3 {
  if (tier === 1) return 1;
  if (tier === 2) return 2;
  if (tier === 3) return 3;
  return 0;
}

function isSelectionStartState(state: FeverMachineState): boolean {
  return state === 'FEVER_START' || state === 'SUPER_FEVER_START' || state === 'OVERDRIVE_START';
}

function computeActivePerks(selected: GoddessElementId[]): ActiveFeverPerksSummary {
  return selected.reduce<ActiveFeverPerksSummary>(
    (acc, id) => {
      const sp = GODDESS_ELEMENT_CONFIGS[id].specialty;
      acc.multiplierAdd = Math.round((acc.multiplierAdd + sp.multiplierAdd) * 100) / 100;
      acc.extraDurationMs += sp.extraDurationMs;
      acc.scoreBoostPct += sp.scoreBoostPct;
      acc.bonusBallsGrant += sp.bonusBallsGrant;
      acc.jackpotBoostPct += sp.jackpotBoostPct;
      return acc;
    },
    {
      multiplierAdd: 0,
      extraDurationMs: 0,
      scoreBoostPct: 0,
      bonusBallsGrant: 0,
      jackpotBoostPct: 0,
    }
  );
}

/**
 * Classic Event-Driven 5-Goddess Fever State Machine:
 * - Each of the 5 goddesses (LUCK, WATER, FIRE, NATURE, LIGHT) charges 0%..100% individually from gameplay.
 * - Automatic progression:
 *   - 1 unlocked -> Tier 1 FEVER (pick 1 goddess, x2.0 base + perks)
 *   - 3 unlocked -> Tier 2 SUPER FEVER (pick 2 goddesses, x3.0 base + perks + SUPER JACKPOT)
 *   - 5 unlocked -> Tier 3 GODDESS OVERDRIVE (pick 3 goddesses, x5.0 base + perks + GODDESS JACKPOT)
 * - Strictly enforces max 3 active goddesses (NEVER all 5 at once).
 */
export class FiveGoddessFeverMachine {
  private readonly config: FeverSystemConfig;
  private readonly enablePersistence: boolean;
  private rng: SeededRandom;
  private seed: number;

  private state: FeverMachineState = 'IDLE';
  private paused = false;
  private stateElapsedMs = 0;
  private stateDurationMs = 0;

  private goddesses: Record<GoddessElementId, GoddessEnergyStatus> = createInitialGoddesses();
  private highestTriggeredTierInCycle: FeverTier = 0;
  private selectedGoddesses: GoddessElementId[] = [];
  private feverBonusScore = 0;
  private activeJackpot: FeverJackpotRecord | null = null;
  private cycleCount = 0;
  private lastTransitionReason = 'ready';

  private processedEventIds = new Set<string>();
  private processedEventQueue: string[] = [];
  private listeners = new Set<FeverEventListener>();
  private lastPersistAt = 0;

  constructor(options?: {
    seed?: number;
    config?: Partial<FeverSystemConfig>;
    persist?: boolean;
  }) {
    this.seed = options?.seed ?? 20260505;
    this.rng = new SeededRandom(this.seed);
    this.enablePersistence = options?.persist ?? false;
    this.config = {
      ...DEFAULT_FEVER_SYSTEM_CONFIG,
      ...options?.config,
      multipliers: {
        ...DEFAULT_FEVER_SYSTEM_CONFIG.multipliers,
        ...(options?.config?.multipliers ?? {}),
      },
      durationsMs: {
        ...DEFAULT_FEVER_SYSTEM_CONFIG.durationsMs,
        ...(options?.config?.durationsMs ?? {}),
      },
      tierActivationBonus: {
        ...DEFAULT_FEVER_SYSTEM_CONFIG.tierActivationBonus,
        ...(options?.config?.tierActivationBonus ?? {}),
      },
      jackpotRange: {
        ...DEFAULT_FEVER_SYSTEM_CONFIG.jackpotRange,
        ...(options?.config?.jackpotRange ?? {}),
      },
      thresholds: {
        ...DEFAULT_FEVER_SYSTEM_CONFIG.thresholds,
        ...(options?.config?.thresholds ?? {}),
      },
    };

    if (this.enablePersistence) {
      this.hydrateFromStorage();
    }
  }

  public subscribe(listener: FeverEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(event: FeverMachineEvent): void {
    this.listeners.forEach((fn) => {
      try {
        fn(event);
      } catch {
        // Keep machine resilient against subscriber errors
      }
    });
  }

  public getConfig(): FeverSystemConfig {
    return this.config;
  }

  public getSnapshot(): FeverMachineSnapshot {
    const tier = getTierForState(this.state, this.activeJackpot);
    const maxSelectableGoddesses = getMaxSelectableForTier(tier);
    const activePerks = computeActivePerks(this.selectedGoddesses);
    const baseMultiplier = this.config.multipliers[tier];
    const effectiveMultiplier =
      tier > 0 ? Math.round((baseMultiplier + activePerks.multiplierAdd) * 100) / 100 : 1.0;

    const unlockedCount = GODDESS_ELEMENT_ORDER.filter((id) => this.goddesses[id].unlocked).length;
    const totalEnergy = GODDESS_ELEMENT_ORDER.reduce((sum, id) => sum + this.goddesses[id].energy, 0);
    const totalEnergyPct = Math.min(100, Math.round(totalEnergy / GODDESS_ELEMENT_ORDER.length));

    const clonedGoddesses = {} as Record<GoddessElementId, GoddessEnergyStatus>;
    for (const id of GODDESS_ELEMENT_ORDER) {
      clonedGoddesses[id] = { ...this.goddesses[id] };
    }

    return {
      state: this.state,
      tier,
      multiplier: effectiveMultiplier,
      baseMultiplier,
      paused: this.paused,
      animationLocked:
        this.state === 'FEVER_START' ||
        this.state === 'SUPER_FEVER_START' ||
        this.state === 'OVERDRIVE_START' ||
        this.state === 'JACKPOT' ||
        this.state === 'FEVER_END',
      awaitingSelection: isSelectionStartState(this.state),
      maxSelectableGoddesses,
      selectedGoddesses: [...this.selectedGoddesses],
      activePerks,
      stateElapsedMs: this.stateElapsedMs,
      stateDurationMs: this.stateDurationMs,
      remainingMs:
        this.stateDurationMs > 0 ? Math.max(0, this.stateDurationMs - this.stateElapsedMs) : 0,
      goddesses: clonedGoddesses,
      unlockedCount,
      totalEnergyPct,
      feverBonusScore: this.feverBonusScore,
      activeJackpot: this.activeJackpot ? { ...this.activeJackpot } : null,
      cycleCount: this.cycleCount,
      seed: this.seed,
      lastTransitionReason: this.lastTransitionReason,
    };
  }

  /** Toggle goddess selection during FEVER_START (max 1), SUPER_FEVER_START (max 2), or OVERDRIVE_START (max 3). */
  public toggleSelectGoddess(elementId: GoddessElementId): {
    ok: boolean;
    reason: string;
    selectedGoddesses: GoddessElementId[];
  } {
    if (!isSelectionStartState(this.state)) {
      return {
        ok: false,
        reason: 'not_in_selection_state',
        selectedGoddesses: [...this.selectedGoddesses],
      };
    }

    const tier = getTierForState(this.state, this.activeJackpot);
    const maxAllowed = getMaxSelectableForTier(tier);
    const alreadyIdx = this.selectedGoddesses.indexOf(elementId);

    if (alreadyIdx >= 0) {
      this.selectedGoddesses = this.selectedGoddesses.filter((id) => id !== elementId);
      this.emit({
        type: 'selection_changed',
        selectedGoddesses: [...this.selectedGoddesses],
        maxSelectable: maxAllowed,
        snapshot: this.getSnapshot(),
      });
      return { ok: true, reason: 'deselected', selectedGoddesses: [...this.selectedGoddesses] };
    }

    if (maxAllowed === 1) {
      this.selectedGoddesses = [elementId];
      this.emit({
        type: 'selection_changed',
        selectedGoddesses: [...this.selectedGoddesses],
        maxSelectable: maxAllowed,
        snapshot: this.getSnapshot(),
      });
      return { ok: true, reason: 'selected_single', selectedGoddesses: [...this.selectedGoddesses] };
    }

    if (this.selectedGoddesses.length >= maxAllowed) {
      return {
        ok: false,
        reason: `selection_limit_reached:${maxAllowed}`,
        selectedGoddesses: [...this.selectedGoddesses],
      };
    }

    this.selectedGoddesses = [...this.selectedGoddesses, elementId];
    this.emit({
      type: 'selection_changed',
      selectedGoddesses: [...this.selectedGoddesses],
      maxSelectable: maxAllowed,
      snapshot: this.getSnapshot(),
    });
    return { ok: true, reason: 'selected', selectedGoddesses: [...this.selectedGoddesses] };
  }

  private finalizeSelectionForCurrentTier(): void {
    const tier = getTierForState(this.state, this.activeJackpot);
    const maxAllowed = getMaxSelectableForTier(tier);
    if (maxAllowed <= 0) {
      this.selectedGoddesses = [];
      return;
    }

    const next = this.selectedGoddesses.slice(0, maxAllowed);
    if (next.length < maxAllowed) {
      const unlockedFirst = GODDESS_ELEMENT_ORDER.filter((id) => this.goddesses[id].unlocked);
      const rest = GODDESS_ELEMENT_ORDER.filter((id) => !this.goddesses[id].unlocked);
      for (const candidate of [...unlockedFirst, ...rest]) {
        if (next.length >= maxAllowed) break;
        if (!next.includes(candidate)) {
          next.push(candidate);
        }
      }
    }

    this.selectedGoddesses = next.slice(0, maxAllowed);

    const perks = computeActivePerks(this.selectedGoddesses);
    if (perks.bonusBallsGrant > 0) {
      const ballEventId = `nature_balls_${this.state}_${this.cycleCount}_${this.selectedGoddesses.join('_')}`;
      if (this.markEventProcessed(ballEventId)) {
        this.emit({
          type: 'bonus_balls_awarded',
          eventId: ballEventId,
          balls: perks.bonusBallsGrant,
          goddessId: 'NATURE',
          label: `พรเทพธิดาซากุระ (NATURE) มอบลูกเหล็กโบนัส +${perks.bonusBallsGrant} ลูก!`,
          snapshot: this.getSnapshot(),
        });
      }
    }
  }

  public confirmGoddessSelection(): boolean {
    if (!isSelectionStartState(this.state)) return false;
    this.finalizeSelectionForCurrentTier();

    if (this.state === 'FEVER_START') {
      this.transitionTo('FEVER_ACTIVE', 'player_confirmed_fever');
      return true;
    }
    if (this.state === 'SUPER_FEVER_START') {
      this.transitionTo('SUPER_FEVER_ACTIVE', 'player_confirmed_super_fever');
      return true;
    }
    if (this.state === 'OVERDRIVE_START') {
      this.transitionTo('OVERDRIVE_ACTIVE', 'player_confirmed_overdrive');
      return true;
    }
    return false;
  }

  /** Skip intro/jackpot/end overlay cleanly without losing rewards. */
  public skipAnimation(): boolean {
    if (isSelectionStartState(this.state)) {
      return this.confirmGoddessSelection();
    }
    if (this.state === 'JACKPOT') {
      this.transitionTo('FEVER_END', 'player_skipped_jackpot');
      return true;
    }
    if (this.state === 'FEVER_END') {
      this.transitionTo('IDLE', 'player_skipped_end');
      return true;
    }
    return false;
  }

  public canTransition(target: FeverMachineState): boolean {
    if (this.state === target) return false;
    return ALLOWED_FEVER_TRANSITIONS[this.state].includes(target);
  }

  public transitionTo(
    target: FeverMachineState,
    reason = 'auto'
  ): { ok: boolean; reason: string } {
    if (!this.canTransition(target)) {
      const rejectReason = `invalid_transition:${this.state}->${target}`;
      this.emit({
        type: 'transition_rejected',
        from: this.state,
        attempted: target,
        reason: rejectReason,
      });
      return { ok: false, reason: rejectReason };
    }

    const from = this.state;
    this.state = target;
    this.stateElapsedMs = 0;

    if (target === 'FEVER_START') {
      this.highestTriggeredTierInCycle = Math.max(this.highestTriggeredTierInCycle, 1) as FeverTier;
      const unlocked = GODDESS_ELEMENT_ORDER.filter((id) => this.goddesses[id].unlocked);
      this.selectedGoddesses = unlocked.slice(0, 1);
    } else if (target === 'SUPER_FEVER_START') {
      this.highestTriggeredTierInCycle = Math.max(this.highestTriggeredTierInCycle, 2) as FeverTier;
      const unlocked = GODDESS_ELEMENT_ORDER.filter((id) => this.goddesses[id].unlocked);
      this.selectedGoddesses = unlocked.slice(0, 2);
    } else if (target === 'OVERDRIVE_START') {
      this.highestTriggeredTierInCycle = 3;
      const unlocked = GODDESS_ELEMENT_ORDER.filter((id) => this.goddesses[id].unlocked);
      this.selectedGoddesses = unlocked.slice(0, 3);
    }

    const perks = computeActivePerks(this.selectedGoddesses);
    const baseDuration = this.getDurationForState(target);
    const isActivePhase =
      target === 'FEVER_ACTIVE' ||
      target === 'SUPER_FEVER_ACTIVE' ||
      target === 'OVERDRIVE_ACTIVE';
    this.stateDurationMs = isActivePhase ? baseDuration + perks.extraDurationMs : baseDuration;
    this.lastTransitionReason = reason;

    if (target === 'FEVER_START') {
      this.awardInternalBonus(
        `fever_tier1_${this.cycleCount}_${Date.now()}`,
        this.config.tierActivationBonus.fever,
        1,
        'ปลดล็อก FEVER · พลัง 1 เทพธิดา (×2.0)'
      );
    } else if (target === 'SUPER_FEVER_START') {
      this.awardInternalBonus(
        `fever_tier2_${this.cycleCount}_${Date.now()}`,
        this.config.tierActivationBonus.superFever,
        2,
        'ปลดล็อก SUPER FEVER · รวมพลัง 3 เทพธิดา (×3.0)'
      );
    } else if (target === 'OVERDRIVE_START') {
      this.awardInternalBonus(
        `fever_tier3_${this.cycleCount}_${Date.now()}`,
        this.config.tierActivationBonus.overdrive,
        3,
        'ปลดล็อก GODDESS OVERDRIVE · ครบ 5 เทพธิดา (×5.0)'
      );
    } else if (target === 'JACKPOT') {
      const kind: JackpotKind = from === 'OVERDRIVE_ACTIVE' ? 'GODDESS_JACKPOT' : 'SUPER_JACKPOT';
      const min =
        kind === 'GODDESS_JACKPOT'
          ? this.config.jackpotRange.goddessMin
          : this.config.jackpotRange.superMin;
      const max =
        kind === 'GODDESS_JACKPOT'
          ? this.config.jackpotRange.goddessMax
          : this.config.jackpotRange.superMax;
      const baseRolled = Math.round(this.rng.nextInt(min, max) / 50) * 50;
      const jackpotBoostFactor = 1 + perks.jackpotBoostPct / 100;
      const rolled = Math.round((baseRolled * jackpotBoostFactor) / 50) * 50;
      const tier: FeverTier = kind === 'GODDESS_JACKPOT' ? 3 : 2;
      const effectiveMult =
        Math.round((this.config.multipliers[tier] + perks.multiplierAdd) * 100) / 100;
      const jpEventId = `jackpot_${kind}_${this.cycleCount}_${this.rng.nextInt(1000, 9999)}`;
      const record: FeverJackpotRecord = {
        kind,
        points: rolled,
        multiplier: effectiveMult,
        timestamp: Date.now(),
        eventId: jpEventId,
      };
      this.activeJackpot = record;
      this.awardInternalBonus(
        jpEventId,
        rolled,
        tier,
        kind === 'GODDESS_JACKPOT'
          ? 'GODDESS JACKPOT · รางวัลมหาเทพธิดา!'
          : 'SUPER JACKPOT · รางวัลซูเปอร์ฟีเวอร์!'
      );
      this.emit({
        type: 'jackpot_triggered',
        jackpot: { ...record },
        snapshot: this.getSnapshot(),
      });
    } else if (target === 'IDLE') {
      this.cycleCount += 1;
      this.highestTriggeredTierInCycle = 0;
      this.goddesses = createInitialGoddesses();
      this.activeJackpot = null;
      this.selectedGoddesses = [];
      this.persistIfNeeded(true);
    }

    const snap = this.getSnapshot();
    this.emit({
      type: 'state_changed',
      from,
      to: target,
      tier: snap.tier,
      reason,
      snapshot: snap,
    });

    return { ok: true, reason };
  }

  private getDurationForState(state: FeverMachineState): number {
    const d = this.config.durationsMs;
    switch (state) {
      case 'FEVER_START':
      case 'SUPER_FEVER_START':
      case 'OVERDRIVE_START':
        // No automatic countdown during Fever selection — wait for player confirmation
        return 0;
      case 'FEVER_ACTIVE':
        return d.feverActive;
      case 'SUPER_FEVER_ACTIVE':
        return d.superFeverActive;
      case 'OVERDRIVE_ACTIVE':
        return d.overdriveActive;
      case 'JACKPOT':
        return d.jackpot;
      case 'FEVER_END':
        return d.feverEnd;
      case 'IDLE':
      default:
        return 0;
    }
  }

  private markEventProcessed(eventId: string): boolean {
    if (this.processedEventIds.has(eventId)) return false;
    this.processedEventIds.add(eventId);
    this.processedEventQueue.push(eventId);
    if (this.processedEventQueue.length > MAX_PROCESSED_EVENT_IDS) {
      const oldest = this.processedEventQueue.shift();
      if (oldest) this.processedEventIds.delete(oldest);
    }
    return true;
  }

  private awardInternalBonus(eventId: string, points: number, tier: FeverTier, label: string): void {
    if (points <= 0) return;
    if (!this.markEventProcessed(eventId)) return;
    this.feverBonusScore += points;
    this.emit({
      type: 'bonus_awarded',
      eventId,
      points,
      tier,
      label,
      snapshot: this.getSnapshot(),
    });
  }

  /** Computes deduplicated bonus points during active Fever / Super Fever / Overdrive. */
  public calculateBonusPoints(eventId: string, basePoints: number): number {
    if (basePoints <= 0) return 0;
    const bonusKey = `score_${eventId}`;
    if (!this.markEventProcessed(bonusKey)) return 0;
    const tier = getTierForState(this.state, this.activeJackpot);
    if (tier === 0) return 0;

    const perks = computeActivePerks(this.selectedGoddesses);
    const totalMult = Math.round((this.config.multipliers[tier] + perks.multiplierAdd) * 100) / 100;
    const bonusMult = Math.max(0, totalMult - 1);
    const fireBoostFactor = 1 + perks.scoreBoostPct / 100;
    const extra = Math.max(0, Math.round(basePoints * bonusMult * fireBoostFactor));

    if (extra > 0) {
      this.feverBonusScore += extra;
      this.emit({
        type: 'bonus_awarded',
        eventId: bonusKey,
        points: extra,
        tier,
        label:
          tier === 3
            ? `โบนัส GODDESS OVERDRIVE (×${totalMult.toFixed(1)})`
            : tier === 2
              ? `โบนัส SUPER FEVER (×${totalMult.toFixed(1)})`
              : `โบนัส FEVER (×${totalMult.toFixed(1)})`,
        snapshot: this.getSnapshot(),
      });
    }
    return extra;
  }

  /** Adds energy to a specific goddess element (0..100) and automatically checks tier unlocks. */
  public addGoddessEnergy(elementId: GoddessElementId, amount: number): boolean {
    if (amount <= 0) return false;
    const g = this.goddesses[elementId];
    if (g.energy >= 100 && g.unlocked) return false;

    const nextEnergy = Math.min(100, Math.round((g.energy + amount) * 10) / 10);
    if (nextEnergy === g.energy) return false;

    g.energy = nextEnergy;
    g.pulseTick += 1;

    if (!g.unlocked && g.energy >= 100) {
      g.unlocked = true;
      const unlockedCount = GODDESS_ELEMENT_ORDER.filter((id) => this.goddesses[id].unlocked).length;
      this.emit({
        type: 'goddess_unlocked',
        elementId,
        unlockedCount,
        snapshot: this.getSnapshot(),
      });
      this.evaluateTierEscalation(unlockedCount);
    }

    this.emit({
      type: 'energy_changed',
      elementIds: [elementId],
      snapshot: this.getSnapshot(),
    });
    this.persistIfNeeded(false);
    return true;
  }

  private evaluateTierEscalation(unlockedCount: number): void {
    const { feverUnlockedCount, superFeverUnlockedCount, overdriveUnlockedCount } =
      this.config.thresholds;

    if (
      unlockedCount >= overdriveUnlockedCount &&
      this.highestTriggeredTierInCycle < 3 &&
      (this.state === 'IDLE' ||
        this.state === 'FEVER_ACTIVE' ||
        this.state === 'SUPER_FEVER_ACTIVE')
    ) {
      this.transitionTo('OVERDRIVE_START', 'five_goddesses_unlocked');
      return;
    }

    if (
      unlockedCount >= superFeverUnlockedCount &&
      this.highestTriggeredTierInCycle < 2 &&
      (this.state === 'IDLE' || this.state === 'FEVER_ACTIVE')
    ) {
      this.transitionTo('SUPER_FEVER_START', 'three_goddesses_unlocked');
      return;
    }

    if (
      unlockedCount >= feverUnlockedCount &&
      this.highestTriggeredTierInCycle < 1 &&
      this.state === 'IDLE'
    ) {
      this.transitionTo('FEVER_START', 'first_goddess_unlocked');
    }
  }

  /**
   * Process a real Pachinko gameplay event and route energy to the corresponding goddess element.
   */
  public recordGameplayEvent(event: FeverGameplayEvent): {
    accepted: boolean;
    bonusPoints: number;
  } {
    if (!this.markEventProcessed(`evt_${event.eventId}`)) {
      return { accepted: false, bonusPoints: 0 };
    }

    const intensity = Math.max(0.5, Math.min(2, event.intensity ?? 1));
    const canCharge =
      this.state === 'IDLE' ||
      this.state === 'FEVER_ACTIVE' ||
      this.state === 'SUPER_FEVER_ACTIVE';

    if (canCharge) {
      switch (event.kind) {
        case 'pin_hit':
          this.addGoddessEnergy('LUCK', 1.4 * intensity);
          break;
        case 'windmill_hit':
        case 'spinner_hit':
          this.addGoddessEnergy('WATER', 5.2 * intensity);
          break;
        case 'mechanical_hit':
        case 'obstacle_hit':
          this.addGoddessEnergy('FIRE', 5.5 * intensity);
          break;
        case 'ball_collected':
          this.addGoddessEnergy('NATURE', 7.5);
          this.addGoddessEnergy('LUCK', 2.5);
          break;
        case 'bonus_hit':
          this.addGoddessEnergy('LIGHT', 15);
          this.addGoddessEnergy('FIRE', 4);
          break;
        case 'gate_hit': {
          if (event.gateType === 'super') {
            this.addGoddessEnergy('LIGHT', 30);
            this.addGoddessEnergy('LUCK', 12);
          } else if (event.gateType === 'fever') {
            this.addGoddessEnergy('LIGHT', 22);
            this.addGoddessEnergy('WATER', 10);
          } else if (event.gateType === 'bonus') {
            this.addGoddessEnergy('LIGHT', 16);
            this.addGoddessEnergy('FIRE', 12);
          } else if (event.gateType === 'character') {
            this.addGoddessEnergy('NATURE', 20);
            this.addGoddessEnergy('LUCK', 10);
          } else {
            this.addGoddessEnergy('LUCK', 12);
            this.addGoddessEnergy('NATURE', 8);
          }
          break;
        }
      }
    }

    const bonusPoints =
      event.basePoints && event.basePoints > 0
        ? this.calculateBonusPoints(event.eventId, event.basePoints)
        : 0;

    return { accepted: true, bonusPoints };
  }

  public tick(deltaMs: number): void {
    if (this.paused || this.state === 'IDLE' || deltaMs <= 0) return;

    const clamped = Math.min(250, deltaMs);
    this.stateElapsedMs += clamped;

    if (this.stateDurationMs <= 0 || this.stateElapsedMs < this.stateDurationMs) return;

    switch (this.state) {
      case 'FEVER_START':
        this.finalizeSelectionForCurrentTier();
        this.transitionTo('FEVER_ACTIVE', 'fever_start_complete');
        break;
      case 'SUPER_FEVER_START':
        this.finalizeSelectionForCurrentTier();
        this.transitionTo('SUPER_FEVER_ACTIVE', 'super_fever_start_complete');
        break;
      case 'OVERDRIVE_START':
        this.finalizeSelectionForCurrentTier();
        this.transitionTo('OVERDRIVE_ACTIVE', 'overdrive_start_complete');
        break;
      case 'FEVER_ACTIVE':
        this.transitionTo('FEVER_END', 'fever_duration_complete');
        break;
      case 'SUPER_FEVER_ACTIVE':
        this.transitionTo('JACKPOT', 'super_fever_jackpot');
        break;
      case 'OVERDRIVE_ACTIVE':
        this.transitionTo('JACKPOT', 'overdrive_jackpot');
        break;
      case 'JACKPOT':
        this.transitionTo('FEVER_END', 'jackpot_complete');
        break;
      case 'FEVER_END':
        this.transitionTo('IDLE', 'cycle_complete');
        break;
      default:
        break;
    }
  }

  public pause(): void {
    this.paused = true;
  }

  public resume(): void {
    this.paused = false;
  }

  public resetForNewRound(newSeed?: number): void {
    if (newSeed !== undefined) {
      this.seed = newSeed;
      this.rng = new SeededRandom(newSeed);
    }
    this.state = 'IDLE';
    this.paused = false;
    this.stateElapsedMs = 0;
    this.stateDurationMs = 0;
    this.highestTriggeredTierInCycle = 0;
    this.goddesses = createInitialGoddesses();
    this.selectedGoddesses = [];
    this.feverBonusScore = 0;
    this.activeJackpot = null;
    this.processedEventIds.clear();
    this.processedEventQueue = [];
    this.lastTransitionReason = 'round_reset';
    this.persistIfNeeded(true);
    this.emit({
      type: 'energy_changed',
      elementIds: [...GODDESS_ELEMENT_ORDER],
      snapshot: this.getSnapshot(),
    });
  }

  private persistIfNeeded(force: boolean): void {
    if (!this.enablePersistence || typeof window === 'undefined') return;
    const now = Date.now();
    if (!force && now - this.lastPersistAt < 1200) return;
    this.lastPersistAt = now;
    try {
      const payload: PersistedClassicFeverPayload = {
        goddesses: {
          LUCK: { energy: this.goddesses.LUCK.energy, unlocked: this.goddesses.LUCK.unlocked },
          WATER: { energy: this.goddesses.WATER.energy, unlocked: this.goddesses.WATER.unlocked },
          FIRE: { energy: this.goddesses.FIRE.energy, unlocked: this.goddesses.FIRE.unlocked },
          NATURE: { energy: this.goddesses.NATURE.energy, unlocked: this.goddesses.NATURE.unlocked },
          LIGHT: { energy: this.goddesses.LIGHT.energy, unlocked: this.goddesses.LIGHT.unlocked },
        },
        cycleCount: this.cycleCount,
        seed: this.seed,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }

  private hydrateFromStorage(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedClassicFeverPayload>;
      if (!parsed || typeof parsed !== 'object') return;
      if (parsed.goddesses) {
        for (const id of GODDESS_ELEMENT_ORDER) {
          const entry = parsed.goddesses[id];
          if (entry && typeof entry.energy === 'number' && Number.isFinite(entry.energy)) {
            this.goddesses[id] = {
              id,
              energy: Math.max(0, Math.min(100, entry.energy)),
              unlocked: Boolean(entry.unlocked),
              pulseTick: 0,
            };
          }
        }
      }
      if (typeof parsed.cycleCount === 'number' && Number.isFinite(parsed.cycleCount)) {
        this.cycleCount = Math.max(0, Math.floor(parsed.cycleCount));
      }
    } catch {
      // Ignore malformed storage
    }
  }
}

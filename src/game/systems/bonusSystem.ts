import type {
  BonusSystemSnapshot,
  CabinetBonusConfig,
  MissionTargetKind,
} from '../cabinets/types';

export interface BonusRewardEvent {
  type: 'mission_complete' | 'multiball_start' | 'jackpot_start' | 'ball_save_triggered';
  title: string;
  subtitle: string;
  rewardPoints: number;
  spawnBalls?: number;
  refundBall?: boolean;
  accentColor: string;
}

export class BonusSystem {
  private config: CabinetBonusConfig;
  private ballSaveRemainingSec = 0;
  private ballSaveActivatedForRound = false;
  private ballSavesUsed = 0;
  private readonly maxBallSavesPerRound = 3;

  private multiballRemainingSec = 0;
  private jackpotRemainingSec = 0;

  private missionProgress = 0;
  private missionTier = 1;
  private missionCompletedCount = 0;

  constructor(initialConfig: CabinetBonusConfig) {
    this.config = initialConfig;
  }

  public reset(config: CabinetBonusConfig): void {
    this.config = config;
    this.ballSaveRemainingSec = 0;
    this.ballSaveActivatedForRound = false;
    this.ballSavesUsed = 0;
    this.multiballRemainingSec = 0;
    this.jackpotRemainingSec = 0;
    this.missionProgress = 0;
    this.missionTier = 1;
    this.missionCompletedCount = 0;
  }

  public onFirstBallLaunched(): void {
    if (!this.ballSaveActivatedForRound) {
      this.ballSaveActivatedForRound = true;
      this.ballSaveRemainingSec = this.config.ballSaveDurationSec;
    }
  }

  public step(dtSec: number): boolean {
    let changed = false;
    if (this.ballSaveRemainingSec > 0) {
      const prev = Math.ceil(this.ballSaveRemainingSec);
      this.ballSaveRemainingSec = Math.max(0, this.ballSaveRemainingSec - dtSec);
      if (Math.ceil(this.ballSaveRemainingSec) !== prev) changed = true;
    }
    if (this.multiballRemainingSec > 0) {
      const prev = Math.ceil(this.multiballRemainingSec);
      this.multiballRemainingSec = Math.max(0, this.multiballRemainingSec - dtSec);
      if (Math.ceil(this.multiballRemainingSec) !== prev) changed = true;
    }
    if (this.jackpotRemainingSec > 0) {
      const prev = Math.ceil(this.jackpotRemainingSec);
      this.jackpotRemainingSec = Math.max(0, this.jackpotRemainingSec - dtSec);
      if (Math.ceil(this.jackpotRemainingSec) !== prev) changed = true;
    }
    return changed;
  }

  public getBonusMultiplier(): number {
    let mult = 1;
    if (this.jackpotRemainingSec > 0) mult += 0.5;
    if (this.multiballRemainingSec > 0) mult += 0.25;
    return mult;
  }

  public triggerMultiball(): BonusRewardEvent {
    this.multiballRemainingSec = Math.max(this.multiballRemainingSec, 12);
    this.ballSaveRemainingSec = Math.max(this.ballSaveRemainingSec, 6);
    return {
      type: 'multiball_start',
      title: `MULTIBALL +${this.config.multiballCount} ลูก!`,
      subtitle: 'ปล่อยลูกเหล็กโบนัสพร้อมกัน · เปิด BALL SAVE 6 วิ',
      rewardPoints: 100,
      spawnBalls: this.config.multiballCount,
      accentColor: '#22d3ee',
    };
  }

  public triggerJackpotMode(): BonusRewardEvent {
    this.jackpotRemainingSec = Math.max(
      this.jackpotRemainingSec,
      this.config.jackpotDurationSec
    );
    return {
      type: 'jackpot_start',
      title: 'JACKPOT MODE ทำงาน!',
      subtitle: `คะแนนอุปสรรค ×1.5 เป็นเวลา ${this.config.jackpotDurationSec} วินาที`,
      rewardPoints: 0,
      accentColor: '#fbbf24',
    };
  }

  public tryConsumeBallSave(): BonusRewardEvent | null {
    if (this.ballSaveRemainingSec <= 0 || this.ballSavesUsed >= this.maxBallSavesPerRound) {
      return null;
    }
    this.ballSavesUsed += 1;
    return {
      type: 'ball_save_triggered',
      title: 'BALL SAVE ทำงาน!',
      subtitle: 'คืนลูกเหล็กฟรี +1 ลูกเข้าถาดยิงทันที',
      rewardPoints: 0,
      refundBall: true,
      accentColor: '#34d399',
    };
  }

  public recordMissionEvent(kind: MissionTargetKind): BonusRewardEvent | null {
    const m = this.config.mission;
    if (m.targetKind !== kind) return null;

    const required = m.requiredHits * this.missionTier;
    this.missionProgress += 1;
    if (this.missionProgress >= required) {
      const reward = Math.round(m.rewardPoints * (1 + (this.missionTier - 1) * 0.5));
      this.missionCompletedCount += 1;
      this.missionTier += 1;
      this.missionProgress = 0;
      this.jackpotRemainingSec = Math.max(this.jackpotRemainingSec, 10);
      return {
        type: 'mission_complete',
        title: `พิชิตภารกิจสำเร็จ! +${reward} แต้ม`,
        subtitle: `${m.title} (ระดับ ${this.missionCompletedCount}) · เปิด JACKPOT 10 วิ`,
        rewardPoints: reward,
        accentColor: '#fbbf24',
      };
    }
    return null;
  }

  public getSnapshot(dropTargetsRemaining: number, dropTargetsTotal: number): BonusSystemSnapshot {
    const m = this.config.mission;
    const target = m.requiredHits * this.missionTier;
    const reward = Math.round(m.rewardPoints * (1 + (this.missionTier - 1) * 0.5));
    return {
      ballSaveActive: this.ballSaveRemainingSec > 0 && this.ballSavesUsed < this.maxBallSavesPerRound,
      ballSaveRemainingSec: Math.ceil(this.ballSaveRemainingSec),
      multiballActive: this.multiballRemainingSec > 0,
      multiballRemainingSec: Math.ceil(this.multiballRemainingSec),
      jackpotActive: this.jackpotRemainingSec > 0,
      jackpotRemainingSec: Math.ceil(this.jackpotRemainingSec),
      bonusMultiplier: this.getBonusMultiplier(),
      missionTitle: m.title,
      missionProgress: this.missionProgress,
      missionTarget: target,
      missionCompleted: this.missionCompletedCount > 0,
      missionRewardPoints: reward,
      dropTargetsRemaining,
      dropTargetsTotal,
    };
  }
}

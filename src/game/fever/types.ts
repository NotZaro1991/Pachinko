import type { CharacterId, GateType } from '../../types/game';

export type GoddessElementId = 'LUCK' | 'WATER' | 'FIRE' | 'NATURE' | 'LIGHT';

export type FeverMachineState =
  | 'IDLE'
  | 'FEVER_START'
  | 'FEVER_ACTIVE'
  | 'SUPER_FEVER_START'
  | 'SUPER_FEVER_ACTIVE'
  | 'OVERDRIVE_START'
  | 'OVERDRIVE_ACTIVE'
  | 'JACKPOT'
  | 'FEVER_END';

export type FeverTier = 0 | 1 | 2 | 3;

export type JackpotKind = 'SUPER_JACKPOT' | 'GODDESS_JACKPOT';

export interface GoddessSpecialtyPerk {
  roleLabel: string;
  perkBadge: string;
  perkDescription: string;
  multiplierAdd: number;
  extraDurationMs: number;
  scoreBoostPct: number;
  bonusBallsGrant: number;
  jackpotBoostPct: number;
}

export interface GoddessElementConfig {
  id: GoddessElementId;
  order: number;
  characterId: CharacterId;
  thaiName: string;
  englishName: string;
  elementThai: string;
  kanjiCrest: string;
  symbolIcon: string;
  primaryColor: string;
  secondaryColor: string;
  glowRgba: string;
  skillName: string;
  skillEffect: string;
  specialty: GoddessSpecialtyPerk;
  unlockCondition: string;
  soundPitchHz: number;
  particleKind: 'heart' | 'droplet' | 'flame' | 'petal' | 'star';
  portraitPath: string;
  overdrivePortraitPath: string;
}

export interface ActiveFeverPerksSummary {
  multiplierAdd: number;
  extraDurationMs: number;
  scoreBoostPct: number;
  bonusBallsGrant: number;
  jackpotBoostPct: number;
}

export interface GoddessEnergyStatus {
  id: GoddessElementId;
  energy: number; // 0..100
  unlocked: boolean;
  pulseTick: number;
}

export interface FeverSystemConfig {
  multipliers: Record<FeverTier, number>;
  durationsMs: {
    feverStart: number;
    feverActive: number;
    superFeverStart: number;
    superFeverActive: number;
    overdriveStart: number;
    overdriveActive: number;
    jackpot: number;
    feverEnd: number;
  };
  tierActivationBonus: {
    fever: number;
    superFever: number;
    overdrive: number;
  };
  jackpotRange: {
    superMin: number;
    superMax: number;
    goddessMin: number;
    goddessMax: number;
  };
  thresholds: {
    feverUnlockedCount: number;
    superFeverUnlockedCount: number;
    overdriveUnlockedCount: number;
  };
}

export interface FeverGameplayEvent {
  eventId: string;
  kind:
    | 'pin_hit'
    | 'windmill_hit'
    | 'spinner_hit'
    | 'mechanical_hit'
    | 'obstacle_hit'
    | 'ball_collected'
    | 'gate_hit'
    | 'bonus_hit';
  gateType?: GateType;
  basePoints?: number;
  intensity?: number;
}

export interface FeverJackpotRecord {
  kind: JackpotKind;
  points: number;
  multiplier: number;
  timestamp: number;
  eventId: string;
}

export interface FeverMachineSnapshot {
  state: FeverMachineState;
  tier: FeverTier;
  multiplier: number;
  baseMultiplier: number;
  paused: boolean;
  animationLocked: boolean;
  awaitingSelection: boolean;
  /** Tier 1 = 1 goddess, Tier 2 = 2 goddesses, Tier 3 = 3 goddesses (NEVER all 5 at once) */
  maxSelectableGoddesses: 0 | 1 | 2 | 3;
  selectedGoddesses: GoddessElementId[];
  activePerks: ActiveFeverPerksSummary;
  stateElapsedMs: number;
  stateDurationMs: number;
  remainingMs: number;
  goddesses: Record<GoddessElementId, GoddessEnergyStatus>;
  unlockedCount: number;
  totalEnergyPct: number;
  feverBonusScore: number;
  activeJackpot: FeverJackpotRecord | null;
  cycleCount: number;
  seed: number;
  lastTransitionReason: string;
}

export type FeverMachineEvent =
  | {
      type: 'state_changed';
      from: FeverMachineState;
      to: FeverMachineState;
      tier: FeverTier;
      reason: string;
      snapshot: FeverMachineSnapshot;
    }
  | {
      type: 'transition_rejected';
      from: FeverMachineState;
      attempted: FeverMachineState;
      reason: string;
    }
  | {
      type: 'goddess_unlocked';
      elementId: GoddessElementId;
      unlockedCount: number;
      snapshot: FeverMachineSnapshot;
    }
  | {
      type: 'selection_changed';
      selectedGoddesses: GoddessElementId[];
      maxSelectable: 0 | 1 | 2 | 3;
      snapshot: FeverMachineSnapshot;
    }
  | {
      type: 'bonus_balls_awarded';
      eventId: string;
      balls: number;
      goddessId: GoddessElementId;
      label: string;
      snapshot: FeverMachineSnapshot;
    }
  | {
      type: 'bonus_awarded';
      eventId: string;
      points: number;
      tier: FeverTier;
      label: string;
      snapshot: FeverMachineSnapshot;
    }
  | {
      type: 'jackpot_triggered';
      jackpot: FeverJackpotRecord;
      snapshot: FeverMachineSnapshot;
    }
  | {
      type: 'energy_changed';
      elementIds: GoddessElementId[];
      snapshot: FeverMachineSnapshot;
    };

export const GODDESS_ELEMENT_ORDER: GoddessElementId[] = [
  'LUCK',
  'WATER',
  'FIRE',
  'NATURE',
  'LIGHT',
];

export const DEFAULT_FEVER_SYSTEM_CONFIG: FeverSystemConfig = {
  multipliers: {
    0: 1.0,
    1: 2.0,
    2: 3.0,
    3: 5.0,
  },
  durationsMs: {
    feverStart: 9000,
    feverActive: 22000,
    superFeverStart: 10000,
    superFeverActive: 26000,
    overdriveStart: 12000,
    overdriveActive: 30000,
    jackpot: 3800,
    feverEnd: 1800,
  },
  tierActivationBonus: {
    fever: 400,
    superFever: 900,
    overdrive: 1800,
  },
  jackpotRange: {
    superMin: 1500,
    superMax: 3000,
    goddessMin: 3500,
    goddessMax: 6500,
  },
  thresholds: {
    feverUnlockedCount: 1,
    superFeverUnlockedCount: 3,
    overdriveUnlockedCount: 5,
  },
};

export const GODDESS_ELEMENT_CONFIGS: Record<GoddessElementId, GoddessElementConfig> = {
  LUCK: {
    id: 'LUCK',
    order: 1,
    characterId: 'reina',
    thaiName: 'เบนิฮิเมะ',
    englishName: 'LUCK',
    elementThai: 'พลังโชคลาภสีชาด',
    kanjiCrest: '運',
    symbolIcon: '✦',
    primaryColor: '#f43f5e',
    secondaryColor: '#fda4af',
    glowRgba: 'rgba(244, 63, 94, 0.38)',
    skillName: 'Crimson Fortune',
    skillEffect: 'เพิ่มตัวคูณฟีเวอร์ +0.5× ตลอดรอบ',
    specialty: {
      roleLabel: 'สายตัวคูณโชคลาภ',
      perkBadge: '+0.5× คูณคะแนน',
      perkDescription: 'เพิ่มตัวคูณคะแนนอีก +0.5× ทุกจังหวะทำแต้มตลอดช่วงฟีเวอร์',
      multiplierAdd: 0.5,
      extraDurationMs: 0,
      scoreBoostPct: 0,
      bonusBallsGrant: 0,
      jackpotBoostPct: 0,
    },
    unlockCondition: 'สะสมพลังจากการชนหมุดและช่องรับลูกเหล็กครบ 100%',
    soundPitchHz: 523.25,
    particleKind: 'heart',
    portraitPath: '/assets/aistudio/1_49844cf9.webp',
    overdrivePortraitPath: '/assets/aistudio/7_3f81aefe.webp',
  },
  WATER: {
    id: 'WATER',
    order: 2,
    characterId: 'mizuki',
    thaiName: 'มิซึกิ',
    englishName: 'WATER',
    elementThai: 'พลังสายน้ำจันทรา',
    kanjiCrest: '水',
    symbolIcon: '◈',
    primaryColor: '#22d3ee',
    secondaryColor: '#67e8f9',
    glowRgba: 'rgba(34, 211, 238, 0.38)',
    skillName: 'Lunar Cascade',
    skillEffect: 'ขยายเวลาช่วงฟีเวอร์เพิ่ม +6 วินาที',
    specialty: {
      roleLabel: 'สายต่อเวลาคุมจังหวะ',
      perkBadge: '+6 วิ ต่อเวลา',
      perkDescription: 'ยืดเวลาโหมดฟีเวอร์เพิ่มอีก 6 วินาทีเต็ม เก็บคะแนนต่อเนื่องยาวขึ้น',
      multiplierAdd: 0,
      extraDurationMs: 6000,
      scoreBoostPct: 0,
      bonusBallsGrant: 0,
      jackpotBoostPct: 0,
    },
    unlockCondition: 'สะสมพลังจากกังหัน ใบพัด และกลไกหมุนครบ 100%',
    soundPitchHz: 587.33,
    particleKind: 'droplet',
    portraitPath: '/assets/aistudio/1_88c12dcb.webp',
    overdrivePortraitPath: '/assets/aistudio/7_236e2efb.webp',
  },
  FIRE: {
    id: 'FIRE',
    order: 3,
    characterId: 'akari',
    thaiName: 'อากาเนะ',
    englishName: 'FIRE',
    elementThai: 'พลังเพลิงสุริยัน',
    kanjiCrest: '火',
    symbolIcon: '▲',
    primaryColor: '#f97316',
    secondaryColor: '#fbbf24',
    glowRgba: 'rgba(249, 115, 22, 0.38)',
    skillName: 'Solar Ignition',
    skillEffect: 'เพิ่มแต้มโบนัสปะทะ +25% ทุกครั้งที่ได้แต้ม',
    specialty: {
      roleLabel: 'สายเร่งแต้มปะทะ',
      perkBadge: '+25% แต้มโบนัส',
      perkDescription: 'เสริมแต้มโบนัสอีก +25% ทุกครั้งที่ลูกเหล็กเข้าช่องหรือชนเป้า',
      multiplierAdd: 0,
      extraDurationMs: 0,
      scoreBoostPct: 25,
      bonusBallsGrant: 0,
      jackpotBoostPct: 0,
    },
    unlockCondition: 'สะสมพลังจากบัมเปอร์ เป้ากลไก และตัวดีดสปริงครบ 100%',
    soundPitchHz: 659.25,
    particleKind: 'flame',
    portraitPath: '/assets/aistudio/1_aed61ef4.webp',
    overdrivePortraitPath: '/assets/aistudio/7_5c3292a1.webp',
  },
  NATURE: {
    id: 'NATURE',
    order: 4,
    characterId: 'sakura',
    thaiName: 'ซากุระ',
    englishName: 'NATURE',
    elementThai: 'พลังบุปผาซากุระ',
    kanjiCrest: '桜',
    symbolIcon: '✿',
    primaryColor: '#f472b6',
    secondaryColor: '#fbcfe8',
    glowRgba: 'rgba(244, 114, 182, 0.38)',
    skillName: 'Sakura Gift',
    skillEffect: 'เสริมตัวคูณคะแนน +0.35× และแต้มโบนัส +25% ตลอดช่วงฟีเวอร์',
    specialty: {
      roleLabel: 'สายบุปผาเสริมแต้ม',
      perkBadge: '+0.35× & +25% แต้ม',
      perkDescription: 'เพิ่มตัวคูณคะแนน +0.35× พร้อมโบนัสแต้มพิเศษ +25% ตลอดช่วงฟีเวอร์',
      multiplierAdd: 0.35,
      extraDurationMs: 0,
      scoreBoostPct: 0.25,
      bonusBallsGrant: 0,
      jackpotBoostPct: 0,
    },
    unlockCondition: 'สะสมพลังจากการเข้าช่องเก็บลูกและประตูตัวละครครบ 100%',
    soundPitchHz: 783.99,
    particleKind: 'petal',
    portraitPath: '/assets/aistudio/1_1a68eb83.webp',
    overdrivePortraitPath: '/assets/aistudio/7_0abd920c.webp',
  },
  LIGHT: {
    id: 'LIGHT',
    order: 5,
    characterId: 'kaori',
    thaiName: 'โยรุ',
    englishName: 'LIGHT',
    elementThai: 'พลังแสงดารา',
    kanjiCrest: '光',
    symbolIcon: '★',
    primaryColor: '#facc15',
    secondaryColor: '#fef08a',
    glowRgba: 'rgba(250, 204, 21, 0.4)',
    skillName: 'Astral Jackpot',
    skillEffect: 'เพิ่มรางวัล Jackpot อีก +35%',
    specialty: {
      roleLabel: 'สายแจ็คพอตดารา',
      perkBadge: '+35% แจ็คพอต',
      perkDescription: 'ขยายมูลค่ารางวัล Jackpot เพิ่มอีก +35% เมื่อปิดรอบขั้นสูง',
      multiplierAdd: 0,
      extraDurationMs: 0,
      scoreBoostPct: 0,
      bonusBallsGrant: 0,
      jackpotBoostPct: 35,
    },
    unlockCondition: 'สะสมพลังจากประตูโบนัส ฟีเวอร์ และซูเปอร์ฟีเวอร์ครบ 100%',
    soundPitchHz: 880.0,
    particleKind: 'star',
    portraitPath: '/assets/aistudio/1_c15185d9.webp',
    overdrivePortraitPath: '/assets/aistudio/7_047c8b8a.webp',
  },
};

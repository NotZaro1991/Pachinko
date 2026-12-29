import cabinetsJson from './cabinets.json';
import { CABINET_LORE_MAP } from './cabinetLore';
import type { CabinetConfiguration, CabinetId } from './types';

export const CABINET_LIST: CabinetConfiguration[] = (
  cabinetsJson as unknown as Array<Omit<CabinetConfiguration, 'boundSkillId' | 'originStory' | 'cabinetMotto'>>
).map((cfg) => {
  const lore = CABINET_LORE_MAP[cfg.id] ?? CABINET_LORE_MAP[1];
  return {
    ...cfg,
    boundSkillId: lore.boundSkillId,
    originStory: lore.originStory,
    cabinetMotto: lore.cabinetMotto,
  };
});

export const CABINET_MAP: Record<CabinetId, CabinetConfiguration> = CABINET_LIST.reduce(
  (acc, cfg) => {
    acc[cfg.id] = cfg;
    return acc;
  },
  {} as Record<CabinetId, CabinetConfiguration>
);

export function getCabinetConfiguration(cabinetId: CabinetId): CabinetConfiguration {
  return CABINET_MAP[cabinetId] ?? CABINET_MAP[1];
}

export function getAllCabinetConfigurations(): readonly CabinetConfiguration[] {
  return CABINET_LIST;
}

export function getCabinetMechanicSummary(cabinetId: CabinetId): {
  spinners: number;
  slidingMechanisms: number;
  bumpers: number;
  targets: number;
  ramps: number;
  saucers: number;
  flippers: number;
} {
  const cfg = getCabinetConfiguration(cabinetId);
  return {
    spinners: cfg.spinners.length,
    slidingMechanisms: cfg.mechanisms.length,
    bumpers: cfg.popBumpers.length + cfg.slingshots.length,
    targets: cfg.dropTargets.length + cfg.standUpTargets.length + cfg.movingTargets.length,
    ramps: cfg.ramps.length,
    saucers: cfg.saucers.length,
    flippers: cfg.flippers.length,
  };
}

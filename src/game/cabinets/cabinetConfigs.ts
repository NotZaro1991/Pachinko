import { CABINET_LIST, CABINET_MAP } from './cabinetManager';
import {
  generateRoundSeed,
  loadActiveRoundSession,
  saveActiveRoundSession,
  selectRandomCabinetId,
  startNewRandomRoundSession,
} from './cabinetRandomizer';
import type { CabinetConfiguration, CabinetId } from './types';

export const CABINET_CONFIGURATIONS: CabinetConfiguration[] = CABINET_LIST;
export const CABINET_CONFIG_MAP: Record<CabinetId, CabinetConfiguration> = CABINET_MAP;

export {
  generateRoundSeed,
  loadActiveRoundSession,
  saveActiveRoundSession,
  selectRandomCabinetId,
  startNewRandomRoundSession,
};

const DISCOVERED_CABINETS_KEY = 'goddess_pachinko_discovered_cabinets_v1';

export function loadDiscoveredCabinets(): CabinetId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DISCOVERED_CABINETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter(
      (n): n is CabinetId => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 10
    );
    return Array.from(new Set(valid)).sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export function recordDiscoveredCabinet(cabinetId: CabinetId): {
  list: CabinetId[];
  isNew: boolean;
} {
  const existing = loadDiscoveredCabinets();
  if (existing.includes(cabinetId)) {
    return { list: existing, isNew: false };
  }
  const next = [...existing, cabinetId].sort((a, b) => a - b);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DISCOVERED_CABINETS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return { list: next, isNew: true };
}

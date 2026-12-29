import type { CabinetId, RoundSessionRecord } from './types';

const ROUND_SESSION_KEY = 'goddess_pachinko_active_round_v2';

/**
 * Generates a uniform random Cabinet ID (1..10) using Web Crypto when available.
 * Explicitly allows repeating the same cabinet across consecutive rounds per spec.
 * Strictly for new round creation — NEVER called mid-round.
 */
export function selectRandomCabinetId(_previousId?: CabinetId | null): CabinetId {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return ((arr[0] % 10) + 1) as CabinetId;
  }
  return (Math.floor(Math.random() * 10) + 1) as CabinetId;
}

/**
 * Creates a compact, readable deterministic-style round seed string (e.g. "R4F9-8B2C").
 */
export function generateRoundSeed(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const buf = new Uint8Array(8);
    window.crypto.getRandomValues(buf);
    for (let i = 0; i < 8; i++) {
      out += chars[buf[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 8; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `${out.slice(0, 4)}-${out.slice(4, 8)}`;
}

export function loadActiveRoundSession(): RoundSessionRecord {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(ROUND_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<RoundSessionRecord>;
        if (
          typeof parsed.cabinetId === 'number' &&
          Number.isInteger(parsed.cabinetId) &&
          parsed.cabinetId >= 1 &&
          parsed.cabinetId <= 10 &&
          typeof parsed.roundNumber === 'number' &&
          parsed.roundNumber >= 1 &&
          typeof parsed.seed === 'string' &&
          parsed.seed.length >= 4
        ) {
          return {
            roundNumber: parsed.roundNumber,
            cabinetId: parsed.cabinetId as CabinetId,
            seed: parsed.seed,
            startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : Date.now(),
          };
        }
      }
    } catch {
      // Fallback to creating a fresh round session
    }
  }

  const fresh: RoundSessionRecord = {
    roundNumber: 1,
    cabinetId: selectRandomCabinetId(),
    seed: generateRoundSeed(),
    startedAt: Date.now(),
  };
  saveActiveRoundSession(fresh);
  return fresh;
}

export function saveActiveRoundSession(session: RoundSessionRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ROUND_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function startNewRandomRoundSession(
  previousSession?: RoundSessionRecord | null
): RoundSessionRecord {
  const next: RoundSessionRecord = {
    roundNumber: (previousSession?.roundNumber ?? 0) + 1,
    cabinetId: selectRandomCabinetId(previousSession?.cabinetId),
    seed: generateRoundSeed(),
    startedAt: Date.now(),
  };
  saveActiveRoundSession(next);
  return next;
}

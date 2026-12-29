/**
 * Automated verification suite for Japanese Beauty Pachinko Complete Revision:
 * 1. Classic Five Goddess Fever System:
 *    - Individual 5-goddess energy bars (LUCK, WATER, FIRE, NATURE, LIGHT) 0% -> 100%
 *    - Automatic tier progression:
 *      1 unlocked -> Tier 1 FEVER (x2.0 base, max 1 goddess)
 *      3 unlocked -> Tier 2 SUPER FEVER (x3.0 base, max 2 goddesses, SUPER_JACKPOT)
 *      5 unlocked -> Tier 3 GODDESS OVERDRIVE (x5.0 base, max 3 goddesses, GODDESS_JACKPOT, NEVER all 5)
 *    - Event deduplication, perks, skipAnimation, and clean cycle reset to IDLE
 * 2. All 10 Characters have 10 unique generated WebP Sanctuary Backgrounds & names
 * 3. Category-less random teasing quote pool draws across all 3 pools without consecutive repeats
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FiveGoddessFeverMachine } from './FiveGoddessFeverMachine';
import { FIVE_GODDESSES } from '../../data/characters';
import {
  NOVEL_ARCHIVE_LINES,
  NOVEL_CATEGORY_ORDER,
  pickNextNovelLine,
} from '../../data/novelArchive';

function advanceTime(machine: FiveGoddessFeverMachine, totalMs: number, stepMs = 100): void {
  let elapsed = 0;
  while (elapsed < totalMs) {
    const dt = Math.min(stepMs, totalMs - elapsed);
    machine.tick(dt);
    elapsed += dt;
  }
}

function testClassicFiveGoddessTierProgression(): void {
  const m = new FiveGoddessFeverMachine({ seed: 101 });

  // Initial state: IDLE, 0/5 unlocked, 1.0x multiplier
  let snap = m.getSnapshot();
  assert.equal(snap.state, 'IDLE');
  assert.equal(snap.unlockedCount, 0);
  assert.equal(snap.multiplier, 1.0);

  // Unlock 1st goddess (LUCK) -> automatically enters FEVER_START (Tier 1, max 1 selectable)
  m.addGoddessEnergy('LUCK', 100);
  snap = m.getSnapshot();
  assert.equal(snap.goddesses.LUCK.unlocked, true);
  assert.equal(snap.unlockedCount, 1);
  assert.equal(snap.state, 'FEVER_START');
  assert.equal(snap.tier, 1);
  assert.equal(snap.maxSelectableGoddesses, 1);
  assert.equal(snap.baseMultiplier, 2.0);
  assert.equal(snap.remainingMs, 0);

  // Selection states must NOT auto-countdown or auto-close on tick()
  advanceTime(m, 15000);
  assert.equal(m.getSnapshot().state, 'FEVER_START');

  // Confirm selection -> FEVER_ACTIVE with LUCK perk (+0.5x => 2.5x)
  m.toggleSelectGoddess('LUCK'); // deselect
  m.toggleSelectGoddess('LUCK'); // select
  assert.deepEqual(m.getSnapshot().selectedGoddesses, ['LUCK']);
  assert.equal(m.confirmGoddessSelection(), true);
  snap = m.getSnapshot();
  assert.equal(snap.state, 'FEVER_ACTIVE');
  assert.equal(snap.multiplier, 2.5);

  // Deduplicated bonus points during active Tier 1 Fever
  const bonus1 = m.calculateBonusPoints('hit_1', 100);
  assert.equal(bonus1, 150); // 100 * (2.5 - 1.0)
  assert.equal(m.calculateBonusPoints('hit_1', 100), 0); // Duplicate ignored

  // Unlock 2 more goddesses (WATER, FIRE -> total 3/5) -> automatically escalates to SUPER_FEVER_START (Tier 2, max 2)
  m.addGoddessEnergy('WATER', 100);
  assert.equal(m.getSnapshot().state, 'FEVER_ACTIVE'); // Still Tier 1 at 2/5
  m.addGoddessEnergy('FIRE', 100);
  snap = m.getSnapshot();
  assert.equal(snap.unlockedCount, 3);
  assert.equal(snap.state, 'SUPER_FEVER_START');
  assert.equal(snap.tier, 2);
  assert.equal(snap.maxSelectableGoddesses, 2);
  assert.equal(snap.baseMultiplier, 3.0);

  // Selecting a 3rd goddess during Tier 2 MUST be rejected (max 2)
  const overSelectTier2 = m.toggleSelectGoddess('FIRE');
  assert.equal(overSelectTier2.ok, false);
  assert.equal(m.getSnapshot().selectedGoddesses.length, 2);

  // Confirm Tier 2 -> SUPER_FEVER_ACTIVE
  assert.equal(m.confirmGoddessSelection(), true);
  assert.equal(m.getSnapshot().state, 'SUPER_FEVER_ACTIVE');

  // Unlock remaining 2 goddesses (NATURE, LIGHT -> total 5/5) -> automatically escalates to OVERDRIVE_START (Tier 3, max 3)
  m.addGoddessEnergy('NATURE', 100);
  assert.equal(m.getSnapshot().state, 'SUPER_FEVER_ACTIVE'); // Still Tier 2 at 4/5
  m.addGoddessEnergy('LIGHT', 100);
  snap = m.getSnapshot();
  assert.equal(snap.unlockedCount, 5);
  assert.equal(snap.state, 'OVERDRIVE_START');
  assert.equal(snap.tier, 3);
  assert.equal(snap.maxSelectableGoddesses, 3);
  assert.equal(snap.baseMultiplier, 5.0);

  // Selecting a 4th goddess during Tier 3 MUST be rejected (strictly max 3, NEVER all 5)
  const overSelectTier3 = m.toggleSelectGoddess('NATURE');
  assert.equal(overSelectTier3.ok, false);
  assert.equal(m.getSnapshot().selectedGoddesses.length, 3);

  // Confirm Tier 3 -> OVERDRIVE_ACTIVE (WATER perk extends duration beyond base 30s)
  assert.equal(m.confirmGoddessSelection(), true);
  const overdriveDurationMs = m.getSnapshot().stateDurationMs;
  assert.equal(m.getSnapshot().state, 'OVERDRIVE_ACTIVE');
  assert.ok(overdriveDurationMs > 30000, 'WATER perk should extend OVERDRIVE_ACTIVE duration');

  // Complete OVERDRIVE_ACTIVE -> MUST trigger GODDESS_JACKPOT -> FEVER_END -> IDLE
  advanceTime(m, overdriveDurationMs + 200);
  snap = m.getSnapshot();
  assert.equal(snap.state, 'JACKPOT');
  assert.equal(snap.activeJackpot?.kind, 'GODDESS_JACKPOT');
  assert.ok((snap.activeJackpot?.points ?? 0) >= m.getConfig().jackpotRange.goddessMin);

  // Skip jackpot & end animations cleanly without losing rewards
  const scoreBeforeSkip = snap.feverBonusScore;
  assert.equal(m.skipAnimation(), true);
  assert.equal(m.getSnapshot().state, 'FEVER_END');
  assert.equal(m.skipAnimation(), true);
  snap = m.getSnapshot();
  assert.equal(snap.state, 'IDLE');
  assert.equal(snap.cycleCount, 1);
  assert.equal(snap.unlockedCount, 0);
  assert.equal(snap.feverBonusScore, scoreBeforeSkip);
}

function testGameplayEventRoutingAndDeduplication(): void {
  const m = new FiveGoddessFeverMachine({ seed: 202 });

  const r1 = m.recordGameplayEvent({ eventId: 'pin_001', kind: 'pin_hit', intensity: 1.0 });
  assert.equal(r1.accepted, true);
  assert.ok(m.getSnapshot().goddesses.LUCK.energy > 0);

  // Duplicate eventId ignored
  const energyBefore = m.getSnapshot().goddesses.LUCK.energy;
  const r2 = m.recordGameplayEvent({ eventId: 'pin_001', kind: 'pin_hit', intensity: 1.0 });
  assert.equal(r2.accepted, false);
  assert.equal(m.getSnapshot().goddesses.LUCK.energy, energyBefore);

  // Route to WATER, FIRE, NATURE, LIGHT individually
  m.recordGameplayEvent({ eventId: 'wm_001', kind: 'windmill_hit', intensity: 1.0 });
  m.recordGameplayEvent({ eventId: 'mech_001', kind: 'mechanical_hit', intensity: 1.0 });
  m.recordGameplayEvent({ eventId: 'col_001', kind: 'ball_collected' });
  m.recordGameplayEvent({ eventId: 'bon_001', kind: 'bonus_hit' });

  const g = m.getSnapshot().goddesses;
  assert.ok(g.LUCK.energy > 0);
  assert.ok(g.WATER.energy > 0);
  assert.ok(g.FIRE.energy > 0);
  assert.ok(g.NATURE.energy > 0);
  assert.ok(g.LIGHT.energy > 0);
}

function testTenUniqueCharacterSanctuaryBackgrounds(): void {
  assert.equal(FIVE_GODDESSES.length, 10, 'Must have exactly 10 Goddess characters');

  const bgPaths = new Set<string>();
  const sanctuaryNames = new Set<string>();

  for (const g of FIVE_GODDESSES) {
    assert.ok(g.backgroundPath.startsWith('/assets/backgrounds/bg_'), `Invalid bgPath for ${g.id}`);
    assert.ok(g.backgroundPath.endsWith('.webp'), `Expected optimized .webp background for ${g.id}`);
    assert.ok(g.sanctuaryName.length > 0, `Missing sanctuaryName for ${g.id}`);
    assert.ok(g.backgroundFallbackGradient.includes('gradient'), `Missing fallback gradient for ${g.id}`);

    bgPaths.add(g.backgroundPath);
    sanctuaryNames.add(g.sanctuaryName);

    const diskPath = path.join(process.cwd(), 'public', g.backgroundPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Generated WebP asset missing on disk: ${diskPath}`);
    const stat = fs.statSync(diskPath);
    assert.ok(stat.size > 10_000, `Generated WebP asset unexpectedly small: ${diskPath}`);
  }

  assert.equal(bgPaths.size, 10, 'All 10 characters MUST have 10 unique background files (0 duplicates)');
  assert.equal(sanctuaryNames.size, 10, 'All 10 characters MUST have 10 unique sanctuary names');
}

function testCategorylessRandomTeasingQuotePool(): void {
  assert.deepEqual(NOVEL_CATEGORY_ORDER, ['cool', 'sweet', 'spicy']);
  for (const cat of NOVEL_CATEGORY_ORDER) {
    const count = NOVEL_ARCHIVE_LINES.filter((l) => l.category === cat).length;
    assert.ok(count >= 10, `Category ${cat} should have at least 10 teasing lines`);
  }

  // Rolling with 'all' draws from all 3 pools without consecutive duplicates
  const seenCategories = new Set<string>();
  let lastId: string | null = null;
  for (let i = 0; i < 80; i++) {
    const picked = pickNextNovelLine('all', lastId);
    if (lastId !== null) {
      assert.notEqual(picked.id, lastId, 'Random teasing quotes must never repeat consecutively');
    }
    seenCategories.add(picked.category);
    lastId = picked.id;
  }
  assert.equal(seenCategories.size, 3, 'Category-less random pool should sample across all 3 pools');
}

testClassicFiveGoddessTierProgression();
testGameplayEventRoutingAndDeduplication();
testTenUniqueCharacterSanctuaryBackgrounds();
testCategorylessRandomTeasingQuotePool();
console.log('ALL CLASSIC FIVE GODDESS FEVER, 10 SANCTUARY BACKGROUNDS & TEASING QUOTE TESTS PASSED!');

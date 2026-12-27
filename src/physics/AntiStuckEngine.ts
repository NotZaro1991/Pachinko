import type { SpatialHashGrid } from './SpatialHashGrid';
import type { PinDef, SteelBall, StuckRecoveryLog } from './types';

/**
 * Dedicated Anti-Stuck Engine:
 * - Motion Watchdog: monitors displacement & speed over time per ball
 * - Jam Detector: detects multi-ball bottlenecks using Spatial Hashing
 * - Collision Recovery & Position Correction: computes natural tangential/normal
 *   escape impulses away from local pins/clusters — NEVER teleports randomly.
 * - Recovery Manager: logs all interventions for Developer Diagnostics.
 */
export class AntiStuckEngine {
  private logs: StuckRecoveryLog[] = [];
  private nextLogId = 1;
  private totalRecoveries = 0;
  private currentJamCount = 0;
  private neighborBuf: SteelBall[] = [];
  private pinBuf: PinDef[] = [];

  public getLogs(): StuckRecoveryLog[] {
    return this.logs;
  }

  public getTotalRecoveries(): number {
    return this.totalRecoveries;
  }

  public getActiveJamCount(): number {
    return this.currentJamCount;
  }

  public reset(): void {
    this.logs = [];
    this.totalRecoveries = 0;
    this.currentJamCount = 0;
  }

  private recordRecovery(
    ball: SteelBall,
    cause: StuckRecoveryLog['cause'],
    action: string
  ): void {
    this.totalRecoveries += 1;
    ball.recoveryCount += 1;
    this.logs.unshift({
      id: this.nextLogId++,
      timestamp: Date.now(),
      ballId: ball.id,
      state: ball.state,
      cause,
      x: Math.round(ball.x),
      y: Math.round(ball.y),
      action,
    });
    if (this.logs.length > 60) {
      this.logs.length = 60;
    }
  }

  /**
   * Runs once per fixed physics tick (not every substep) for O(N) watchdog efficiency.
   */
  public evaluate(
    balls: SteelBall[],
    ballGrid: SpatialHashGrid<SteelBall>,
    pinGrid: SpatialHashGrid<PinDef>,
    dtSec: number
  ): void {
    let jamsThisFrame = 0;

    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      if (b.state === 'return_channel') continue;

      const speed = Math.hypot(b.vx, b.vy);
      const disp = Math.hypot(b.x - b.lastAnchorX, b.y - b.lastAnchorY);

      // Motion Watchdog: reset timer whenever ball makes genuine spatial progress
      if (disp > b.radius * 0.85 || speed > 42) {
        b.lowMotionSec = 0;
        b.lastAnchorX = b.x;
        b.lastAnchorY = b.y;
        continue;
      }

      b.lowMotionSec += dtSec;

      // 1. Entry Channel Stall Recovery (natural upward chute drive)
      if (b.state === 'entry_channel' && b.lowMotionSec > 0.45) {
        b.vy = Math.min(b.vy - 340, -480);
        b.vx += 18;
        b.lowMotionSec = 0;
        this.recordRecovery(
          b,
          'channel_stall',
          'Applied natural upward chute pressure to clear entry stall'
        );
        continue;
      }

      // 2. Collection Channel Slope Roll Recovery
      if (b.state === 'collection_channel' && b.lowMotionSec > 0.55) {
        const towardDrain = b.x < 260 ? 1 : -1;
        b.vx += towardDrain * 140;
        b.vy += 45;
        b.lowMotionSec = 0;
        this.recordRecovery(
          b,
          'channel_stall',
          'Applied sloped trough roll vibration toward return collector'
        );
        continue;
      }

      // 3. Playfield Jam Detector & Pin Balance Recovery
      if (b.state === 'playfield' && b.lowMotionSec > 0.65) {
        jamsThisFrame += 1;

        const nearbyBalls = ballGrid.queryInto(b.x, b.y, b.radius * 3.4, this.neighborBuf);
        const slowNeighbors = nearbyBalls.filter(
          (other) => other.id !== b.id && Math.hypot(other.vx, other.vy) < 48
        );

        // Multi-ball arch / pocket jam detected
        if (slowNeighbors.length >= 2) {
          // Compute centroid of jam cluster and apply gentle micro-vibration + radial escape
          let cx = b.x;
          let cy = b.y;
          for (let j = 0; j < slowNeighbors.length; j++) {
            cx += slowNeighbors[j].x;
            cy += slowNeighbors[j].y;
          }
          cx /= slowNeighbors.length + 1;
          cy /= slowNeighbors.length + 1;

          let nx = b.x - cx;
          let ny = b.y - cy;
          const len = Math.hypot(nx, ny) || 1;
          nx /= len;
          ny /= len;

          // Subtle physical cabinet shake impulse (breaks static friction arch naturally)
          b.vx += nx * 125 + (b.id % 2 === 0 ? 55 : -55);
          b.vy += ny * 70 - 85;
          b.lowMotionSec = 0;

          this.recordRecovery(
            b,
            'multi_ball_jam',
            `Cleared ${slowNeighbors.length + 1}-ball cluster with normal escape impulse`
          );
          continue;
        }

        // Single ball balanced atop a brass pin or flat corner
        const nearbyPins = pinGrid.queryInto(b.x, b.y, b.radius + 14, this.pinBuf);
        if (nearbyPins.length > 0) {
          // Find closest pin and roll naturally off its tangent
          let closest = nearbyPins[0];
          let bestDist = Math.hypot(b.x - closest.x, b.y - closest.y);
          for (let p = 1; p < nearbyPins.length; p++) {
            const d = Math.hypot(b.x - nearbyPins[p].x, b.y - nearbyPins[p].y);
            if (d < bestDist) {
              bestDist = d;
              closest = nearbyPins[p];
            }
          }
          const side = b.x >= closest.x ? 1 : -1;
          // Positional micro-separation + natural roll-off tangential velocity
          if (bestDist < b.radius + closest.radius + 0.5) {
            const push = b.radius + closest.radius + 0.8 - bestDist;
            const dx = (b.x - closest.x) / (bestDist || 1);
            const dy = (b.y - closest.y) / (bestDist || 1);
            b.x += dx * push;
            b.y += dy * push;
          }
          b.vx += side * 95;
          b.vy -= 45;
          b.lowMotionSec = 0;
          this.recordRecovery(
            b,
            'pin_balance',
            `Resolved static balance on pin ${closest.id} with tangential roll-off`
          );
        } else {
          // Wall ledge balance — nudge gently toward playfield interior
          const towardCenter = b.x < 260 ? 1 : -1;
          b.vx += towardCenter * 105;
          b.vy -= 55;
          b.lowMotionSec = 0;
          this.recordRecovery(
            b,
            'overlap_resolve',
            'Applied natural wall-normal micro-nudge to restore motion'
          );
        }
      }
    }

    this.currentJamCount = jamsThisFrame;
  }
}

export interface SpatialItem {
  id: number | string;
  x: number;
  y: number;
  radius: number;
}

/**
 * High-performance uniform Spatial Hash Grid (O(1) insert and local cell lookup)
 * Minimizes ball-to-ball and ball-to-pin narrowphase checks so 500+ steel balls
 * run smoothly at 60 FPS with minimal GC churn.
 */
export class SpatialHashGrid<T extends SpatialItem> {
  private readonly cellSize: number;
  private readonly invCellSize: number;
  private buckets: Map<number, T[]> = new Map();
  private pool: T[][] = [];

  constructor(cellSize = 28) {
    this.cellSize = cellSize;
    this.invCellSize = 1 / cellSize;
  }

  private hashCoords(cx: number, cy: number): number {
    // Packed integer key avoids string allocations per frame
    return ((cx + 512) << 12) | (cy + 512);
  }

  public clear(): void {
    for (const arr of this.buckets.values()) {
      arr.length = 0;
      this.pool.push(arr);
    }
    this.buckets.clear();
  }

  public insert(item: T): void {
    const minX = Math.floor((item.x - item.radius) * this.invCellSize);
    const maxX = Math.floor((item.x + item.radius) * this.invCellSize);
    const minY = Math.floor((item.y - item.radius) * this.invCellSize);
    const maxY = Math.floor((item.y + item.radius) * this.invCellSize);

    for (let cx = minX; cx <= maxX; cx++) {
      for (let cy = minY; cy <= maxY; cy++) {
        const key = this.hashCoords(cx, cy);
        let bucket = this.buckets.get(key);
        if (!bucket) {
          bucket = this.pool.pop() || [];
          this.buckets.set(key, bucket);
        }
        bucket.push(item);
      }
    }
  }

  public queryInto(x: number, y: number, radius: number, out: T[]): T[] {
    out.length = 0;
    const minX = Math.floor((x - radius) * this.invCellSize);
    const maxX = Math.floor((x + radius) * this.invCellSize);
    const minY = Math.floor((y - radius) * this.invCellSize);
    const maxY = Math.floor((y + radius) * this.invCellSize);

    for (let cx = minX; cx <= maxX; cx++) {
      for (let cy = minY; cy <= maxY; cy++) {
        const bucket = this.buckets.get(this.hashCoords(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const candidate = bucket[i];
          if (!out.includes(candidate)) {
            out.push(candidate);
          }
        }
      }
    }
    return out;
  }

  public getActiveCellCount(): number {
    return this.buckets.size;
  }

  public getCellSize(): number {
    return this.cellSize;
  }

  public getOccupiedCells(): Array<{ cx: number; cy: number; count: number }> {
    const cells: Array<{ cx: number; cy: number; count: number }> = [];
    for (const [key, bucket] of this.buckets.entries()) {
      const cx = (key >> 12) - 512;
      const cy = (key & 0xfff) - 512;
      cells.push({ cx, cy, count: bucket.length });
    }
    return cells;
  }
}

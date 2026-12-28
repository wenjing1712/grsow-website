import { describe, expect, it } from 'vitest';
import { createSimplex3D } from '~/lib/simplex-noise';

describe('createSimplex3D', () => {
  it('输出始终落在 [-1, 1] 内', () => {
    const noise = createSimplex3D(42);
    for (let i = 0; i < 20_000; i++) {
      const x = (i * 0.731) % 97;
      const y = (i * 1.913) % 89;
      const z = (i * 0.317) % 83;
      const n = noise(x, y, z);
      expect(Number.isFinite(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(-1);
      expect(n).toBeLessThanOrEqual(1);
    }
  });

  it('同一种子结果可复现，不同种子结果不同', () => {
    const a = createSimplex3D(7);
    const b = createSimplex3D(7);
    const c = createSimplex3D(8);
    const samples = Array.from({ length: 500 }, (_, i) => [i * 0.37, i * 0.11, 2.5] as const);
    for (const [x, y, z] of samples) {
      expect(a(x, y, z)).toBe(b(x, y, z));
    }
    const differs = samples.some(([x, y, z]) => a(x, y, z) !== c(x, y, z));
    expect(differs).toBe(true);
  });

  it('均值接近 0（没有系统性偏移），否则地形会整体浮起或下沉', () => {
    const noise = createSimplex3D(3);
    let sum = 0;
    const n = 30_000;
    for (let i = 0; i < n; i++) {
      sum += noise((i * 0.577) % 101, (i * 1.237) % 103, (i * 0.419) % 107);
    }
    expect(Math.abs(sum / n)).toBeLessThan(0.05);
  });

  it('输入相同时输出为 0 量级的连续值（不是 NaN / Infinity）', () => {
    const noise = createSimplex3D(1);
    expect(Number.isFinite(noise(0, 0, 0))).toBe(true);
    expect(Number.isFinite(noise(-3.5, 2.25, 100))).toBe(true);
  });
});

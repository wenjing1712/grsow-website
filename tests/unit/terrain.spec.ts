import { describe, expect, it } from 'vitest';
import {
  createGeometry,
  createTerrainNoise,
  easeTowards,
  fieldToScreen,
  groundYAt,
  halfWidthAt,
  pickGrid,
  projectPoint,
  rowFrameAt,
  sampleHeight,
  screenToField,
  vAt,
  wanderTarget,
  zAt,
  type PointerState,
} from '~/lib/terrain';

const NO_POINTER: PointerState = { u: 0, v: 0, strength: 0 };
const close = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

describe('createGeometry', () => {
  it('最近一行地面落在视口下方 1.3h，避免近端被截断出现硬边', () => {
    const g = createGeometry(1440, 900, false);
    expect(groundYAt(g, g.zNear)).toBeCloseTo(1.3 * 900, 6);
  });

  it('小屏（compact）地平线更低、纵深更短', () => {
    const desktop = createGeometry(1440, 900, false);
    const mobile = createGeometry(390, 844, true);
    expect(desktop.horizonY / desktop.height).toBeCloseTo(0.42, 5);
    expect(mobile.horizonY / mobile.height).toBeCloseTo(0.5, 5);
    expect(mobile.zFar).toBeLessThan(desktop.zFar);
  });
});

describe('zAt / vAt 互为逆函数', () => {
  it('任意 v 投影到深度再投回，得到同一个 v', () => {
    const g = createGeometry(1000, 800, false);
    for (let i = 0; i <= 20; i++) {
      const v = i / 20;
      expect(close(vAt(g, zAt(g, v)), v, 1e-9)).toBe(true);
    }
    expect(zAt(g, 0)).toBe(g.zNear);
    expect(zAt(g, 1)).toBeCloseTo(g.zFar, 9);
  });

  it('v 超出 [0, 1] 时被夹紧', () => {
    const g = createGeometry(1000, 800, false);
    expect(zAt(g, -1)).toBe(g.zNear);
    expect(zAt(g, 2)).toBeCloseTo(g.zFar, 9);
  });
});

describe('透视：近宽远窄、近低远高、近大远小', () => {
  it('半宽随深度递减', () => {
    const g = createGeometry(1200, 800, false);
    expect(halfWidthAt(g, 1)).toBeCloseTo(g.halfNear, 9);
    expect(halfWidthAt(g, 2)).toBeCloseTo(g.halfNear / 2, 9);
  });

  it('行框架的尺寸与雾化随 v 单调变化', () => {
    const g = createGeometry(1200, 800, false);
    const near = rowFrameAt(g, 0);
    const far = rowFrameAt(g, 1);
    expect(near.size).toBeGreaterThan(far.size);
    expect(near.fog).toBeGreaterThan(far.fog);
    expect(near.groundY).toBeGreaterThan(far.groundY);
    expect(near.amp).toBeGreaterThan(far.amp);
  });
});

describe('screenToField', () => {
  const g = createGeometry(1200, 800, false);

  it('地平线以上（含地平线）没有对应的场坐标', () => {
    expect(screenToField(g, 600, g.horizonY)).toBeNull();
    expect(screenToField(g, 600, 10)).toBeNull();
  });

  it('视口下方更近于最近一行时无解', () => {
    expect(screenToField(g, 600, 1.3 * 800 + 1)).toBeNull();
  });

  it('与 fieldToScreen 互逆', () => {
    for (const [u, v] of [
      [0, 0.3],
      [-0.5, 0.6],
      [0.8, 0.15],
    ]) {
      const p = fieldToScreen(g, u, v, 0);
      const back = screenToField(g, p.x, p.y);
      expect(back).not.toBeNull();
      expect(close(back!.u, u, 1e-9)).toBe(true);
      expect(close(back!.v, v, 1e-9)).toBe(true);
    }
  });
});

describe('projectPoint', () => {
  it('高度只向上位移，且写入调用方传入的对象（零分配）', () => {
    const g = createGeometry(1000, 800, false);
    const row = rowFrameAt(g, 0.5);
    const out = { x: 0, y: 0, size: 0 };
    // 先拷贝一份：out 会被第二次调用覆盖，正是“写入传入对象”的证明
    const ground = { ...projectPoint(g, row, 0.2, 0, out) };
    const raised = projectPoint(g, row, 0.2, 1, out);
    expect(raised).toBe(out);
    expect(raised.x).toBe(ground.x);
    expect(raised.y).toBeLessThan(ground.y);
    expect(close(ground.y - raised.y, row.amp, 1e-9)).toBe(true);
  });
});

describe('sampleHeight', () => {
  const noise = createTerrainNoise(7);

  it('没有指针时高度始终在 [0, 1]，glow 为 0', () => {
    for (let i = 0; i < 2000; i++) {
      const u = (i % 50) / 25 - 1;
      const v = (i % 40) / 39;
      const { h, glow } = sampleHeight(noise, u, v, i * 0.01, NO_POINTER);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThanOrEqual(1);
      expect(glow).toBe(0);
    }
  });

  it('指针处出现凸起与辉光，远处几乎不受影响', () => {
    const pointer: PointerState = { u: 0.3, v: 0.5, strength: 1 };
    const base = sampleHeight(noise, 0.3, 0.5, 1, NO_POINTER);
    const lifted = sampleHeight(noise, 0.3, 0.5, 1, pointer);
    expect(lifted.h).toBeGreaterThan(base.h);
    expect(lifted.glow).toBeCloseTo(1, 9);

    const away = sampleHeight(noise, -0.9, 0.95, 1, pointer);
    expect(away.glow).toBeLessThan(0.01);
  });

  it('强度为 0 的指针等价于没有指针', () => {
    const a = sampleHeight(noise, 0.1, 0.2, 3, NO_POINTER);
    const b = sampleHeight(noise, 0.1, 0.2, 3, { u: 0.1, v: 0.2, strength: 0 });
    expect(b).toEqual(a);
  });

  it('同一时刻同一位置结果确定（可复现）', () => {
    const p: PointerState = { u: 0, v: 0.3, strength: 0.5 };
    expect(sampleHeight(noise, 0.4, 0.7, 12.5, p)).toEqual(sampleHeight(noise, 0.4, 0.7, 12.5, p));
  });
});

describe('wanderTarget / easeTowards', () => {
  it('游走轨迹始终在场坐标范围内', () => {
    for (let t = 0; t < 200; t += 0.37) {
      const { u, v } = wanderTarget(t);
      expect(Math.abs(u)).toBeLessThanOrEqual(0.35 + 1e-9);
      expect(v).toBeGreaterThanOrEqual(0.28 - 1e-9);
      expect(v).toBeLessThanOrEqual(0.72 + 1e-9);
    }
  });

  it('指数平滑逐步逼近目标，dt 越大越快', () => {
    let x = 0;
    for (let i = 0; i < 120; i++) x = easeTowards(x, 1, 1 / 60, 5);
    expect(x).toBeGreaterThan(0.99);
    expect(easeTowards(0, 1, 0.1, 5)).toBeGreaterThan(easeTowards(0, 1, 0.01, 5));
    // dt 为 0 时不动
    expect(easeTowards(0.3, 1, 0, 5)).toBe(0.3);
  });
});

describe('pickGrid', () => {
  it('小屏点数显著少于桌面', () => {
    const compact = pickGrid(true);
    const full = pickGrid(false);
    expect(compact.cols * compact.rows).toBeLessThan(full.cols * full.rows * 0.5);
  });
});

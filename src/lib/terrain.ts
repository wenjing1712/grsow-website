/**
 * 「数据土壤」地形场的几何与采样，全部是纯函数：不碰 DOM，便于单测。
 *
 * 坐标约定：
 * - (u, v) 是“场坐标”：u ∈ [-1, 1] 横向，v ∈ [0, 1] 纵向（0 近、1 远）。
 * - 场坐标按透视投到屏幕：近宽远窄、近低远高，形成向“地平线”收拢的扇形。
 * - 高度 h ∈ [0, 1] 由二维噪声（随时间缓慢演化）加指针凸起得到，决定点的上移量与亮度。
 */
import { createSimplex3D } from '~/lib/simplex-noise';

export interface TerrainGeometry {
  /** 画布尺寸（CSS px） */
  width: number;
  height: number;
  zNear: number;
  zFar: number;
  /** 地平线的 y 坐标：远处地面的渐近线 */
  horizonY: number;
  /** camF = (1.3·height − horizonY)·zNear，使最近一行地面落在视口下方 1.3h 处，避免出现“近端被截断”的边 */
  camF: number;
  /** 最近一行的半宽（px） */
  halfNear: number;
  /** 最近一行的高度位移幅度（px） */
  ampPx: number;
}

export interface FieldPoint {
  u: number;
  v: number;
}

export interface Sample {
  h: number;
  /** 指针附近的“辉光”强度 0..1 */
  glow: number;
}

export interface GridSize {
  cols: number;
  rows: number;
}

export function createGeometry(width: number, height: number, compact: boolean): TerrainGeometry {
  const zNear = 1;
  const zFar = compact ? 9 : 12;
  const horizonY = height * (compact ? 0.5 : 0.42);
  return {
    width,
    height,
    zNear,
    zFar,
    horizonY,
    camF: (1.3 * height - horizonY) * zNear,
    halfNear: width * (compact ? 1.1 : 0.9),
    ampPx: height * (compact ? 0.26 : 0.22),
  };
}

/** 点数按设备分级：小屏少画点，保帧率。 */
export function pickGrid(compact: boolean): GridSize {
  return compact ? { cols: 56, rows: 44 } : { cols: 96, rows: 64 };
}

/** v → 深度 z：等比数列，让各行在屏幕上近似等距。 */
export function zAt(g: TerrainGeometry, v: number): number {
  return g.zNear * (g.zFar / g.zNear) ** clamp01(v);
}

/** 深度 z → v（zAt 的逆函数） */
export function vAt(g: TerrainGeometry, z: number): number {
  return Math.log(z / g.zNear) / Math.log(g.zFar / g.zNear);
}

export function halfWidthAt(g: TerrainGeometry, z: number): number {
  return (g.halfNear * g.zNear) / z;
}

/** 地面（h = 0）在深度 z 处的屏幕 y */
export function groundYAt(g: TerrainGeometry, z: number): number {
  return g.horizonY + g.camF / z;
}

/** 某一行（同一深度）上与 u 无关的量：渲染时每行算一次，行内每个点复用。 */
export interface RowFrame {
  /** 该行半宽（px） */
  half: number;
  /** 该行地面（h = 0）的屏幕 y */
  groundY: number;
  /** 该行的高度位移幅度（px） */
  amp: number;
  /** 该行的点边长（px），近大远小 */
  size: number;
  /** 纵深雾化系数 0..1，远处更暗 */
  fog: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
  size: number;
}

export function rowFrameAt(g: TerrainGeometry, v: number): RowFrame {
  const z = zAt(g, v);
  const scale = g.zNear / z;
  return {
    half: halfWidthAt(g, z),
    groundY: groundYAt(g, z),
    amp: g.ampPx * scale ** 0.9,
    size: Math.min(3, Math.max(0.75, 3 * scale ** 0.75)),
    // 远处压暗成“雾”：既做纵深，也避免地平线附近过亮抢标题
    fog: 1 - 0.7 * v * v,
  };
}

/** 把一个场坐标点投到屏幕。写入调用方提供的 out，渲染循环里不产生任何分配。 */
export function projectPoint(g: TerrainGeometry, row: RowFrame, u: number, h: number, out: ScreenPoint): ScreenPoint {
  out.x = g.width / 2 + u * row.half;
  out.y = row.groundY - h * row.amp;
  out.size = row.size;
  return out;
}

/** 场坐标 → 屏幕（便捷形式，测试与调试用）。 */
export function fieldToScreen(g: TerrainGeometry, u: number, v: number, h: number): ScreenPoint {
  return projectPoint(g, rowFrameAt(g, v), u, h, { x: 0, y: 0, size: 0 });
}

/** 屏幕坐标 → 场坐标；落在地平线以上（py ≤ horizonY）时无解，返回 null。 */
export function screenToField(g: TerrainGeometry, px: number, py: number): FieldPoint | null {
  if (py <= g.horizonY) return null;
  const z = g.camF / (py - g.horizonY);
  if (z < g.zNear || z > g.zFar) return null;
  return {
    u: (px - g.width / 2) / halfWidthAt(g, z),
    v: vAt(g, z),
  };
}

export interface PointerState {
  u: number;
  v: number;
  /** 0 = 无指针影响，1 = 完全影响 */
  strength: number;
}

/** 两个倍频的噪声叠加后做 smoothstep 提对比，让“山脊”读得出来而不是一团雾。 */
export function sampleHeight(
  noise: (x: number, y: number, z: number) => number,
  u: number,
  v: number,
  t: number,
  pointer: PointerState,
): Sample {
  const n =
    0.62 * noise(u * 1.3 + 11.7, v * 2.2 + 3.1, t) + 0.38 * noise(u * 3.0 + 5.9, v * 5.4 + 9.2, t * 1.5);
  let h = clamp01(0.5 + 0.5 * n);
  h = h * h * (3 - 2 * h);

  // 指针凸起：σ 在 u/v 方向不同，是因为屏幕上纵向被透视压缩得更厉害
  const du = (u - pointer.u) / 0.3;
  const dv = (v - pointer.v) / 0.17;
  const d2 = du * du + dv * dv;
  const bump = pointer.strength * Math.exp(-d2 / 2);
  const glow = pointer.strength * Math.exp(-d2 / 4.5);

  return { h: clamp01(h + bump * 0.55), glow };
}

/** 指针长时间不动时，凸起中心沿一条缓慢的利萨茹轨迹游走，让画面在没有交互时也“活着”。 */
export function wanderTarget(t: number): FieldPoint {
  return { u: 0.35 * Math.sin(0.31 * t), v: 0.5 + 0.22 * Math.sin(0.19 * t + 1.3) };
}

/** 指针影响的缓动过渡：离开 / 进入时用指数平滑，避免突变。 */
export function easeTowards(current: number, target: number, dt: number, rate: number): number {
  return current + (target - current) * (1 - Math.exp(-dt * rate));
}

export function createTerrainNoise(seed = 7): (x: number, y: number, z: number) => number {
  return createSimplex3D(seed);
}

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

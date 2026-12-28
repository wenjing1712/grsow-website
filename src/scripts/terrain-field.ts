/**
 * 「数据土壤」画布渲染器：把 terrain.ts 的纯函数接到 <canvas> 上。
 *
 * 性能与降级：
 * - 按亮度分桶批量绘制，整帧只切换十几次 fillStyle；
 * - 画布离开视口 / 标签页隐藏时暂停 rAF；
 * - prefers-reduced-motion 时只画一帧静态图，不启动动画；
 * - 无 Canvas / 无 JS 时画布为空，首屏靠排版与渐变仍然成立。
 */
import {
  createGeometry,
  createTerrainNoise,
  easeTowards,
  projectPoint,
  pickGrid,
  rowFrameAt,
  sampleHeight,
  screenToField,
  wanderTarget,
  clamp01,
  type FieldPoint,
  type PointerState,
  type ScreenPoint,
  type TerrainGeometry,
} from '~/lib/terrain';

const ALPHA_STEPS = 10;
/** 指针静止超过这个时长后，凸起中心改为自主游走 */
const IDLE_MS = 3500;
const INTRO_MS = 1800;

/** 两种点色：低处用品牌靛蓝，高处（山脊）与指针附近提亮到浅靛 */
const LOW_RGB = '61, 90, 241';
const HIGH_RGB = '157, 174, 255';

function easeOutExpo(x: number): number {
  return x >= 1 ? 1 : 1 - 2 ** (-10 * x);
}

export class TerrainField {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly section: HTMLElement;
  private readonly noise = createTerrainNoise();
  private readonly reduced: boolean;
  private ro: ResizeObserver | null = null;
  private io: IntersectionObserver | null = null;

  private geom!: TerrainGeometry;
  private cols = 0;
  private rows = 0;
  /** 每个桶预分配 (cols·rows) 个点的空间，避免逐帧分配 */
  private bucketData: Float32Array[] = [];
  private bucketCount: Uint32Array = new Uint32Array(0);
  /** 渲染循环里复用的投影输出对象 */
  private readonly scratch: ScreenPoint = { x: 0, y: 0, size: 0 };

  private pointer: PointerState = { u: 0, v: 0.6, strength: 0 };
  private target: FieldPoint = { u: 0, v: 0.6 };
  private targetStrength = 0;
  private lastPointerAt = Number.NEGATIVE_INFINITY;

  private running = false;
  private inViewport = true;
  private rafId = 0;
  private lastTs = 0;
  private startedAt = 0;
  private elapsed = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) throw new Error('当前环境不支持 Canvas 2D');
    this.ctx = ctx;
    // 画布本身 pointer-events:none（不能挡住按钮），所以指针事件挂在整个首屏区块上
    const section = canvas.closest<HTMLElement>('[data-hero]');
    if (!section) throw new Error('地形画布必须放在 [data-hero] 区块内');
    this.section = section;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerLeave = this.onPointerLeave.bind(this);
    this.tick = this.tick.bind(this);
    this.updateLoop = this.updateLoop.bind(this);
  }

  start(): void {
    this.section.addEventListener('pointermove', this.onPointerMove, { passive: true });
    this.section.addEventListener('pointerleave', this.onPointerLeave, { passive: true });
    this.section.addEventListener('pointercancel', this.onPointerLeave, { passive: true });

    // 用 typeof 而不是 'X' in window 判断：后者会把 else 分支里的 window 收窄成 never
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => this.resize());
      ro.observe(this.canvas);
      this.ro = ro;
    } else {
      window.addEventListener('resize', () => this.resize());
    }
    this.resize();

    if (this.reduced) {
      this.render(0, 1);
      return;
    }

    if (typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver((entries) => {
        this.inViewport = entries.some((e) => e.isIntersecting);
        this.updateLoop();
      });
      io.observe(this.canvas);
      this.io = io;
    }
    document.addEventListener('visibilitychange', this.updateLoop);
    this.updateLoop();
  }

  destroy(): void {
    this.stop();
    this.ro?.disconnect();
    this.io?.disconnect();
    document.removeEventListener('visibilitychange', this.updateLoop);
    this.section.removeEventListener('pointermove', this.onPointerMove);
    this.section.removeEventListener('pointerleave', this.onPointerLeave);
    this.section.removeEventListener('pointercancel', this.onPointerLeave);
  }

  private onPointerMove(event: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    const field = screenToField(this.geom, event.clientX - rect.left, event.clientY - rect.top);
    // 指针在地平线以上时没有对应的场坐标：保留上一个中心，只让影响淡出
    if (field) {
      this.target = field;
      this.targetStrength = 1;
    } else {
      this.targetStrength = 0;
    }
    this.lastPointerAt = performance.now();
  }

  private onPointerLeave() {
    this.targetStrength = 0;
    this.lastPointerAt = performance.now();
  }

  private resize(): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (width === 0 || height === 0) return;

    const compact = width < 760;
    const dpr = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2);
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.geom = createGeometry(width, height, compact);
    const { cols, rows } = pickGrid(compact);
    this.cols = cols;
    this.rows = rows;

    const bucketCount = ALPHA_STEPS * 2;
    this.bucketData = Array.from({ length: bucketCount }, () => new Float32Array(cols * rows * 3));
    this.bucketCount = new Uint32Array(bucketCount);

    if (this.reduced) this.render(0, 1);
  }

  private updateLoop(): void {
    const shouldRun = this.inViewport && !document.hidden && !this.reduced;
    if (shouldRun && !this.running) {
      this.running = true;
      this.lastTs = performance.now();
      // 入场动画从画布第一次可见时开始计时，而不是页面加载时
      if (this.startedAt === 0) this.startedAt = this.lastTs;
      this.rafId = requestAnimationFrame(this.tick);
    } else if (!shouldRun && this.running) {
      this.stop();
    }
  }

  private stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private tick(now: number): void {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.lastTs) / 1000);
    this.lastTs = now;
    this.elapsed += dt;

    if (now - this.lastPointerAt > IDLE_MS) {
      this.target = wanderTarget(this.elapsed);
      this.targetStrength = 0.55;
    }
    this.pointer.u = easeTowards(this.pointer.u, this.target.u, dt, 5);
    this.pointer.v = easeTowards(this.pointer.v, this.target.v, dt, 5);
    this.pointer.strength = easeTowards(this.pointer.strength, this.targetStrength, dt, 4);

    const intro = easeOutExpo(clamp01((now - this.startedAt) / INTRO_MS));
    this.render(this.elapsed * 0.08, intro);
    this.rafId = requestAnimationFrame(this.tick);
  }

  private render(t: number, intro: number): void {
    const { ctx, geom, cols, rows, pointer } = this;
    if (!geom) return;
    ctx.clearRect(0, 0, geom.width, geom.height);
    this.bucketCount.fill(0);

    for (let i = 0; i < rows; i++) {
      const v = i / (rows - 1);
      const row = rowFrameAt(geom, v);

      for (let j = 0; j < cols; j++) {
        const u = -1 + (2 * j) / (cols - 1);
        const { h, glow } = sampleHeight(this.noise, u, v, t, pointer);
        const alpha = Math.min(0.95, (0.1 + 0.72 * h) * row.fog * intro + glow * 0.5 * intro);
        if (alpha <= 0.005) continue;

        const step = Math.min(ALPHA_STEPS - 1, (alpha * ALPHA_STEPS) | 0);
        const bucket = (h + glow * 0.5 > 0.58 ? ALPHA_STEPS : 0) + step;
        const point = projectPoint(geom, row, u, h, this.scratch);
        const data = this.bucketData[bucket];
        const k = this.bucketCount[bucket] * 3;
        data[k] = point.x;
        data[k + 1] = point.y;
        data[k + 2] = point.size;
        this.bucketCount[bucket]++;
      }
    }

    for (let b = 0; b < this.bucketCount.length; b++) {
      const count = this.bucketCount[b];
      if (count === 0) continue;
      const rgb = b >= ALPHA_STEPS ? HIGH_RGB : LOW_RGB;
      const alpha = ((b % ALPHA_STEPS) + 0.5) / ALPHA_STEPS;
      ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      const data = this.bucketData[b];
      for (let k = 0; k < count * 3; k += 3) {
        ctx.fillRect(data[k], data[k + 1], data[k + 2], data[k + 2]);
      }
    }
  }
}

export function initTerrainFields(): void {
  document.querySelectorAll<HTMLCanvasElement>('[data-terrain-field]').forEach((canvas) => {
    try {
      new TerrainField(canvas).start();
    } catch (err) {
      // 画布失败不应拖垮首屏：文字与按钮仍可用
      console.warn('[terrain-field]', err instanceof Error ? err.message : err);
    }
  });
}

initTerrainFields();

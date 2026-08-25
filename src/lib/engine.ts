import type { BrushSpec, DocMeta, Layer, ShapeCfg, ShapeId, StrokeOverlay } from './types';
import { hexToRgb } from './color';

export interface StrokePoint {
  x: number;
  y: number;
  w: number; // multiplicador de largura (pressão/velocidade)
}

/** Textura aplicada ao traço: o alfa do tile remove tinta (destination-out). */
export interface StrokeTexture {
  tile: HTMLCanvasElement;
  intensity: number; // 0..1
  scale: number;     // 0.5..2.5
}

let seq = 0;
export const uid = (): string => `${Date.now().toString(36)}${(seq++).toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.4, r), 0, Math.PI * 2);
  ctx.fill();
}

/** Desenha um traço completo a partir de pontos suavizados. */
export function buildStroke(
  ctx: CanvasRenderingContext2D,
  pts: StrokePoint[],
  brush: BrushSpec,
  color: string,
  size: number,
  seed = 7,
  shape?: ShapeCfg,
  texture?: StrokeTexture,
) {
  if (!pts.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // ---------- pincéis de "dabs" radiais (aquarela / aerógrafo) ----------
  if (brush.dab) {
    const [cr, cg, cb] = hexToRgb(color);
    const a = brush.dabAlpha ?? 0.1;
    for (const p of pts) {
      const pr = Math.max(0.7, size * p.w) / 2;
      const g = ctx.createRadialGradient(p.x, p.y, pr * 0.08, p.x, p.y, pr);
      g.addColorStop(0, `rgba(${cr},${cg},${cb},${a})`);
      g.addColorStop(0.72, `rgba(${cr},${cg},${cb},${a * 0.45})`);
      g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    // borda mais pigmentada da aquarela
    if (brush.rim && pts.length > 1) {
      ctx.globalAlpha = 0.07;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(0.6, size * 0.86);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const xc = (pts[i].x + pts[i + 1].x) / 2;
        const yc = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // ---------- lápis: duas passadas granuladas ----------
  if (brush.id === 'pencil') {
    const rng = mulberry32(seed);
    const offs = pts.map(() => ({ x: rng() - 0.5, y: rng() - 0.5 }));
    const passes = [
      { m: 1, a: 0.92, w: 0.74 },
      { m: -1, a: 0.5, w: 0.5 },
    ];
    for (const pass of passes) {
      ctx.globalAlpha = pass.a;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(0.5, size * pass.w);
      const jx = (i: number) => pts[i].x + offs[i].x * size * 0.18 * pass.m;
      const jy = (i: number) => pts[i].y + offs[i].y * size * 0.18 * pass.m;
      if (pts.length === 1) {
        dot(ctx, jx(0), jy(0), ctx.lineWidth / 2, color);
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(jx(0), jy(0));
      for (let i = 1; i < pts.length - 1; i++) {
        const xc = (jx(i) + jx(i + 1)) / 2;
        const yc = (jy(i) + jy(i + 1)) / 2;
        ctx.quadraticCurveTo(jx(i), jy(i), xc, yc);
      }
      ctx.lineTo(jx(pts.length - 1), jy(pts.length - 1));
      ctx.stroke();
    }
  }
  // ---------- formatos de bico: carimbos ao longo do caminho ----------
  else if (shape && shape.shape !== 'round' && brush.id !== 'line') {
    stampDabs(ctx, pts, size, color, shape.shape, shape.angle, shape.aspect, seed);
  }
  // ---------- traço suave com largura variável (caneta / marcador / reta) ----------
  else {
    ctx.strokeStyle = color;
    if (pts.length === 1) {
      dot(ctx, pts[0].x, pts[0].y, Math.max(0.5, size * pts[0].w) / 2, color);
    } else if (pts.length === 2) {
      ctx.lineWidth = Math.max(0.5, (size * (pts[0].w + pts[1].w)) / 2);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.stroke();
    } else {
      let pm = { x: pts[0].x, y: pts[0].y };
      for (let i = 1; i < pts.length - 1; i++) {
        const m = { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 };
        ctx.lineWidth = Math.max(0.5, size * pts[i].w);
        ctx.beginPath();
        ctx.moveTo(pm.x, pm.y);
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, m.x, m.y);
        ctx.stroke();
        pm = m;
      }
      const last = pts[pts.length - 1];
      ctx.lineWidth = Math.max(0.5, size * last.w);
      ctx.beginPath();
      ctx.moveTo(pm.x, pm.y);
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  }

  // ---------- passe de textura: o grão "come" parte da tinta ----------
  if (texture && texture.intensity > 0) {
    const pat = ctx.createPattern(texture.tile, 'repeat');
    if (pat) {
      if (texture.scale !== 1) pat.setTransform(new DOMMatrix().scale(texture.scale));
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = texture.intensity;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  ctx.restore();
}

/** Preenchimento por inundação (balde de tinta). */
export function floodFill(
  canvas: HTMLCanvasElement,
  sx: number,
  sy: number,
  hex: string,
  tolerance: number,
): boolean {
  const w = canvas.width;
  const h = canvas.height;
  const x = Math.floor(sx);
  const y = Math.floor(sy);
  if (x < 0 || y < 0 || x >= w || y >= h) return false;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const ti = (y * w + x) * 4;
  const tr = d[ti], tg = d[ti + 1], tb = d[ti + 2], ta = d[ti + 3];
  const [fr, fg, fb] = hexToRgb(hex);
  if (tr === fr && tg === fg && tb === fb && ta === 255) return false;

  const tol2 = tolerance * tolerance * 4;
  const match = (i: number) => {
    const dr = d[i] - tr;
    const dg = d[i + 1] - tg;
    const db = d[i + 2] - tb;
    const da = d[i + 3] - ta;
    return dr * dr + dg * dg + db * db + da * da <= tol2;
  };
  const visited = new Uint8Array(w * h);
  const stack: number[] = [x, y];
  while (stack.length) {
    const cy = stack.pop()!;
    const cx = stack.pop()!;
    let py = cy;
    while (py >= 0 && !visited[py * w + cx] && match((py * w + cx) * 4)) py--;
    py++;
    let spanUp = false;
    let spanDown = false;
    while (py < h && !visited[py * w + cx] && match((py * w + cx) * 4)) {
      const i = (py * w + cx) * 4;
      d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255;
      visited[py * w + cx] = 1;
      if (cx > 0) {
        const left = py * w + cx - 1;
        if (!visited[left] && match(left * 4)) {
          if (!spanUp) { stack.push(cx - 1, py); spanUp = true; }
        } else spanUp = false;
      }
      if (cx < w - 1) {
        const right = py * w + cx + 1;
        if (!visited[right] && match(right * 4)) {
          if (!spanDown) { stack.push(cx + 1, py); spanDown = true; }
        } else spanDown = false;
      }
      py++;
    }
  }
  ctx.putImageData(img, 0, 0);
  return true;
}

/** Compõe o documento (fundo + camadas + traço ativo) num canvas do tamanho do doc. */
export function compositeDoc(
  flat: HTMLCanvasElement,
  doc: DocMeta,
  layers: Layer[],
  stroke: StrokeOverlay | null,
) {
  const ctx = flat.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, flat.width, flat.height);
  if (doc.bg !== 'transparent') {
    ctx.fillStyle = doc.bg;
    ctx.fillRect(0, 0, flat.width, flat.height);
  }
  for (const l of layers) {
    if (!l.visible) continue;
    ctx.globalAlpha = l.opacity;
    ctx.globalCompositeOperation = (l.blend as GlobalCompositeOperation) || 'source-over';
    ctx.drawImage(l.canvas, 0, 0);
  }
  ctx.globalCompositeOperation = 'source-over';
  if (stroke) {
    if (stroke.erase) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = stroke.opacity;
      ctx.drawImage(stroke.canvas, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
    } else {
      ctx.globalAlpha = stroke.opacity;
      ctx.drawImage(stroke.canvas, 0, 0);
    }
  }
  ctx.globalAlpha = 1;
}

export function makeCheckerPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const cell = 12;
  const c = document.createElement('canvas');
  c.width = cell * 2;
  c.height = cell * 2;
  const p = c.getContext('2d')!;
  p.fillStyle = '#e9e9e6';
  p.fillRect(0, 0, cell * 2, cell * 2);
  p.fillStyle = '#c9c9c5';
  p.fillRect(0, 0, cell, cell);
  p.fillRect(cell, cell, cell, cell);
  return ctx.createPattern(c, 'repeat');
}

export function layerThumb(canvas: HTMLCanvasElement, max = 112): string {
  const out = document.createElement('canvas');
  out.width = max;
  out.height = max;
  const ctx = out.getContext('2d')!;
  const s = Math.min(max / canvas.width, max / canvas.height);
  const dw = canvas.width * s;
  const dh = canvas.height * s;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, (max - dw) / 2, (max - dh) / 2, dw, dh);
  return out.toDataURL('image/png');
}

export function downloadDataUrl(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* ------------------------------------------------------------------ */
/*  Formatos de bico: carimbos (dabs) distribuídos ao longo do traço   */
/* ------------------------------------------------------------------ */

/** Redensifica a polilinha em passos uniformes, interpolando a largura. */
function resamplePath(pts: StrokePoint[], spacing: number): StrokePoint[] {
  if (pts.length < 2) return pts.map((p) => ({ ...p }));
  const out: StrokePoint[] = [{ ...pts[0] }];
  let carry = 0; // distância do último ponto emitido até o início do segmento
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len <= 0) continue;
    let dist = spacing - carry;
    while (dist <= len + 1e-6) {
      const t = Math.min(1, dist / len);
      out.push({ x: a.x + dx * t, y: a.y + dy * t, w: a.w + (b.w - a.w) * t });
      dist += spacing;
    }
    carry = len - (dist - spacing);
  }
  const lastPt = pts[pts.length - 1];
  const lastOut = out[out.length - 1];
  if (Math.hypot(lastPt.x - lastOut.x, lastPt.y - lastOut.y) > spacing * 0.25) {
    out.push({ ...lastPt });
  }
  return out;
}

/** Um carimbo do bico escolhido na posição/rotação dadas. */
function drawDab(
  ctx: CanvasRenderingContext2D,
  shape: ShapeId,
  x: number,
  y: number,
  r: number,
  dir: number,
  fixedAngle: number,
  aspect: number,
  rng: () => number,
) {
  if (shape === 'flat' || shape === 'square') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(dir + fixedAngle);
    if (shape === 'flat') {
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(0.5, r), Math.max(0.4, r * aspect), 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const s = Math.max(0.5, r * 0.92);
      ctx.fillRect(-s, -s, s * 2, s * 2);
    }
    ctx.restore();
    return;
  }
  if (shape === 'calligraphy') {
    // pena com ângulo fixo: a variação de espessura nasce da direção do gesto
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(fixedAngle);
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(0.5, r), Math.max(0.35, r * aspect), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (shape === 'textured') {
    // grão: vários micro-pontos translúcidos dentro do raio
    const n = 7;
    for (let k = 0; k < n; k++) {
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * r;
      const sr = Math.max(0.35, r * (0.16 + rng() * 0.26));
      ctx.globalAlpha = 0.22 + rng() * 0.34;
      ctx.beginPath();
      ctx.arc(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.1;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** Distribui carimbos do bico ao longo dos pontos do traço. */
export function stampDabs(
  ctx: CanvasRenderingContext2D,
  pts: StrokePoint[],
  size: number,
  color: string,
  shape: ShapeId,
  angle: number,
  aspect: number,
  seed: number,
) {
  if (!pts.length) return;
  const spacing = Math.max(0.8, size * 0.085);
  const dense = resamplePath(pts, spacing);
  const rng = mulberry32(seed);
  ctx.save();
  ctx.fillStyle = color;
  let lx = NaN;
  let ly = NaN;
  for (let i = 0; i < dense.length; i++) {
    const p = dense[i];
    const r = Math.max(0.55, (size * p.w) / 2);
    const minD = shape === 'textured' ? Math.max(1.1, r * 0.5) : Math.max(0.7, r * 0.22);
    if (!Number.isNaN(lx) && Math.hypot(p.x - lx, p.y - ly) < minD) continue;
    lx = p.x;
    ly = p.y;
    const a = dense[Math.max(0, i - 1)];
    const b = dense[Math.min(dense.length - 1, i + 1)];
    const span = Math.hypot(b.x - a.x, b.y - a.y);
    const dir = span < 0.001 ? 0 : Math.atan2(b.y - a.y, b.x - a.x);
    drawDab(ctx, shape, p.x, p.y, r, dir, angle, aspect, rng);
  }
  ctx.restore();
}

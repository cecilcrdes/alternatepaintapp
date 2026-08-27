import { mulberry32 } from './engine';

export interface TextureDef {
  id: string;
  label: string;
  hint: string;
  make(): HTMLCanvasElement;
}

const SIZE = 128;

function tile(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  return [c, c.getContext('2d')!];
}

const ink = (a: number) => `rgba(26,24,22,${a.toFixed(3)})`;

/**
 * Todos os tiles são desenhados em tons escuros com alfa variável:
 * o canal alfa representa o quanto da tinta é removida (destination-out),
 * então a mesma imagem serve de miniatura e de carimbo.
 */
export const TEXTURES: TextureDef[] = [
  {
    id: 'grao',
    label: 'Grão de papel',
    hint: 'Granulado fino e irregular, como papel de grão médio.',
    make() {
      const [c, ctx] = tile();
      const rng = mulberry32(11);
      for (let i = 0; i < 3400; i++) {
        const x = rng() * SIZE;
        const y = rng() * SIZE;
        const a = 0.06 + rng() * 0.42;
        const s = rng() < 0.86 ? 1 : 2;
        ctx.fillStyle = ink(a);
        ctx.fillRect(x, y, s, s);
        // cópias de dobra para emendar as bordas do padrão
        if (x < 2) ctx.fillRect(x + SIZE, y, s, s);
        if (y < 2) ctx.fillRect(x, y + SIZE, s, s);
      }
      return c;
    },
  },
  {
    id: 'halftone',
    label: 'Retícula',
    hint: 'Pontos regulares de imprensa, estilo quadrinho antigo.',
    make() {
      const [c, ctx] = tile();
      const rng = mulberry32(23);
      for (let gx = 0; gx < 16; gx++) {
        for (let gy = 0; gy < 16; gy++) {
          const cx = gx * 8 + 4 + (rng() - 0.5) * 1.1;
          const cy = gy * 8 + 4 + (rng() - 0.5) * 1.1;
          ctx.fillStyle = ink(0.78);
          ctx.beginPath();
          ctx.arc(cx, cy, 2 + rng() * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return c;
    },
  },
  {
    id: 'trama',
    label: 'Trama de tecido',
    hint: 'Fios cruzados na horizontal e vertical, como linho.',
    make() {
      const [c, ctx] = tile();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = ink(0.4);
      for (let x = 4; x < SIZE; x += 8) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, SIZE);
        ctx.stroke();
      }
      ctx.strokeStyle = ink(0.5);
      for (let y = 4; y < SIZE; y += 8) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(SIZE, y);
        ctx.stroke();
      }
      return c;
    },
  },
  {
    id: 'hachura',
    label: 'Hachura',
    hint: 'Linhas diagonais paralelas, como sombreamento de nanquim.',
    make() {
      const [c, ctx] = tile();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = ink(0.55);
      for (let d = -SIZE; d <= SIZE * 2; d += 8) {
        ctx.beginPath();
        ctx.moveTo(d - 4, -4);
        ctx.lineTo(d + SIZE + 4, SIZE + 4);
        ctx.stroke();
      }
      return c;
    },
  },
  {
    id: 'salpicado',
    label: 'Salpicado',
    hint: 'Chuvisco de gotas agrupadas, como aerógrafo grosseiro.',
    make() {
      const [c, ctx] = tile();
      const rng = mulberry32(47);
      for (let i = 0; i < 230; i++) {
        const cx = rng() * SIZE;
        const cy = rng() * SIZE;
        const n = 2 + Math.floor(rng() * 5);
        const a = 0.3 + rng() * 0.5;
        ctx.fillStyle = ink(a);
        for (let j = 0; j < n; j++) {
          const dx = (rng() - 0.5) * 12;
          const dy = (rng() - 0.5) * 12;
          const r = 0.6 + rng() * 1.9;
          for (const ox of [0, -SIZE, SIZE]) {
            for (const oy of [0, -SIZE, SIZE]) {
              ctx.beginPath();
              ctx.arc(cx + dx + ox, cy + dy + oy, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
      return c;
    },
  },
  {
    id: 'blocos',
    label: 'Ruído em blocos',
    hint: 'Mosaico de células claras e escuras, vibe pixel art.',
    make() {
      const [c, ctx] = tile();
      const rng = mulberry32(71);
      for (let gx = 0; gx < 16; gx++) {
        for (let gy = 0; gy < 16; gy++) {
          const a = rng() < 0.48 ? 0 : rng() * 0.55;
          if (!a) continue;
          ctx.fillStyle = ink(a);
          ctx.fillRect(gx * 8, gy * 8, 8, 8);
        }
      }
      return c;
    },
  },
  {
    id: 'papel',
    label: 'Papel áspero',
    hint: 'Fibras horizontais suaves, como papel prensado a frio.',
    make() {
      const [c, ctx] = tile();
      const rng = mulberry32(95);
      for (let i = 0; i < 1200; i++) {
        ctx.fillStyle = ink(0.05 + rng() * 0.16);
        ctx.fillRect(rng() * SIZE, rng() * SIZE, 1, 1);
      }
      for (let i = 0; i < 120; i++) {
        const y = rng() * SIZE;
        const x = rng() * SIZE;
        const w = 10 + rng() * 52;
        ctx.fillStyle = ink(0.07 + rng() * 0.2);
        for (const ox of [0, -SIZE, SIZE]) {
          ctx.fillRect(x + ox, y, w, 1);
        }
      }
      return c;
    },
  },
];

const tileCache = new Map<string, HTMLCanvasElement>();
const urlCache = new Map<string, string>();

export function getTextureTile(id: string): HTMLCanvasElement | null {
  if (id === 'none') return null;
  let t = tileCache.get(id);
  if (!t) {
    const def = TEXTURES.find((x) => x.id === id);
    if (!def) return null;
    t = def.make();
    tileCache.set(id, t);
  }
  return t;
}

/** Miniatura em dataURL para usar em <img>. */
export function getTextureUrl(id: string): string {
  let u = urlCache.get(id);
  if (!u) {
    const t = getTextureTile(id);
    if (!t) return '';
    u = t.toDataURL('image/png');
    urlCache.set(id, u);
  }
  return u;
}

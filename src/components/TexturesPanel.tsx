import { useEffect, useMemo, useRef } from 'react';
import { TEXTURES, getTextureTile, getTextureUrl } from '../lib/textures';
import { buildStroke } from '../lib/engine';
import type { StrokePoint } from '../lib/engine';
import { BRUSHES } from '../lib/types';
import { clamp } from '../lib/color';
import { Slider } from './OptionsBar';
import { IX } from './Icon';

const SAMPLE_PTS: StrokePoint[] = Array.from({ length: 46 }, (_, i) => {
  const t = i / 45;
  return {
    x: 14 + t * 216,
    y: 38 - Math.sin(t * Math.PI * 2) * 15,
    w: 0.45 + 0.55 * Math.sin(t * Math.PI),
  };
});

export default function TexturesPanel({
  textureId, scale, intensity, color, brushSize,
  onTexture, onScale, onIntensity,
}: {
  textureId: string;
  scale: number;
  intensity: number;
  color: string;
  brushSize: number;
  onTexture(id: string): void;
  onScale(v: number): void;
  onIntensity(v: number): void;
}) {
  const prevRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = prevRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#ece7db';
    ctx.fillRect(0, 0, cv.width, cv.height);
    const tile = getTextureTile(textureId);
    buildStroke(
      ctx,
      SAMPLE_PTS,
      BRUSHES.pen,
      color,
      clamp(brushSize * 0.6, 5, 26),
      4242,
      undefined,
      tile ? { tile, intensity: clamp(intensity, 0, 100) / 100, scale: clamp(scale, 50, 250) / 100 } : undefined,
    );
  }, [textureId, scale, intensity, color, brushSize]);

  const activeDef = useMemo(() => TEXTURES.find((t) => t.id === textureId) ?? null, [textureId]);

  return (
    <section className="px-3 pb-3 pt-3">
      <h2 className="mb-2.5 flex items-center gap-2 font-display text-[10.5px] font-bold uppercase tracking-[0.2em] text-ink-400">
        Texturas
        <span className="h-px flex-1 bg-ink-800" />
        <span className="font-mono text-[9px] normal-case tracking-normal text-ink-500">{TEXTURES.length} padrões</span>
      </h2>

      <div className="grid grid-cols-3 gap-1.5">
        {/* nenhum */}
        <button
          type="button"
          onClick={() => onTexture('none')}
          aria-pressed={textureId === 'none'}
          title="Sem textura — traço liso"
          className={`group relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-md border transition-all duration-150 hover:scale-[1.04] active:scale-95 ${
            textureId === 'none'
              ? 'border-ember-500 bg-ember-500/10 shadow-[0_0_0_1px_rgba(239,159,46,0.4)]'
              : 'border-ink-600 bg-ink-800 hover:border-ink-500'
          }`}
        >
          <span className={`transition-colors ${textureId === 'none' ? 'text-ember-300' : 'text-ink-500'}`}><IX size={18} /></span>
          <span className={`mt-1 text-[8.5px] font-semibold ${textureId === 'none' ? 'text-ember-300' : 'text-ink-400'}`}>Nenhuma</span>
        </button>

        {TEXTURES.map((t) => {
          const active = textureId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onTexture(active ? 'none' : t.id)}
              aria-pressed={active}
              title={t.hint}
              className={`group relative aspect-square overflow-hidden rounded-md border transition-all duration-150 hover:scale-[1.04] active:scale-95 ${
                active
                  ? 'border-ember-500 shadow-[0_0_0_1px_rgba(239,159,46,0.4),0_4px_14px_rgba(239,159,46,0.18)]'
                  : 'border-ink-600 hover:border-ink-500'
              }`}
            >
              <span className="checker-sm absolute inset-0" />
              <img
                src={getTextureUrl(t.id)}
                alt=""
                draggable={false}
                className="absolute inset-0 h-full w-full"
                style={{ imageRendering: 'auto' }}
              />
              <span
                className={`absolute inset-x-0 bottom-0 truncate px-1 py-0.5 text-center text-[8.5px] font-semibold transition-colors ${
                  active ? 'bg-ember-500/90 text-ink-950' : 'bg-ink-950/75 text-ink-300'
                }`}
              >
                {t.label}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-2 min-h-[26px] text-[10px] leading-snug text-ink-500">
        {activeDef ? activeDef.hint : 'Escolha um padrão para granular a tinta do traço.'}
      </p>

      <div className="mt-1 space-y-0.5">
        <Slider label="Escala" value={scale} min={50} max={250} unit="%" onChange={onScale} width="w-full" />
        <Slider label="Intensidade" value={intensity} min={0} max={100} unit="%" onChange={onIntensity} width="w-full" />
      </div>

      <div className="mt-2.5">
        <div className="mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-ink-500">Prévia ao vivo</div>
        <div className="overflow-hidden rounded-md border border-ink-600 shadow-[inset_0_1px_5px_rgba(0,0,0,0.35)]">
          <canvas ref={prevRef} width={244} height={76} className="block h-[76px] w-full" />
        </div>
      </div>

      <p className="mt-2.5 border-t border-ink-800 pt-2 text-[9.5px] leading-relaxed text-ink-500">
        O grão vale para Caneta, Lápis, Marcador, Reta e Borracha. Aquarela e aerógrafo permanecem lisos.
      </p>
    </section>
  );
}

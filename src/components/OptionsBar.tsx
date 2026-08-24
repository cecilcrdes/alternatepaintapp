import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import type { ToolId } from '../lib/types';
import { BRUSHES } from '../lib/types';

function Slider({
  label, value, min, max, unit = '', onChange, width = 'w-48',
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  width?: string;
  onChange(v: number): void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className={`flex ${width} items-center gap-2`}>
      <span className="w-[76px] shrink-0 text-right text-[10.5px] font-medium text-ink-400">{label}</span>
      <input
        type="range"
        className="tz-range min-w-0 flex-1"
        min={min}
        max={max}
        value={value}
        style={{ '--track': `linear-gradient(to right, #ef9f2e ${pct}%, #3e3b37 ${pct}%)` } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="w-10 shrink-0 font-mono text-[10.5px] tabular-nums text-ink-200">
        {value}{unit}
      </span>
    </label>
  );
}

export default function OptionsBar({
  tool, size, opacity, stab, pressure, tolerance, color,
  onSize, onOpacity, onStab, onPressure, onTolerance,
}: {
  tool: ToolId;
  size: number;
  opacity: number;
  stab: number;
  pressure: boolean;
  tolerance: number;
  color: string;
  onSize(v: number): void;
  onOpacity(v: number): void;
  onStab(v: number): void;
  onPressure(v: boolean): void;
  onTolerance(v: number): void;
}) {
  const spec = BRUSHES[tool];
  const prevRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = prevRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const isEraser = tool === 'eraser';
    ctx.globalAlpha = isEraser ? 1 : opacity / 100;
    ctx.strokeStyle = isEraser ? '#8b857c' : color;
    ctx.lineWidth = Math.min(24, Math.max(1.4, size * 0.45));
    ctx.beginPath();
    ctx.moveTo(8, 27);
    ctx.bezierCurveTo(24, 2, 38, 36, 66, 9);
    ctx.stroke();
  }, [color, size, opacity, tool]);

  return (
    <div className="flex h-11 shrink-0 items-center gap-5 overflow-x-auto border-b border-ink-800 bg-ink-900 px-4 tz-scroll">
      <span className="flex shrink-0 items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-300">
        <span className="h-1.5 w-1.5 rounded-full bg-ember-500" />
        {spec.label}
      </span>

      {spec.brushy && (
        <>
          <Slider label="Tamanho" value={size} min={1} max={200} unit="px" onChange={onSize} />
          <Slider label="Opacidade" value={opacity} min={1} max={100} unit="%" onChange={onOpacity} />
          {tool !== 'line' && (
            <>
              <Slider label="Estabilizador" value={stab} min={0} max={20} onChange={onStab} />
              {tool !== 'eraser' && (
                <button
                  type="button"
                  onClick={() => onPressure(!pressure)}
                  title="Variação de espessura pela velocidade do traço"
                  className={`flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[10.5px] font-medium transition-all active:scale-95 ${
                    pressure
                      ? 'border-aqua-500/50 bg-aqua-500/10 text-aqua-300'
                      : 'border-ink-600 bg-ink-800 text-ink-400 hover:text-ink-200'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full transition-colors ${pressure ? 'bg-aqua-400' : 'bg-ink-500'}`} />
                  Pressão
                </button>
              )}
            </>
          )}
        </>
      )}

      {tool === 'fill' && (
        <>
          <Slider label="Tolerância" value={tolerance} min={0} max={128} onChange={onTolerance} />
          <span className="shrink-0 text-[10.5px] text-ink-500">Clique na tela para preencher a camada ativa.</span>
        </>
      )}
      {tool === 'picker' && (
        <span className="shrink-0 text-[10.5px] text-ink-500">
          Clique na tela para capturar a cor — segure <span className="tz-kbd">Alt</span> em qualquer ferramenta.
        </span>
      )}
      {tool === 'pan' && (
        <span className="shrink-0 text-[10.5px] text-ink-500">
          Arraste para mover · <span className="tz-kbd">Ctrl</span> + roda para zoom.
        </span>
      )}

      <div className="flex-1" />

      {spec.brushy && (
        <div className="grid h-9 w-[76px] shrink-0 place-items-center rounded-md border border-ink-700 bg-ink-850 shadow-[inset_0_1px_4px_rgba(0,0,0,0.4)]">
          <canvas ref={prevRef} width={74} height={34} className="pointer-events-none" />
        </div>
      )}
    </div>
  );
}

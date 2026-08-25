import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import type { PressureMode, ShapeId, ToolId } from '../lib/types';
import { BRUSHES, PRESSURE_MODES, SHAPES } from '../lib/types';

export function Slider({
  label, value, min, max, unit = '', onChange, width = 'w-44', compact = false,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  width?: string;
  /** oculta o rótulo em telas estreitas (uso na barra de opções rolável) */
  compact?: boolean;
  onChange(v: number): void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className={`flex ${width} shrink-0 items-center gap-2`}>
      <span
        className={`${compact ? 'hidden sm:block' : 'block'} w-[72px] shrink-0 text-right text-[10.5px] font-medium text-ink-400`}
      >
        {label}
      </span>
      <input
        type="range"
        aria-label={label}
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

export function ShapeIcon({ id, size = 15 }: { id: ShapeId; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true as const };
  switch (id) {
    case 'round':
      return <svg {...common}><circle cx="12" cy="12" r="7" fill="currentColor" /></svg>;
    case 'flat':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="12" rx="9" ry="4.2" fill="currentColor" transform="rotate(-38 12 12)" />
        </svg>
      );
    case 'square':
      return (
        <svg {...common}>
          <rect x="7.2" y="7.2" width="9.6" height="9.6" fill="currentColor" transform="rotate(45 12 12)" />
        </svg>
      );
    case 'calligraphy':
      return (
        <svg {...common}>
          <rect x="3.5" y="10" width="17" height="4.4" rx="2.2" fill="currentColor" transform="rotate(-52 12 12)" />
        </svg>
      );
    case 'textured':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="7.5" fill="currentColor" opacity="0.35" />
          <circle cx="9.4" cy="10.2" r="1.6" fill="currentColor" />
          <circle cx="14.6" cy="9.4" r="1.2" fill="currentColor" />
          <circle cx="13.4" cy="14.4" r="1.7" fill="currentColor" />
          <circle cx="8.8" cy="14" r="1" fill="currentColor" />
        </svg>
      );
  }
}

function GroupLabel({ children }: { children: string }) {
  return (
    <span className="shrink-0 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink-500">{children}</span>
  );
}

export default function OptionsBar({
  tool, size, opacity, stab, pressureMode, tolerance, color,
  shape, shapeAngle, shapeAspect,
  onSize, onOpacity, onStab, onPressureMode, onTolerance,
  onShape, onShapeAngle, onShapeAspect,
}: {
  tool: ToolId;
  size: number;
  opacity: number;
  stab: number;
  pressureMode: PressureMode;
  tolerance: number;
  color: string;
  shape: ShapeId;
  shapeAngle: number;
  shapeAspect: number;
  onSize(v: number): void;
  onOpacity(v: number): void;
  onStab(v: number): void;
  onPressureMode(v: PressureMode): void;
  onTolerance(v: number): void;
  onShape(v: ShapeId): void;
  onShapeAngle(v: number): void;
  onShapeAspect(v: number): void;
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

  const activeShape = SHAPES.find((s) => s.id === shape) ?? SHAPES[0];

  return (
    <div className="tz-scroll flex h-10 shrink-0 items-center gap-3 overflow-x-auto border-b border-ink-800 bg-ink-900 px-2.5 sm:gap-4 sm:px-4 md:h-11">
      <span className="flex shrink-0 items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-300">
        <span className="h-1.5 w-1.5 rounded-full bg-ember-500" />
        {spec.label}
      </span>

      {spec.brushy && (
        <>
          <Slider label="Tamanho" value={size} min={1} max={200} unit="px" onChange={onSize} compact />
          <Slider label="Opacidade" value={opacity} min={1} max={100} unit="%" onChange={onOpacity} compact />
          {tool !== 'line' && (
            <>
              <Slider label="Estabilizador" value={stab} min={0} max={20} onChange={onStab} compact />

              {/* sensibilidade à pressão */}
              <div className="flex shrink-0 items-center gap-2">
                <GroupLabel>Pressão</GroupLabel>
                <div className="flex items-center rounded-md border border-ink-600 bg-ink-800 p-0.5">
                  {PRESSURE_MODES.map((m) => {
                    const active = pressureMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        title={m.hint}
                        onClick={() => onPressureMode(m.id)}
                        className={`rounded px-2 py-1 text-[10px] font-semibold transition-all duration-150 active:scale-95 ${
                          active
                            ? 'bg-ink-600 text-aqua-300 shadow-[inset_0_0_0_1px_rgba(63,181,168,0.4)]'
                            : 'text-ink-400 hover:text-ink-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* formato do bico */}
          {spec.shapable && (
            <>
              <span className="h-5 w-px shrink-0 bg-ink-700" />
              <div className="flex shrink-0 items-center gap-2">
                <GroupLabel>Bico</GroupLabel>
                <div className="flex items-center gap-0.5 rounded-md border border-ink-600 bg-ink-800 p-0.5">
                  {SHAPES.map((sh) => {
                    const active = shape === sh.id;
                    return (
                      <button
                        key={sh.id}
                        type="button"
                        title={sh.hint}
                        aria-pressed={active}
                        onClick={() => onShape(sh.id)}
                        className={`grid h-7 w-7 place-items-center rounded transition-all duration-150 active:scale-90 ${
                          active
                            ? 'bg-ink-600 text-ember-300 shadow-[inset_0_0_0_1px_rgba(239,159,46,0.4)]'
                            : 'text-ink-400 hover:text-ink-100'
                        }`}
                      >
                        <ShapeIcon id={sh.id} />
                      </button>
                    );
                  })}
                </div>
              </div>
              {activeShape.hasAngle && (
                <Slider label="Ângulo" value={shapeAngle} min={0} max={180} unit="°" onChange={onShapeAngle} width="w-36" compact />
              )}
              {activeShape.hasAspect && (
                <Slider label="Abertura" value={shapeAspect} min={10} max={100} unit="%" onChange={onShapeAspect} width="w-36" compact />
              )}
            </>
          )}
        </>
      )}

      {tool === 'fill' && (
        <>
          <Slider label="Tolerância" value={tolerance} min={0} max={128} onChange={onTolerance} compact />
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

import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as RPointerEvent } from 'react';
import { clamp, hexToRgb, hsvToHex, isHex, rgbToHsv } from '../lib/color';
import { ICheck } from './Icon';

export default function ColorPanel({
  color, recent, onChange,
}: {
  color: string;
  recent: string[];
  onChange(c: string): void;
}) {
  const [r, g, b] = hexToRgb(color);
  const [hRaw, sRaw, vRaw] = rgbToHsv(r, g, b);
  const lastHue = useRef(hRaw);
  if (sRaw > 0.02) lastHue.current = hRaw;
  const h = lastHue.current;
  const s = sRaw;
  const v = vRaw;

  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<null | 'sv' | 'hue'>(null);

  const [hexVal, setHexVal] = useState(color);
  useEffect(() => setHexVal(color), [color]);
  const [copied, setCopied] = useState(false);

  const applySV = (e: RPointerEvent) => {
    const rect = svRef.current!.getBoundingClientRect();
    const ns = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const nv = 1 - clamp((e.clientY - rect.top) / rect.height, 0, 1);
    onChange(hsvToHex(h, ns, nv));
  };
  const applyHue = (e: RPointerEvent) => {
    const rect = hueRef.current!.getBoundingClientRect();
    const nh = clamp((e.clientY - rect.top) / rect.height, 0, 0.9999) * 360;
    onChange(hsvToHex(nh, s, v));
  };

  const commitHex = () => {
    let val = hexVal.trim();
    if (!val.startsWith('#')) val = `#${val}`;
    if (isHex(val)) {
      const [rr, gg, bb] = hexToRgb(val);
      onChange(`#${[rr, gg, bb].map((x) => x.toString(16).padStart(2, '0')).join('')}`);
    } else {
      setHexVal(color);
    }
  };

  const copyHex = async () => {
    try {
      await navigator.clipboard.writeText(color);
      setCopied(true);
      setTimeout(() => setCopied(false), 1100);
    } catch {
      /* clipboard indisponível */
    }
  };

  const pureColor = hsvToHex(h, 1, 1);

  return (
    <section className="border-b border-ink-800 px-3 pb-3.5 pt-3">
      <h2 className="mb-2.5 flex items-center gap-2 font-display text-[10.5px] font-bold uppercase tracking-[0.2em] text-ink-400">
        Cor
        <span className="h-px flex-1 bg-ink-800" />
        <span className="font-mono text-[9px] normal-case tracking-normal text-ink-500">HSV</span>
      </h2>

      <div className="flex gap-2.5">
        {/* saturação / valor */}
        <div
          ref={svRef}
          role="slider"
          aria-label="Saturação e brilho"
          tabIndex={0}
          className="relative h-[148px] flex-1 cursor-crosshair touch-none overflow-hidden rounded-md shadow-[inset_0_0_0_1px_rgba(0,0,0,0.5)]"
          style={{
            background: `linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, rgba(255,255,255,0)), ${pureColor}`,
          }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); dragRef.current = 'sv'; applySV(e); }}
          onPointerMove={(e) => { if (dragRef.current === 'sv') applySV(e); }}
          onPointerUp={() => { dragRef.current = null; }}
          onPointerCancel={() => { dragRef.current = null; }}
        >
          <span
            className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.55),0_1px_4px_rgba(0,0,0,0.5)]"
            style={{ left: `${s * 100}%`, top: `${(1 - v) * 100}%`, backgroundColor: color }}
          />
        </div>

        {/* matiz */}
        <div
          ref={hueRef}
          role="slider"
          aria-label="Matiz"
          tabIndex={0}
          className="relative h-[148px] w-4 cursor-ns-resize touch-none rounded-md shadow-[inset_0_0_0_1px_rgba(0,0,0,0.5)]"
          style={{ background: 'linear-gradient(to bottom, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)' }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); dragRef.current = 'hue'; applyHue(e); }}
          onPointerMove={(e) => { if (dragRef.current === 'hue') applyHue(e); }}
          onPointerUp={() => { dragRef.current = null; }}
          onPointerCancel={() => { dragRef.current = null; }}
        >
          <span
            className="pointer-events-none absolute left-1/2 h-[5px] w-[22px] -translate-x-1/2 -translate-y-1/2 rounded-sm border border-white bg-transparent shadow-[0_0_0_1px_rgba(0,0,0,0.6)]"
            style={{ top: `${(h / 360) * 100}%` }}
          />
        </div>
      </div>

      {/* hex + amostra */}
      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={copyHex}
          title="Copiar código da cor"
          className="checker-sm relative grid h-8 w-9 shrink-0 place-items-center overflow-hidden rounded-md border border-ink-600 transition-transform hover:scale-105 active:scale-95"
        >
          <span className="absolute inset-0" style={{ backgroundColor: color }} />
          {copied && (
            <span className="anim-pop relative grid h-4 w-4 place-items-center rounded-full bg-ink-950/85 text-ember-300">
              <ICheck size={10} />
            </span>
          )}
        </button>
        <input
          value={hexVal}
          onChange={(e) => setHexVal(e.target.value)}
          onBlur={commitHex}
          onKeyDown={(e) => { if (e.key === 'Enter') { commitHex(); (e.target as HTMLInputElement).blur(); } }}
          spellCheck={false}
          aria-label="Código hexadecimal da cor"
          className="h-8 w-24 rounded-md border border-ink-600 bg-ink-800 px-2 font-mono text-[11px] uppercase text-ink-100 transition-colors focus:border-ember-500 focus:outline-none"
        />
        <span className="ml-auto font-mono text-[9.5px] tabular-nums text-ink-500">
          R{r} G{g} B{b}
        </span>
      </div>

      {/* recentes */}
      <div className="mt-3">
        <div className="mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-ink-500">Recentes</div>
        <div className="grid grid-cols-12 gap-1">
          {recent.map((c, i) => (
            <button
              key={`${c}-${i}`}
              type="button"
              title={c}
              onClick={() => onChange(c)}
              className={`checker-sm relative h-[18px] rounded-[4px] border transition-all hover:scale-110 active:scale-95 ${
                c === color ? 'border-ember-400 shadow-[0_0_0_1px_rgba(239,159,46,0.5)]' : 'border-ink-600'
              }`}
            >
              <span className="absolute inset-0 rounded-[3px]" style={{ backgroundColor: c }} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

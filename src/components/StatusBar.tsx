import { useEffect, useState, useSyncExternalStore } from 'react';
import { cursorBus } from '../lib/bus';
import { TIPS } from '../lib/types';
import { clamp } from '../lib/color';
import { ISpark } from './Icon';

const pad = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, '0');

const POINTER_LABEL: Record<string, string> = {
  pen: 'caneta',
  touch: 'toque',
  mouse: 'mouse',
};
const POINTER_DOT: Record<string, string> = {
  pen: 'bg-aqua-400',
  touch: 'bg-ember-400',
  mouse: 'bg-ink-400',
};

export default function StatusBar({
  zoom, toolLabel, brushSize, brushy, showTips, onOpenKeys,
}: {
  zoom: number;
  toolLabel: string;
  brushSize: number;
  brushy: boolean;
  showTips: boolean;
  onOpenKeys(): void;
}) {
  const cursor = useSyncExternalStore(cursorBus.subscribe, cursorBus.get);
  const [tipIdx, setTipIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTipIdx((t) => (t + 1) % TIPS.length), 9000);
    return () => clearInterval(id);
  }, []);

  return (
    <footer className="flex h-[27px] shrink-0 items-center gap-3 border-t border-ink-800 bg-ink-900 px-3 font-mono text-[10px] text-ink-400">
      <span className={`tabular-nums ${cursor.inside ? 'text-ink-200' : 'text-ink-500'}`}>
        {cursor.inside ? `X ${pad(cursor.x)}  ·  Y ${pad(cursor.y)}` : 'X ————  ·  Y ————'}
      </span>
      <span className="h-3 w-px bg-ink-700" />
      <span className="tabular-nums text-ink-300">{Math.round(zoom * 100)}%</span>
      <span className="h-3 w-px bg-ink-700" />
      <span className="text-ink-300">
        {toolLabel}{brushy ? <span className="text-ink-500"> · {brushSize}px</span> : null}
      </span>

      {cursor.pointer && (
        <>
          <span className="h-3 w-px bg-ink-700" />
          <span
            title="Dispositivo de entrada detectado"
            className={`flex items-center gap-1.5 ${cursor.pointer === 'pen' ? 'text-aqua-300' : 'text-ink-400'}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${POINTER_DOT[cursor.pointer] ?? 'bg-ink-400'}`} />
            {POINTER_LABEL[cursor.pointer] ?? cursor.pointer}
          </span>
          {cursor.pointer === 'pen' && (
            <span title="Pressão reportada pela caneta" className="flex items-center gap-1.5">
              <span className="relative h-1 w-14 overflow-hidden rounded-full bg-ink-700">
                <span
                  className="absolute inset-y-0 left-0 rounded-full bg-aqua-400 transition-[width] duration-75 ease-out"
                  style={{ width: `${Math.round(clamp(cursor.pressure, 0, 1) * 100)}%` }}
                />
              </span>
              <span className="w-7 tabular-nums text-ink-500">
                {Math.round(clamp(cursor.pressure, 0, 1) * 100)}
              </span>
            </span>
          )}
        </>
      )}

      <span className="flex-1" />

      {showTips && (
        <span key={tipIdx} className="anim-swap hidden items-center gap-1.5 text-ink-500 lg:flex">
          <ISpark size={10} className="shrink-0 text-ember-400" />
          <span className="truncate font-ui text-[10px]">{TIPS[tipIdx]}</span>
        </span>
      )}

      <span className="h-3 w-px bg-ink-700" />
      <button
        type="button"
        onClick={onOpenKeys}
        className="rounded px-1.5 py-0.5 text-[10px] text-ink-400 transition-colors hover:bg-ink-750 hover:text-ember-300"
      >
        atalhos ?
      </button>
    </footer>
  );
}

import { useEffect, useState, useSyncExternalStore } from 'react';
import { cursorBus } from '../lib/bus';
import { TIPS } from '../lib/types';
import { ISpark } from './Icon';

const pad = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, '0');

export default function StatusBar({
  zoom, toolLabel, brushSize, brushy, onOpenKeys,
}: {
  zoom: number;
  toolLabel: string;
  brushSize: number;
  brushy: boolean;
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

      <span className="flex-1" />

      <span key={tipIdx} className="anim-swap hidden items-center gap-1.5 text-ink-500 lg:flex">
        <ISpark size={10} className="shrink-0 text-ember-400" />
        <span className="truncate font-ui text-[10px]">{TIPS[tipIdx]}</span>
      </span>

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

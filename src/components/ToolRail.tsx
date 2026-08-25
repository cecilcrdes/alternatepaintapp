import type { ToolId } from '../lib/types';
import { BRUSHES, TOOL_ORDER } from '../lib/types';
import { TOOL_ICONS } from './Icon';

export default function ToolRail({
  tool, brushSize, onTool,
}: {
  tool: ToolId;
  brushSize: number;
  onTool(t: ToolId): void;
}) {
  return (
    <nav className="hidden w-[54px] shrink-0 flex-col items-center gap-1 border-r border-ink-800 bg-ink-900 py-2.5 md:flex">
      {TOOL_ORDER.map((id, i) => {
        const spec = BRUSHES[id];
        const Icon = TOOL_ICONS[id];
        const active = tool === id;
        return (
          <div key={id} className="contents">
            {i === 6 && <span className="my-1.5 h-px w-7 bg-ink-700" />}
            <button
              type="button"
              onClick={() => onTool(id)}
              aria-label={spec.label}
              aria-pressed={active}
              className={`group relative grid h-10 w-10 place-items-center rounded-lg transition-all duration-150 active:scale-90 ${
                active
                  ? 'bg-ink-700 text-ember-400 shadow-[inset_0_0_0_1px_rgba(239,159,46,0.35),0_2px_8px_rgba(0,0,0,0.35)]'
                  : 'text-ink-300 hover:bg-ink-800 hover:text-ink-100'
              }`}
            >
              <Icon size={18} />
              {spec.brushy && (
                <span
                  className={`absolute bottom-[3px] left-1/2 -translate-x-1/2 rounded-full transition-all ${active ? 'bg-ember-400' : 'bg-ink-500 group-hover:bg-ink-400'}`}
                  style={{ width: `${Math.min(14, 3 + brushSize * 0.14)}px`, height: 2 }}
                />
              )}
              {active && <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-ember-500" />}
              <span className="pointer-events-none absolute left-full z-50 ml-2.5 hidden items-center gap-2 whitespace-nowrap rounded-md border border-ink-600 bg-ink-800 px-2.5 py-1.5 text-[11px] font-medium text-ink-100 shadow-xl group-hover:flex">
                {spec.label}
                <span className="tz-kbd">{spec.hotkey}</span>
              </span>
            </button>
          </div>
        );
      })}
    </nav>
  );
}

import type { ToolId } from '../lib/types';
import { BRUSHES, TOOL_ORDER } from '../lib/types';
import { TOOL_ICONS } from './Icon';

/** Barra de ferramentas horizontal para telas pequenas (substitui a ToolRail). */
export default function ToolDock({
  tool, brushSize, onTool,
}: {
  tool: ToolId;
  brushSize: number;
  onTool(t: ToolId): void;
}) {
  return (
    <nav
      aria-label="Ferramentas"
      className="tz-scroll flex shrink-0 items-center gap-1 overflow-x-auto border-t border-ink-800 bg-ink-900 px-2 pb-[calc(0.4rem+env(safe-area-inset-bottom))] pt-1.5 md:hidden"
    >
      {TOOL_ORDER.map((id, i) => {
        const spec = BRUSHES[id];
        const Icon = TOOL_ICONS[id];
        const active = tool === id;
        return (
          <span key={id} className="contents">
            {i === 6 && <span className="mx-0.5 h-7 w-px shrink-0 bg-ink-700" />}
            <button
              type="button"
              onClick={() => onTool(id)}
              aria-label={spec.label}
              aria-pressed={active}
              className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-all duration-150 active:scale-90 ${
                active
                  ? 'bg-ink-700 text-ember-400 shadow-[inset_0_0_0_1px_rgba(239,159,46,0.4)]'
                  : 'text-ink-300 active:bg-ink-800'
              }`}
            >
              <Icon size={20} />
              {spec.brushy && (
                <span
                  className={`absolute bottom-[5px] left-1/2 -translate-x-1/2 rounded-full ${active ? 'bg-ember-400' : 'bg-ink-500'}`}
                  style={{ width: `${Math.min(14, 3 + brushSize * 0.14)}px`, height: 2 }}
                />
              )}
            </button>
          </span>
        );
      })}
    </nav>
  );
}

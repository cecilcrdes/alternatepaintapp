import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { Layer } from '../lib/types';
import { BLEND_MODES } from '../lib/types';
import { IconBtn } from './TopBar';
import {
  IChevronDown, IChevronUp, ICopy, IEye, IEyeOff, ILayers, IMergeDown, IPlus, ITrash,
} from './Icon';

export default function LayersPanel({
  layers, activeId,
  onSelect, onAdd, onDuplicate, onDelete, onMove, onMergeDown,
  onToggleVis, onOpacity, onBlend, onRename,
}: {
  layers: Layer[];
  activeId: string;
  onSelect(id: string): void;
  onAdd(): void;
  onDuplicate(): void;
  onDelete(): void;
  onMove(id: string, dir: -1 | 1): void;
  onMergeDown(): void;
  onToggleVis(id: string): void;
  onOpacity(id: string, v: number): void;
  onBlend(id: string, v: string): void;
  onRename(id: string, name: string): void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const active = layers.find((l) => l.id === activeId);
  const activeIdx = layers.findIndex((l) => l.id === activeId);
  const shown = [...layers].reverse();

  const startEdit = (l: Layer) => {
    setEditing(l.id);
    setDraft(l.name);
  };
  const commitEdit = () => {
    if (editing) onRename(editing, draft.trim() || 'Camada');
    setEditing(null);
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col px-3 pb-3 pt-3">
      <h2 className="mb-2 flex items-center gap-2 font-display text-[10.5px] font-bold uppercase tracking-[0.2em] text-ink-400">
        <ILayers size={12} className="text-ember-400" />
        Camadas
        <span className="rounded-full bg-ink-750 px-1.5 py-px font-mono text-[9px] text-ink-300">{layers.length}</span>
        <span className="h-px flex-1 bg-ink-800" />
      </h2>

      {active && (
        <div className="mb-2 space-y-1.5 rounded-md border border-ink-700 bg-ink-850 p-2">
          <div className="flex items-center gap-2">
            <span className="w-[52px] text-[9.5px] font-medium uppercase tracking-wider text-ink-500">Mistura</span>
            <select
              value={active.blend}
              onChange={(e) => onBlend(active.id, e.target.value)}
              className="h-6.5 flex-1 cursor-pointer rounded border border-ink-600 bg-ink-800 px-1.5 text-[11px] text-ink-100 focus:border-ember-500 focus:outline-none"
            >
              {BLEND_MODES.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-[52px] text-[9.5px] font-medium uppercase tracking-wider text-ink-500">Opacid.</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(active.opacity * 100)}
              onChange={(e) => onOpacity(active.id, Number(e.target.value) / 100)}
              className="tz-range flex-1"
              style={{ '--track': `linear-gradient(to right, #3fb5a8 ${active.opacity * 100}%, #3e3b37 ${active.opacity * 100}%)` } as CSSProperties}
            />
            <span className="w-8 text-right font-mono text-[10px] tabular-nums text-ink-300">
              {Math.round(active.opacity * 100)}%
            </span>
          </div>
        </div>
      )}

      <div className="mb-2 flex items-center gap-0.5">
        <IconBtn title="Nova camada" onClick={onAdd}><IPlus size={15} /></IconBtn>
        <IconBtn title="Duplicar camada" onClick={onDuplicate} disabled={!active}><ICopy size={15} /></IconBtn>
        <IconBtn title="Mesclar com a de baixo" onClick={onMergeDown} disabled={activeIdx <= 0}><IMergeDown size={15} /></IconBtn>
        <span className="mx-0.5 h-4 w-px bg-ink-700" />
        <IconBtn title="Subir camada" onClick={() => active && onMove(active.id, 1)} disabled={activeIdx >= layers.length - 1}><IChevronUp size={15} /></IconBtn>
        <IconBtn title="Descer camada" onClick={() => active && onMove(active.id, -1)} disabled={activeIdx <= 0}><IChevronDown size={15} /></IconBtn>
        <span className="flex-1" />
        <IconBtn title="Excluir camada" onClick={onDelete} disabled={layers.length <= 1} danger><ITrash size={15} /></IconBtn>
      </div>

      <div className="tz-scroll min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5">
        {shown.map((l) => {
          const isActive = l.id === activeId;
          return (
            <div
              key={l.id}
              onClick={() => onSelect(l.id)}
              className={`group relative flex cursor-pointer items-center gap-2 rounded-md border px-1.5 py-1.5 transition-all duration-150 ${
                isActive
                  ? 'border-ink-600 bg-ink-750 shadow-[0_2px_8px_rgba(0,0,0,0.3)]'
                  : 'border-transparent hover:bg-ink-800'
              } ${!l.visible ? 'opacity-55' : ''}`}
            >
              {isActive && <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r bg-aqua-400" />}
              <span className="checker-sm relative h-10 w-10 shrink-0 overflow-hidden rounded border border-ink-600 bg-ink-950">
                {l.thumb && <img src={l.thumb} alt="" className="absolute inset-0 h-full w-full object-contain" draggable={false} />}
                {!l.visible && (
                  <span className="absolute inset-0 grid place-items-center bg-ink-950/60 text-ink-400"><IEyeOff size={13} /></span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                {editing === l.id ? (
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={commitEdit}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitEdit();
                      if (e.key === 'Escape') setEditing(null);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full rounded border border-ember-500 bg-ink-800 px-1 py-0.5 text-[11.5px] text-ink-50 focus:outline-none"
                  />
                ) : (
                  <div
                    onDoubleClick={() => startEdit(l)}
                    title="Duplo clique para renomear"
                    className="truncate text-[11.5px] font-medium text-ink-100"
                  >
                    {l.name}
                  </div>
                )}
                <div className="mt-0.5 font-mono text-[8.5px] text-ink-500">
                  {Math.round(l.opacity * 100)}% · {BLEND_MODES.find((m) => m.id === l.blend)?.label ?? 'Normal'}
                </div>
              </div>
              <button
                type="button"
                title={l.visible ? 'Ocultar camada' : 'Mostrar camada'}
                onClick={(e) => { e.stopPropagation(); onToggleVis(l.id); }}
                className={`grid h-7 w-7 shrink-0 place-items-center rounded transition-all hover:bg-ink-700 active:scale-90 ${
                  l.visible ? 'text-ink-300' : 'text-ink-500'
                }`}
              >
                {l.visible ? <IEye size={14} /> : <IEyeOff size={14} />}
              </button>
            </div>
          );
        })}
      </div>

      <p className="mt-2 border-t border-ink-800 pt-2 text-[9.5px] leading-relaxed text-ink-500">
        Duplo clique renomeia · a mistura vale para toda a camada.
      </p>
    </section>
  );
}

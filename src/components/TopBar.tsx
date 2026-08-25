import type { ReactNode } from 'react';
import type { DocMeta } from '../lib/types';
import { IDownload, IFilePlus, IImage, IKeyboard, IMaximize, IRedo, IUndo, IZoomIn, IZoomOut } from './Icon';

export function IconBtn({
  title, onClick, disabled, children, danger,
}: {
  title: string;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-md transition-all duration-150 active:scale-90 disabled:pointer-events-none disabled:opacity-25 ${
        danger
          ? 'text-ink-300 hover:bg-danger/15 hover:text-danger'
          : 'text-ink-300 hover:bg-ink-750 hover:text-ink-50'
      }`}
    >
      {children}
    </button>
  );
}

const Divider = () => <span className="mx-1 h-5 w-px shrink-0 bg-ink-700" />;

export default function TopBar({
  doc, zoom, canUndo, canRedo, canInstall,
  onNew, onUndo, onRedo, onZoomIn, onZoomOut, onFit, onActual, onExport, onKeys, onInstall,
}: {
  doc: DocMeta;
  zoom: number;
  canUndo: boolean;
  canRedo: boolean;
  canInstall: boolean;
  onNew(): void;
  onUndo(): void;
  onRedo(): void;
  onZoomIn(): void;
  onZoomOut(): void;
  onFit(): void;
  onActual(): void;
  onExport(fmt: 'png' | 'jpeg'): void;
  onKeys(): void;
  onInstall(): void;
}) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-1 border-b border-ink-800 bg-ink-900 px-3">
      {/* marca */}
      <div className="mr-1 flex select-none items-center gap-2.5 sm:mr-2">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-ember-500 shadow-[0_2px_10px_rgba(239,159,46,0.35)]">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#171512" strokeWidth="3" strokeLinecap="round">
            <path d="M4.5 19.5c6.5-1.2 4.6-7.6 8.8-9.8S20 9.2 20.5 4.5" />
          </svg>
        </span>
        <div className="hidden leading-none sm:block">
          <span className="font-display text-[15px] font-bold tracking-tight text-ink-50">Traço</span>
          <span className="ml-1.5 font-mono text-[9px] font-medium tracking-[0.18em] text-ember-400">STUDIO</span>
          <div className="mt-0.5 font-mono text-[8.5px] text-ink-500">pintura digital · v1.0</div>
        </div>
      </div>

      <Divider />
      <IconBtn title="Nova tela (arquivo)" onClick={onNew}><IFilePlus /></IconBtn>
      <span className="hidden sm:contents">
        <Divider />
      </span>
      <IconBtn title="Desfazer (Ctrl+Z)" onClick={onUndo} disabled={!canUndo}><IUndo /></IconBtn>
      <IconBtn title="Refazer (Ctrl+Shift+Z)" onClick={onRedo} disabled={!canRedo}><IRedo /></IconBtn>

      {/* zoom (desktop — no mobile, use a pinça) */}
      <div className="hidden items-center md:flex">
        <Divider />
        <IconBtn title="Diminuir zoom" onClick={onZoomOut}><IZoomOut /></IconBtn>
        <button
          type="button"
          onClick={onActual}
          title="Zoom 100% (Ctrl+1)"
          className="h-8 w-14 rounded-md font-mono text-[11px] font-medium text-ink-200 transition-colors hover:bg-ink-750 hover:text-ink-50"
        >
          {Math.round(zoom * 100)}%
        </button>
        <IconBtn title="Aumentar zoom" onClick={onZoomIn}><IZoomIn /></IconBtn>
        <IconBtn title="Ajustar à janela (Ctrl+0)" onClick={onFit}><IMaximize /></IconBtn>
      </div>

      <div className="flex-1" />

      <span className="mr-2 hidden font-mono text-[10px] text-ink-400 lg:block">
        {doc.w} × {doc.h} px{doc.bg === 'transparent' ? ' · transparente' : ''}
      </span>
      <span className="hidden sm:contents">
        <IconBtn title="Atalhos de teclado" onClick={onKeys}><IKeyboard /></IconBtn>
      </span>

      {canInstall && (
        <button
          type="button"
          onClick={onInstall}
          title="Instalar como app (PWA / APK)"
          className="ml-1 flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-aqua-500/50 bg-aqua-500/10 px-2.5 text-xs font-semibold text-aqua-300 shadow-[0_0_14px_rgba(63,181,168,0.15)] transition-all hover:bg-aqua-500/20 hover:text-aqua-200 active:scale-95"
        >
          <IDownload size={14} /> <span className="hidden sm:inline">Instalar</span>
        </button>
      )}

      <Divider />
      <button
        type="button"
        onClick={() => onExport('png')}
        title="Exportar PNG (Ctrl+S)"
        className="flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-ember-500 px-2.5 text-xs font-semibold text-ink-950 shadow-[0_2px_12px_rgba(239,159,46,0.3)] transition-all hover:bg-ember-400 active:scale-95 sm:px-3"
      >
        <IDownload size={14} /> <span className="hidden sm:inline">PNG</span>
      </button>
      <button
        type="button"
        onClick={() => onExport('jpeg')}
        title="Exportar JPG (fundo branco)"
        className="ml-1 hidden h-8 shrink-0 items-center gap-1.5 rounded-md border border-ink-600 px-2.5 text-xs font-medium text-ink-300 transition-all hover:border-ink-500 hover:text-ink-100 active:scale-95 sm:flex"
      >
        <IImage size={14} /> JPG
      </button>
    </header>
  );
}

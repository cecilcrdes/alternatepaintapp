import type { ComponentType, ReactNode, SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };

function I({ size = 16, children, ...rest }: P & { children?: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IPen = (p: P) => (
  <I {...p}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></I>
);
export const IPencil = (p: P) => (
  <I {...p}><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></I>
);
export const IMarker = (p: P) => (
  <I {...p}><path d="m9 11-6 6v3h9l3-3" /><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4Z" /></I>
);
export const IDroplet = (p: P) => (
  <I {...p}><path d="M12 2.7s6.3 6.9 6.3 11a6.3 6.3 0 0 1-12.6 0c0-4.1 6.3-11 6.3-11Z" /></I>
);
export const ISpray = (p: P) => (
  <I {...p}>
    <rect x="7" y="10" width="10" height="11" rx="2" />
    <path d="M10 10V7.5A1.5 1.5 0 0 1 11.5 6h1A1.5 1.5 0 0 1 14 7.5V10" />
    <circle cx="12" cy="2.4" r="0.55" fill="currentColor" stroke="none" />
    <circle cx="8.9" cy="3.6" r="0.55" fill="currentColor" stroke="none" />
    <circle cx="15.1" cy="3.6" r="0.55" fill="currentColor" stroke="none" />
    <circle cx="12" cy="4.5" r="0.55" fill="currentColor" stroke="none" />
  </I>
);
export const IEraser = (p: P) => (
  <I {...p}>
    <path d="M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21" />
    <path d="m5.082 11.09 8.828 8.828" />
  </I>
);
export const ILine = (p: P) => (
  <I {...p}><path d="M6.2 17.8 17.8 6.2" /><circle cx="5" cy="19" r="1.5" /><circle cx="19" cy="5" r="1.5" /></I>
);
export const IBucket = (p: P) => (
  <I {...p}>
    <path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z" />
    <path d="m5 2 5 5" /><path d="M2 13h15" />
    <path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z" />
  </I>
);
export const IPipette = (p: P) => (
  <I {...p}>
    <path d="m2 22 1-1h3l9-9" /><path d="M3 21v-3l9-9" />
    <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" />
  </I>
);
export const IHand = (p: P) => (
  <I {...p}>
    <path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2" />
    <path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2" />
    <path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8" />
    <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
  </I>
);
export const IUndo = (p: P) => (
  <I {...p}><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" /></I>
);
export const IRedo = (p: P) => (
  <I {...p}><path d="m15 14 5-5-5-5" /><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13" /></I>
);
export const IPlus = (p: P) => (
  <I {...p}><path d="M5 12h14" /><path d="M12 5v14" /></I>
);
export const ITrash = (p: P) => (
  <I {...p}>
    <path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M10 11v6" /><path d="M14 11v6" />
  </I>
);
export const ICopy = (p: P) => (
  <I {...p}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></I>
);
export const IMergeDown = (p: P) => (
  <I {...p}><path d="M12 3v11" /><path d="m7.5 10.5 4.5 4.5 4.5-4.5" /><path d="M5 20.5h14" /></I>
);
export const IChevronUp = (p: P) => (
  <I {...p}><path d="m6 14 6-6 6 6" /></I>
);
export const IChevronDown = (p: P) => (
  <I {...p}><path d="m6 10 6 6 6-6" /></I>
);
export const IEye = (p: P) => (
  <I {...p}>
    <path d="M2.06 12.35a1 1 0 0 1 0-.7C3.42 8.1 7.26 5 12 5s8.58 3.1 9.94 6.65a1 1 0 0 1 0 .7C20.58 15.9 16.74 19 12 19s-8.58-3.1-9.94-6.65Z" />
    <circle cx="12" cy="12" r="3" />
  </I>
);
export const IEyeOff = (p: P) => (
  <I {...p}>
    <path d="M10.7 5.08A9.6 9.6 0 0 1 12 5c4.74 0 8.58 3.1 9.94 6.65a1 1 0 0 1 0 .7a13.2 13.2 0 0 1-1.67 2.68" />
    <path d="M6.61 6.61A13.5 13.5 0 0 0 2.06 11.65a1 1 0 0 0 0 .7C3.42 15.9 7.26 19 12 19c1.34 0 2.6-.25 3.74-.7" />
    <path d="m2 2 20 20" /><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
  </I>
);
export const IDownload = (p: P) => (
  <I {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /><path d="M12 15V3" /></I>
);
export const IImage = (p: P) => (
  <I {...p}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" /></I>
);
export const IFilePlus = (p: P) => (
  <I {...p}>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M12 18v-6" /><path d="M9 15h6" />
  </I>
);
export const IKeyboard = (p: P) => (
  <I {...p}>
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01" /><path d="M9 13h6" />
  </I>
);
export const IX = (p: P) => (
  <I {...p}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></I>
);
export const IZoomIn = (p: P) => (
  <I {...p}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /><path d="M11 8v6" /><path d="M8 11h6" /></I>
);
export const IZoomOut = (p: P) => (
  <I {...p}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /><path d="M8 11h6" /></I>
);
export const IMaximize = (p: P) => (
  <I {...p}>
    <path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" />
    <path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" />
  </I>
);
export const ICheck = (p: P) => (
  <I {...p}><path d="M20 6 9 17l-5-5" /></I>
);
export const ISpark = (p: P) => (
  <I {...p}><path d="M12 2.5c.55 4.2 1.9 6.55 9.5 9.5-7.6 2.95-8.95 5.3-9.5 9.5-.55-4.2-1.9-6.55-9.5-9.5 7.6-2.95 8.95-5.3 9.5-9.5Z" /></I>
);
export const IGrid = (p: P) => (
  <I {...p}>
    <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
  </I>
);
export const IExternal = (p: P) => (
  <I {...p}>
    <path d="M15 3h6v6" /><path d="M10 14 21 3" />
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </I>
);
export const ISliders = (p: P) => (
  <I {...p}>
    <path d="M4 21v-7" /><path d="M4 10V3" /><path d="M12 21v-9" /><path d="M12 8V3" />
    <path d="M20 21v-5" /><path d="M20 12V3" /><path d="M1 14h6" /><path d="M9 8h6" /><path d="M17 16h6" />
  </I>
);
export const ILayers = (p: P) => (
  <I {...p}>
    <path d="m12 2 8.5 4.72L12 11.5 3.5 6.72Z" />
    <path d="m3.5 11.5 8.5 4.72 8.5-4.72" /><path d="m3.5 16.28 8.5 4.72 8.5-4.72" />
  </I>
);

export const TOOL_ICONS: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  pen: IPen,
  pencil: IPencil,
  marker: IMarker,
  water: IDroplet,
  airbrush: ISpray,
  eraser: IEraser,
  line: ILine,
  fill: IBucket,
  picker: IPipette,
  pan: IHand,
};

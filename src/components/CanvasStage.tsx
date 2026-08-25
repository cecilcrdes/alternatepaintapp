import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { MutableRefObject } from 'react';
import type { EngineState, Sample, StageHandle, ToolId } from '../lib/types';
import { BRUSHES } from '../lib/types';
import { compositeDoc, makeCheckerPattern } from '../lib/engine';
import { clamp } from '../lib/color';
import { cursorBus } from '../lib/bus';

interface Props {
  engineRef: MutableRefObject<EngineState>;
  docRev: number;
  tool: ToolId;
  brushSize: number;
  spaceDown: boolean;
  canvasShadow: boolean;
  pixelGrid: boolean;
  onDown(s: Sample): void;
  onMove(s: Sample): void;
  onUp(s: Sample): void;
  onZoomAt(factor: number, cx: number, cy: number): void;
  onPanBy(dx: number, dy: number): void;
  onFitSync(zoom: number): void;
}

const CanvasStage = forwardRef<StageHandle, Props>(function CanvasStage(
  { engineRef, docRev, tool, brushSize, spaceDown, canvasShadow, pixelGrid, onDown, onMove, onUp, onZoomAt, onPanBy, onFitSync },
  ref,
) {
  const boxRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const checkerRef = useRef<CanvasPattern | null>(null);
  const dragRef = useRef<{ lx: number; ly: number } | null>(null);
  // multi-toque (mobile): pinça = zoom, deslocamento do ponto médio = pan
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{ d: number; mx: number; my: number } | null>(null);
  const firstTwo = (): [{ x: number; y: number }, { x: number; y: number }] => {
    const it = pointersRef.current.values();
    return [it.next().value!, it.next().value!];
  };
  // o loop rAF captura o primeiro `draw`, então lemos as preferências por ref
  const viewPropsRef = useRef({ canvasShadow, pixelGrid });
  viewPropsRef.current = { canvasShadow, pixelGrid };

  useEffect(() => {
    engineRef.current.dirty = true;
  }, [canvasShadow, pixelGrid, engineRef]);

  const draw = () => {
    const cv = cvRef.current;
    const box = boxRef.current;
    if (!cv || !box) return;
    const eng = engineRef.current;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = box.clientWidth;
    const H = box.clientHeight;
    if (W < 4 || H < 4) return;
    const bw = Math.round(W * dpr);
    const bh = Math.round(H * dpr);
    if (cv.width !== bw || cv.height !== bh) {
      cv.width = bw;
      cv.height = bh;
    }
    const ctx = cv.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#131211';
    ctx.fillRect(0, 0, W, H);

    compositeDoc(eng.flat, eng.doc, eng.layers, eng.stroke);

    const { zoom, pan, doc } = eng;
    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);
    if (!checkerRef.current) checkerRef.current = makeCheckerPattern(ctx);
    if (checkerRef.current) {
      ctx.fillStyle = checkerRef.current;
      ctx.fillRect(0, 0, doc.w, doc.h);
    }
    const vp = viewPropsRef.current;
    ctx.save();
    if (vp.canvasShadow) {
      const zc = Math.max(zoom, 0.2);
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 26 / zc;
      ctx.shadowOffsetY = 10 / zc;
    }
    ctx.drawImage(eng.flat, 0, 0);
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1 / zoom;
    ctx.strokeRect(0, 0, doc.w, doc.h);

    // grade de pixels em zoom alto (uma única passada de caminho)
    if (vp.pixelGrid && zoom >= 6 && doc.w + doc.h <= 6000) {
      ctx.beginPath();
      for (let x = 1; x < doc.w; x++) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, doc.h);
      }
      for (let y = 1; y < doc.h; y++) {
        ctx.moveTo(0, y);
        ctx.lineTo(doc.w, y);
      }
      ctx.strokeStyle = 'rgba(20,18,16,0.14)';
      ctx.lineWidth = 1 / zoom;
      ctx.stroke();
    }
    ctx.restore();
  };

  const fit = () => {
    const box = boxRef.current;
    if (!box) return;
    const eng = engineRef.current;
    const pad = 88;
    const z = clamp(Math.min((box.clientWidth - pad) / eng.doc.w, (box.clientHeight - pad) / eng.doc.h), 0.02, 8);
    eng.zoom = z;
    eng.pan = {
      x: (box.clientWidth - eng.doc.w * z) / 2,
      y: (box.clientHeight - eng.doc.h * z) / 2,
    };
    eng.dirty = true;
    onFitSync(z);
  };

  useImperativeHandle(ref, () => ({
    redraw: () => {
      engineRef.current.dirty = true;
    },
    fit,
    viewSize: () => ({
      w: boxRef.current?.clientWidth ?? 800,
      h: boxRef.current?.clientHeight ?? 600,
    }),
  }), []);

  // loop de pintura (só redesenha quando marcado "dirty")
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const eng = engineRef.current;
      if (eng.dirty) {
        eng.dirty = false;
        draw();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // reenquadra ao trocar de documento (e na montagem)
  useEffect(() => {
    const id = requestAnimationFrame(fit);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docRev]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(() => {
      engineRef.current.dirty = true;
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [engineRef]);

  // roda do mouse: Ctrl = zoom no cursor · roda simples/Shift = rolar a tela
  const cbRef = useRef({ onZoomAt, onPanBy });
  cbRef.current = { onZoomAt, onPanBy };
  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = cv.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      if (e.ctrlKey || e.metaKey || e.altKey) {
        cbRef.current.onZoomAt(Math.exp(-e.deltaY * (e.ctrlKey || e.metaKey ? 0.0016 : 0.004)), cx, cy);
      } else {
        let dx = e.deltaX;
        let dy = e.deltaY;
        if (e.shiftKey && !dx) {
          dx = dy;
          dy = 0;
        }
        cbRef.current.onPanBy(-dx, -dy);
      }
    };
    cv.addEventListener('wheel', onWheel, { passive: false });
    return () => cv.removeEventListener('wheel', onWheel);
  }, []);

  const toDoc = (sx: number, sy: number) => {
    const { zoom, pan } = engineRef.current;
    return { x: (sx - pan.x) / zoom, y: (sy - pan.y) / zoom };
  };
  const sampleFrom = (ev: PointerEvent): Sample => {
    const rect = cvRef.current!.getBoundingClientRect();
    const p = toDoc(ev.clientX - rect.left, ev.clientY - rect.top);
    return {
      x: p.x,
      y: p.y,
      pressure: ev.pressure ?? 0,
      tiltX: ev.tiltX ?? 0,
      tiltY: ev.tiltY ?? 0,
      pointerType: ev.pointerType ?? 'mouse',
    };
  };
  const insideDoc = (p: { x: number; y: number }) => {
    const { doc } = engineRef.current;
    return p.x >= 0 && p.y >= 0 && p.x <= doc.w && p.y <= doc.h;
  };

  const updateRing = (sx: number, sy: number, forceHide = false) => {
    const ring = ringRef.current;
    if (!ring) return;
    const show = BRUSHES[tool].brushy && !spaceDown && !forceHide;
    const d = Math.max(4, brushSize * engineRef.current.zoom);
    ring.style.opacity = show ? '1' : '0';
    ring.style.left = `${sx}px`;
    ring.style.top = `${sy}px`;
    ring.style.width = `${d}px`;
    ring.style.height = `${d}px`;
  };

  const cursor =
    spaceDown || tool === 'pan' ? 'grab'
    : tool === 'picker' ? 'copy'
    : tool === 'fill' ? 'crosshair'
    : 'none';

  return (
    <div ref={boxRef} className="dotgrid relative min-h-0 flex-1 touch-none overflow-hidden bg-ink-950">
      <canvas
        ref={cvRef}
        className="absolute inset-0 h-full w-full touch-none select-none"
        style={{ cursor }}
        onContextMenu={(e) => e.preventDefault()}
        onMouseDown={(e) => {
          if (e.button === 1) e.preventDefault(); // evita o autoscroll do botão do meio
        }}
        onPointerDown={(e) => {
          if (e.button === 2) return;
          cvRef.current!.setPointerCapture(e.pointerId);
          pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointersRef.current.size === 2) {
            // segundo dedo na tela: encerra o traço em curso e entra em modo pinça
            onUp(sampleFrom(e.nativeEvent));
            dragRef.current = null;
            const [a, b] = firstTwo();
            const rect = cvRef.current!.getBoundingClientRect();
            pinchRef.current = {
              d: Math.hypot(a.x - b.x, a.y - b.y),
              mx: (a.x + b.x) / 2 - rect.left,
              my: (a.y + b.y) / 2 - rect.top,
            };
            return;
          }
          if (spaceDown || tool === 'pan' || e.button === 1) {
            dragRef.current = { lx: e.clientX, ly: e.clientY };
            return;
          }
          onDown(sampleFrom(e.nativeEvent));
        }}
        onPointerMove={(e) => {
          const ptrs = pointersRef.current;
          if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pinchRef.current && ptrs.size >= 2) {
            const [a, b] = firstTwo();
            const rect = cvRef.current!.getBoundingClientRect();
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            const mx = (a.x + b.x) / 2 - rect.left;
            const my = (a.y + b.y) / 2 - rect.top;
            const prev = pinchRef.current;
            if (prev.d > 1) onZoomAt(d / prev.d, mx, my);
            onPanBy(mx - prev.mx, my - prev.my);
            pinchRef.current = { d, mx, my };
            updateRing(mx, my, true);
            return;
          }
          // Canetas de alta taxa (S Pen, mesas 240Hz+) entregam várias amostras
          // por frame via coalesced events — consumimos todas para preservar
          // cada detalhe do traço em vez de só a última amostra.
          const native = e.nativeEvent;
          let evs: PointerEvent[] = [];
          if (typeof native.getCoalescedEvents === 'function') {
            try {
              evs = native.getCoalescedEvents();
            } catch {
              evs = [];
            }
          }
          const list = evs.length ? evs : [native];
          for (const ev of list) {
            const rect = cvRef.current!.getBoundingClientRect();
            const sx = ev.clientX - rect.left;
            const sy = ev.clientY - rect.top;
            const p = toDoc(sx, sy);
            cursorBus.set(p.x, p.y, insideDoc(p), ev.pointerType ?? 'mouse', ev.pressure ?? 0);
            updateRing(sx, sy);
            if (dragRef.current) {
              onPanBy(ev.clientX - dragRef.current.lx, ev.clientY - dragRef.current.ly);
              dragRef.current = { lx: ev.clientX, ly: ev.clientY };
              continue;
            }
            onMove({
              x: p.x,
              y: p.y,
              pressure: ev.pressure ?? 0,
              tiltX: ev.tiltX ?? 0,
              tiltY: ev.tiltY ?? 0,
              pointerType: ev.pointerType ?? 'mouse',
            });
          }
        }}
        onPointerUp={(e) => {
          pointersRef.current.delete(e.pointerId);
          if (pointersRef.current.size < 2) pinchRef.current = null;
          if (dragRef.current) {
            dragRef.current = null;
            return;
          }
          onUp(sampleFrom(e.nativeEvent));
        }}
        onPointerCancel={(e) => {
          pointersRef.current.delete(e.pointerId);
          if (pointersRef.current.size < 2) pinchRef.current = null;
          dragRef.current = null;
        }}
        onPointerLeave={(e) => {
          pointersRef.current.delete(e.pointerId);
          if (pointersRef.current.size < 2) pinchRef.current = null;
          cursorBus.set(0, 0, false, '', 0);
          updateRing(0, 0, true);
        }}
      />
      <div
        ref={ringRef}
        className="pointer-events-none absolute z-10 rounded-full border-[1.5px] border-white opacity-0"
        style={{
          mixBlendMode: 'difference',
          transform: 'translate(-50%, -50%)',
          borderStyle: tool === 'eraser' ? 'dashed' : 'solid',
          transition: 'opacity 0.12s ease',
        }}
      >
        <span className="absolute left-1/2 top-1/2 h-[2px] w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
      </div>
      <div className="stage-vignette pointer-events-none absolute inset-0" />
    </div>
  );
});

export default CanvasStage;

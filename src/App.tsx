import { useEffect, useMemo, useRef, useState } from 'react';
import CanvasStage from './components/CanvasStage';
import TopBar from './components/TopBar';
import ToolRail from './components/ToolRail';
import OptionsBar from './components/OptionsBar';
import ColorPanel from './components/ColorPanel';
import LayersPanel from './components/LayersPanel';
import TexturesPanel from './components/TexturesPanel';
import SettingsPanel from './components/SettingsPanel';
import StatusBar from './components/StatusBar';
import { ApkModal, KeysModal, NewFileModal } from './components/Modals';
import type { DocMeta, EngineState, Layer, Prefs, PressureMode, Sample, ShapeId, StageHandle, ToolId } from './lib/types';
import { BRUSHES, DEFAULT_PREFS } from './lib/types';
import { clamp, isHex, rgbToHex } from './lib/color';
import { buildStroke, compositeDoc, downloadDataUrl, floodFill, layerThumb, makeCanvas, uid } from './lib/engine';
import type { StrokePoint, StrokeTexture } from './lib/engine';
import { getTextureTile } from './lib/textures';
import { IDroplet, IGrid, ILayers, ISliders, IX } from './components/Icon';
import ToolDock from './components/ToolDock';

/* ------------------------------------------------------------------ */

interface StrokeState {
  canvas: HTMLCanvasElement;
  erase: boolean;
  kind: 'free' | 'line';
  layerId: string;
  before: ImageData;
  seed: number;
  points: StrokePoint[];
  raw: { x: number; y: number; t: number }[];
  lastSmooth: { x: number; y: number; t: number } | null;
  vel: number;
  pointerType: string; // 'pen' | 'mouse' | 'touch'
  pSm: number;         // pressão de hardware suavizada (0..1)
  tilt: number;        // inclinação suavizada (0..1)
}

interface HistoryEntry {
  layerId: string;
  before: ImageData;
  after: ImageData;
}

interface ToastItem {
  id: number;
  msg: string;
}

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DEFAULT_RECENT = [
  '#201f24', '#5b5650', '#c8c2b4', '#ffffff',
  '#e5674f', '#ef9f2e', '#f7d154', '#7cb85c',
  '#3fb5a8', '#4f8fe0', '#8f6fe8', '#e86fa4',
];

function makeLayer(name: string, w: number, h: number): Layer {
  return { id: uid(), name, visible: true, opacity: 1, blend: 'source-over', canvas: makeCanvas(w, h), thumb: '' };
}

// Alguns navegadores devolvem null após muitos contextos de canvas criados;
// um contexto "morto" evita corromper o documento em sessões longas.
function layerCtx(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  try {
    return canvas.getContext('2d');
  } catch {
    return null;
  }
}

function createEngine(doc: DocMeta): EngineState {
  return { doc, layers: [], zoom: 0.5, pan: { x: 80, y: 60 }, flat: makeCanvas(doc.w, doc.h), stroke: null, dirty: true };
}

const PREFS_KEY = 'traco:prefs:v1';
const RECENT_KEY = 'traco:recent:v1';

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) };
  } catch { /* prefs corrompidas — usa padrão */ }
  return DEFAULT_PREFS;
}

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (raw) {
      const arr = JSON.parse(raw) as unknown;
      if (Array.isArray(arr)) {
        const valid = arr.filter((x): x is string => typeof x === 'string' && isHex(x));
        if (valid.length) return valid.slice(0, 12);
      }
    }
  } catch { /* recentes inválidas — usa padrão */ }
  return DEFAULT_RECENT;
}

/* ------------------------------------------------------------------ */

export default function App() {
  /* ---------- estado do documento ---------- */
  const [doc, setDoc] = useState<DocMeta>({ w: 1280, h: 800, bg: '#ffffff' });
  const [layers, setLayers] = useState<Layer[]>(() => [makeLayer('Camada 1', 1280, 800)]);
  const [activeId, setActiveId] = useState<string>(() => '');
  const [docRev, setDocRev] = useState(0);

  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [tool, setTool] = useState<ToolId>('pen');
  const [color, setColor] = useState('#201f24');
  const [recent, setRecent] = useState<string[]>(loadRecent);
  const [size, setSize] = useState(12);
  const [opacity, setOpacity] = useState(100);
  const [stab, setStab] = useState(() => prefs.defStab);
  const [pressureMode, setPressureMode] = useState<PressureMode>(() => prefs.defPressure);
  const [shape, setShape] = useState<ShapeId>('round');
  const [shapeAngle, setShapeAngle] = useState(45);
  const [shapeAspect, setShapeAspect] = useState(40);
  const [tolerance, setTolerance] = useState(32);

  const [zoom, setZoom] = useState(0.5);
  const [spaceDown, setSpaceDown] = useState(false);
  const [stroking, setStroking] = useState(false);
  const [modal, setModal] = useState<null | 'new' | 'keys' | 'apk'>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [histVersion, setHistVersion] = useState(0);
  const [sideTab, setSideTab] = useState<'cor' | 'camadas' | 'texturas' | 'ajustes'>('cor');
  const [panelOpen, setPanelOpen] = useState(false);
  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const installEvtRef = useRef<BeforeInstallPromptEvent | null>(null);
  installEvtRef.current = installEvt;

  const stageRef = useRef<StageHandle>(null);
  const engineRef = useRef<EngineState>(undefined as unknown as EngineState);
  if (!engineRef.current) {
    engineRef.current = createEngine({ w: 1280, h: 800, bg: '#ffffff' });
  }
  const strokeRef = useRef<StrokeState | null>(null);
  const undoRef = useRef<HistoryEntry[]>([]);
  const redoRef = useRef<HistoryEntry[]>([]);
  const altToolRef = useRef<ToolId | null>(null);
  const toastSeq = useRef(0);
  const penToastRef = useRef(false);
  const mouseToastRef = useRef(false);
  const prefsRef = useRef(prefs); prefsRef.current = prefs;

  // refs espelho para handlers estáveis
  const toolRef = useRef(tool); toolRef.current = tool;
  const colorRef = useRef(color); colorRef.current = color;
  const sizeRef = useRef(size); sizeRef.current = size;
  const opacityRef = useRef(opacity); opacityRef.current = opacity;
  const stabRef = useRef(stab); stabRef.current = stab;
  const pressureModeRef = useRef(pressureMode); pressureModeRef.current = pressureMode;
  const shapeRef = useRef(shape); shapeRef.current = shape;
  const shapeAngleRef = useRef(shapeAngle); shapeAngleRef.current = shapeAngle;
  const shapeAspectRef = useRef(shapeAspect); shapeAspectRef.current = shapeAspect;
  const toleranceRef = useRef(tolerance); toleranceRef.current = tolerance;
  const activeIdRef = useRef(activeId); activeIdRef.current = activeId;
  const layersRef = useRef(layers); layersRef.current = layers;
  const docRef = useRef(doc); docRef.current = doc;
  const modalRef = useRef(modal); modalRef.current = modal;

  // seleciona a primeira camada na montagem
  useEffect(() => {
    if (!activeId && layers.length) setActiveId(layers[0].id);
  }, [activeId, layers]);

  // sincroniza o motor com o estado
  useEffect(() => {
    const e = engineRef.current;
    e.layers = layers;
    e.doc = doc;
    e.zoom = zoom;
    e.dirty = true;
  }, [layers, doc, zoom]);

  const historyCap = useMemo(() => clamp(Math.floor(150e6 / (doc.w * doc.h * 8)), 4, 30), [doc]);

  /* ---------- utilidades ---------- */
  const toast = (msg: string, ttl = 2600) => {
    const id = ++toastSeq.current;
    setToasts((t) => [...t.slice(-3), { id, msg }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ttl);
  };

  const pushRecent = (c: string) =>
    setRecent((r) => [c, ...r.filter((x) => x !== c)].slice(0, 12));

  /* ---------- preferências persistidas ---------- */
  useEffect(() => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* armazenamento indisponível */ }
  }, [prefs]);
  useEffect(() => {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch { /* armazenamento indisponível */ }
  }, [recent]);

  const patchPrefs = (patch: Partial<Prefs>) => {
    setPrefs((p) => ({ ...p, ...patch }));
    if (patch.defStab !== undefined) setStab(patch.defStab);
    if (patch.defPressure !== undefined) setPressureMode(patch.defPressure);
  };
  const resetPrefs = () => {
    setPrefs(DEFAULT_PREFS);
    setStab(DEFAULT_PREFS.defStab);
    setPressureMode(DEFAULT_PREFS.defPressure);
    toast('Preferências restauradas.');
  };
  const clearRecent = () => {
    setRecent(DEFAULT_RECENT);
    toast('Cores recentes limpas.');
  };

  const refreshThumb = (id: string) =>
    setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, thumb: layerThumb(l.canvas) } : l)));

  const bump = () => setHistVersion((v) => v + 1);

  const pushHistory = (entry: HistoryEntry) => {
    undoRef.current.push(entry);
    if (undoRef.current.length > historyCap) undoRef.current.shift();
    redoRef.current = [];
    bump();
  };

  /* ---------- motor de traço ---------- */
  const rebuildStroke = () => {
    const s = strokeRef.current;
    if (!s) return;
    const ctx = s.canvas.getContext('2d')!;
    ctx.clearRect(0, 0, s.canvas.width, s.canvas.height);
    const t = toolRef.current;
    const pf = prefsRef.current;
    let tex: StrokeTexture | undefined;
    if (pf.textureId !== 'none') {
      const tile = getTextureTile(pf.textureId);
      if (tile) {
        tex = {
          tile,
          intensity: clamp(pf.textureIntensity, 0, 100) / 100,
          scale: clamp(pf.textureScale, 50, 250) / 100,
        };
      }
    }
    buildStroke(
      ctx, s.points, BRUSHES[t],
      t === 'eraser' ? '#000000' : colorRef.current,
      sizeRef.current, s.seed,
      {
        shape: shapeRef.current,
        angle: (shapeAngleRef.current * Math.PI) / 180,
        aspect: shapeAspectRef.current / 100,
      },
      tex,
    );
    engineRef.current.dirty = true;
  };

  const handleDown = (smp: Sample) => {
    const t = toolRef.current;
    const d = docRef.current;
    if (t === 'picker') { pickAt(smp); return; }
    if (t === 'fill') { fillAt(smp); return; }
    if (t === 'pan') return;

    if (smp.pointerType === 'pen' && !penToastRef.current) {
      penToastRef.current = true;
      toast('Caneta detectada — pressão real ativada no traço.');
    }
    if (smp.pointerType === 'mouse' && !mouseToastRef.current) {
      mouseToastRef.current = true;
      toast('Pintura com mouse ativa — a velocidade do gesto simula a pressão.', 3600);
    }

    const layer = layersRef.current.find((l) => l.id === activeIdRef.current);
    if (!layer) return;
    if (!layer.visible) { toast('A camada ativa está oculta — reative o olho para pintar.'); return; }

    const lctx = layerCtx(layer.canvas);
    if (!lctx) { toast('O navegador ficou sem contextos de canvas — recarregue a página.'); return; }
    const sc = makeCanvas(d.w, d.h);
    const before = lctx.getImageData(0, 0, d.w, d.h);
    strokeRef.current = {
      canvas: sc,
      erase: t === 'eraser',
      kind: t === 'line' ? 'line' : 'free',
      layerId: layer.id,
      before,
      seed: (Math.random() * 1e9) | 0,
      points: [{ x: smp.x, y: smp.y, w: 1 }],
      raw: [{ x: smp.x, y: smp.y, t: performance.now() }],
      lastSmooth: null,
      vel: 0,
      pointerType: smp.pointerType,
      pSm: smp.pressure,
      tilt: 0,
    };
    engineRef.current.stroke = { canvas: sc, erase: t === 'eraser', opacity: opacityRef.current / 100 };
    rebuildStroke();
    setStroking(true);
  };

  const handleMove = (smp: Sample) => {
    const s = strokeRef.current;
    if (!s) return;

    if (s.kind === 'line') {
      s.points = [s.points[0], { x: smp.x, y: smp.y, w: 1 }];
      rebuildStroke();
      return;
    }

    const now = performance.now();
    s.raw.push({ x: smp.x, y: smp.y, t: now });

    // estabilizador: média dos últimos K pontos crus
    // (com "suavizar mouse" ativo, mouse/toque ganham janela maior)
    const pf = prefsRef.current;
    const extra = pf.mouseSmooth && s.pointerType !== 'pen' ? 4 : 0;
    const K = Math.max(1, stabRef.current + 1 + extra);
    const win = s.raw.slice(-K);
    let sx = 0, sy = 0;
    for (const p of win) { sx += p.x; sy += p.y; }
    sx /= win.length;
    sy /= win.length;

    const prev = s.lastSmooth ?? { x: sx, y: sy, t: now };
    const dist = Math.hypot(sx - prev.x, sy - prev.y);
    if (dist < 0.35) return;

    const t = toolRef.current;
    const dt = Math.max(1, now - prev.t);
    s.vel = s.vel * 0.72 + ((dist / dt) * 1000) * 0.28;

    // pressão de hardware (S Pen, mesas Wacom/Huion…) suavizada no tempo,
    // para o traço não "pular" entre amostras de força
    if (s.pointerType === 'pen') s.pSm = s.pSm * 0.55 + smp.pressure * 0.45;
    else s.pSm = smp.pressure;

    let w = 1;
    const mode = pressureModeRef.current;
    const minW = clamp(pf.minStroke, 10, 100) / 100;
    if (t !== 'eraser' && mode !== 'fixed') {
      const isPen = s.pointerType === 'pen';
      const useHardware = isPen && (mode === 'auto' || mode === 'pen');
      if (useHardware) {
        // curva quase linear com piso, para o traço nunca sumir de leve
        w = minW + (1 - minW) * s.pSm;
      } else if (mode === 'auto' || mode === 'velocity') {
        // simulação pela velocidade do gesto (mouse / toque)
        const tn = clamp((s.vel - 60) / 840, 0, 1);
        w = 1 - tn * (1 - minW);
      } else {
        // modo "caneta" sem caneta: usa a pressão bruta reportada
        w = minW + (1 - minW) * s.pSm;
      }
    }

    // inclinação da caneta alarga o traço (lápis / bico texturizado)
    const tiltMag = Math.min(1, Math.hypot(smp.tiltX, smp.tiltY) / 70);
    if (tiltMag > 0.07 && (t === 'pencil' || shapeRef.current === 'textured')) {
      s.tilt = s.tilt * 0.7 + tiltMag * 0.3;
      w *= 1 + s.tilt * 0.85;
    }

    s.lastSmooth = { x: sx, y: sy, t: now };
    s.points.push({ x: sx, y: sy, w });
    rebuildStroke();
  };

  const handleUp = () => {
    const s = strokeRef.current;
    if (!s) return;
    strokeRef.current = null;
    engineRef.current.stroke = null;
    setStroking(false);

    const layer = layersRef.current.find((l) => l.id === s.layerId);
    const lctx = layer ? layerCtx(layer.canvas) : null;
    if (layer && lctx) {
      lctx.save();
      lctx.globalAlpha = opacityRef.current / 100;
      if (s.erase) lctx.globalCompositeOperation = 'destination-out';
      lctx.drawImage(s.canvas, 0, 0);
      lctx.restore();
      const after = lctx.getImageData(0, 0, layer.canvas.width, layer.canvas.height);
      pushHistory({ layerId: layer.id, before: s.before, after });
      refreshThumb(layer.id);
      if (!s.erase) pushRecent(colorRef.current);
    }
    engineRef.current.dirty = true;
  };

  // aerógrafo continua borrifando com a mão parada
  useEffect(() => {
    if (!stroking || toolRef.current !== 'airbrush') return;
    const id = window.setInterval(() => {
      const s = strokeRef.current;
      if (!s || s.kind !== 'free') return;
      const last = s.points[s.points.length - 1];
      const jx = last.x + (Math.random() - 0.5) * sizeRef.current * 0.18;
      const jy = last.y + (Math.random() - 0.5) * sizeRef.current * 0.18;
      s.points.push({ x: jx, y: jy, w: last.w });
      s.raw.push({ x: jx, y: jy, t: performance.now() });
      rebuildStroke();
    }, 34);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stroking]);

  /* ---------- conta-gotas e balde ---------- */
  const pickAt = (pt: Sample) => {
    const e = engineRef.current;
    const x = Math.floor(pt.x);
    const y = Math.floor(pt.y);
    if (x < 0 || y < 0 || x >= e.doc.w || y >= e.doc.h) return;
    compositeDoc(e.flat, e.doc, layersRef.current, null);
    const px = e.flat.getContext('2d')!.getImageData(x, y, 1, 1).data;
    if (px[3] === 0) { toast('Área transparente — nada para capturar.'); return; }
    const hex = rgbToHex(px[0], px[1], px[2]);
    setColor(hex);
    pushRecent(hex);
  };

  const fillAt = (pt: Sample) => {
    const layer = layersRef.current.find((l) => l.id === activeIdRef.current);
    if (!layer) return;
    if (!layer.visible) { toast('A camada ativa está oculta.'); return; }
    const lctx = layerCtx(layer.canvas);
    if (!lctx) return;
    const before = lctx.getImageData(0, 0, layer.canvas.width, layer.canvas.height);
    const changed = floodFill(layer.canvas, pt.x, pt.y, colorRef.current, toleranceRef.current);
    if (!changed) return;
    const after = lctx.getImageData(0, 0, layer.canvas.width, layer.canvas.height);
    pushHistory({ layerId: layer.id, before, after });
    refreshThumb(layer.id);
    pushRecent(colorRef.current);
    engineRef.current.dirty = true;
  };

  /* ---------- histórico ---------- */
  const undo = () => {
    if (strokeRef.current) return; // traço em andamento — ignora
    const entry = undoRef.current.pop();
    if (!entry) return;
    const layer = layersRef.current.find((l) => l.id === entry.layerId);
    if (!layer) { toast('A camada desse passo não existe mais.'); bump(); return; }
    layerCtx(layer.canvas)?.putImageData(entry.before, 0, 0);
    redoRef.current.push(entry);
    refreshThumb(layer.id);
    engineRef.current.dirty = true;
    bump();
  };

  const redo = () => {
    const entry = redoRef.current.pop();
    if (!entry) return;
    const layer = layersRef.current.find((l) => l.id === entry.layerId);
    if (!layer) { toast('A camada desse passo não existe mais.'); bump(); return; }
    layerCtx(layer.canvas)?.putImageData(entry.after, 0, 0);
    undoRef.current.push(entry);
    refreshThumb(layer.id);
    engineRef.current.dirty = true;
    bump();
  };

  /* ---------- camadas ---------- */
  const addLayer = () => {
    if (layers.length >= 24) { toast('Limite de 24 camadas atingido.'); return; }
    const d = docRef.current;
    const nl = makeLayer(`Camada ${layers.length + 1}`, d.w, d.h);
    const idx = layers.findIndex((l) => l.id === activeId) + 1;
    const next = [...layers];
    next.splice(idx, 0, nl);
    setLayers(next);
    setActiveId(nl.id);
    toast(`“${nl.name}” criada acima da ativa.`);
  };

  const duplicateLayer = () => {
    const src = layers.find((l) => l.id === activeId);
    if (!src) return;
    const nl = makeLayer(`${src.name} cópia`, src.canvas.width, src.canvas.height);
    nl.canvas.getContext('2d')!.drawImage(src.canvas, 0, 0);
    nl.opacity = src.opacity;
    nl.blend = src.blend;
    nl.visible = src.visible;
    nl.thumb = layerThumb(nl.canvas);
    const idx = layers.findIndex((l) => l.id === src.id) + 1;
    const next = [...layers];
    next.splice(idx, 0, nl);
    setLayers(next);
    setActiveId(nl.id);
  };

  const deleteLayer = () => {
    if (layers.length <= 1) return;
    const idx = layers.findIndex((l) => l.id === activeId);
    const next = layers.filter((l) => l.id !== activeId);
    setLayers(next);
    setActiveId(next[Math.min(Math.max(idx, 0), next.length - 1)].id);
  };

  const moveLayer = (id: string, dir: -1 | 1) => {
    const idx = layers.findIndex((l) => l.id === id);
    const to = idx + dir;
    if (idx < 0 || to < 0 || to >= layers.length) return;
    const next = [...layers];
    [next[idx], next[to]] = [next[to], next[idx]];
    setLayers(next);
  };

  const mergeDown = () => {
    const idx = layers.findIndex((l) => l.id === activeId);
    if (idx <= 0) return;
    const top = layers[idx];
    const bottom = layers[idx - 1];
    const bctx = layerCtx(bottom.canvas);
    if (!bctx) { toast('Sem contexto de canvas disponível para mesclar.'); return; }
    bctx.save();
    bctx.globalAlpha = top.opacity;
    bctx.globalCompositeOperation = (top.blend as GlobalCompositeOperation) || 'source-over';
    bctx.drawImage(top.canvas, 0, 0);
    bctx.restore();
    setLayers(layers.filter((l) => l.id !== top.id));
    setActiveId(bottom.id);
    refreshThumb(bottom.id);
    toast(`“${top.name}” mesclada em “${bottom.name}”.`);
  };

  const patchLayer = (id: string, patch: Partial<Layer>) =>
    setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  /* ---------- zoom / navegação ---------- */
  const zoomAt = (target: number, cx: number, cy: number) => {
    const e = engineRef.current;
    const z = clamp(target, 0.02, 16);
    const docX = (cx - e.pan.x) / e.zoom;
    const docY = (cy - e.pan.y) / e.zoom;
    e.pan.x = cx - docX * z;
    e.pan.y = cy - docY * z;
    e.zoom = z;
    e.dirty = true;
    setZoom(z);
  };

  const zoomStep = (f: number) => {
    const v = stageRef.current?.viewSize() ?? { w: 800, h: 600 };
    zoomAt(engineRef.current.zoom * f, v.w / 2, v.h / 2);
  };

  /* ---------- arquivo ---------- */
  const exportImage = (fmt: 'png' | 'jpeg') => {
    const d = docRef.current;
    const c = makeCanvas(d.w, d.h);
    const dd: DocMeta = fmt === 'jpeg' && d.bg === 'transparent' ? { ...d, bg: '#ffffff' } : d;
    compositeDoc(c, dd, layersRef.current, null);
    const n = new Date();
    const p2 = (x: number) => String(x).padStart(2, '0');
    const name = `traco-${n.getFullYear()}${p2(n.getMonth() + 1)}${p2(n.getDate())}-${p2(n.getHours())}${p2(n.getMinutes())}`;
    const q = clamp(prefsRef.current.jpegQuality, 50, 100) / 100;
    downloadDataUrl(c.toDataURL(fmt === 'png' ? 'image/png' : 'image/jpeg', q), `${name}.${fmt === 'png' ? 'png' : 'jpg'}`);
    toast(fmt === 'png' ? 'PNG exportado — confira seus downloads.' : `JPG exportado com fundo branco (${Math.round(q * 100)}% de qualidade).`);
  };

  const createDoc = ({ w, h, bg }: { w: number; h: number; bg: string }) => {
    const nl = makeLayer('Camada 1', w, h);
    const nd: DocMeta = { w, h, bg };
    strokeRef.current = null;
    engineRef.current.stroke = null;
    setStroking(false);
    setDoc(nd);
    setLayers([nl]);
    setActiveId(nl.id);
    undoRef.current = [];
    redoRef.current = [];
    bump();
    const e = engineRef.current;
    e.doc = nd;
    e.layers = [nl];
    e.flat = makeCanvas(w, h);
    e.dirty = true;
    setDocRev((r) => r + 1);
    setModal(null);
    toast(`Tela ${w} × ${h} criada. Bom traço!`);
  };

  /* ---------- teclado ---------- */
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    const inField = !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);

    if (e.key === 'Escape') { setModal(null); setPanelOpen(false); return; }
    if (inField) return;
    if (modalRef.current) return; // com modal aberto, só o Escape age

    if (e.code === 'Space') { setSpaceDown(true); e.preventDefault(); return; }
    if (e.key === 'Alt') {
      e.preventDefault();
      if (altToolRef.current === null && toolRef.current !== 'picker') {
        altToolRef.current = toolRef.current;
        setTool('picker');
      }
      return;
    }

    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (k === 'y') { e.preventDefault(); redo(); return; }
      if (k === 's') { e.preventDefault(); exportImage(prefsRef.current.exportFormat); return; }
      if (k === '0') { e.preventDefault(); stageRef.current?.fit(); return; }
      if (k === '1') { e.preventDefault(); const v = stageRef.current?.viewSize() ?? { w: 800, h: 600 }; zoomAt(1, v.w / 2, v.h / 2); return; }
      if (k === '=' || k === '+') { e.preventDefault(); zoomStep(1.25); return; }
      if (k === '-') { e.preventDefault(); zoomStep(1 / 1.25); return; }
      return;
    }

    if (k === '[') { setSize((s) => clamp(s - (s > 20 ? 4 : 2), 1, 200)); return; }
    if (k === ']') { setSize((s) => clamp(s + (s >= 20 ? 4 : 2), 1, 200)); return; }
    if (k === '?') { setModal('keys'); return; }

    const byKey = Object.values(BRUSHES).find((b) => b.hotkey.toLowerCase() === k);
    if (byKey) setTool(byKey.id);
  };

  const keyUpRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyUpRef.current = (e: KeyboardEvent) => {
    if (e.code === 'Space') setSpaceDown(false);
    if (e.key === 'Alt' && altToolRef.current !== null) {
      setTool(altToolRef.current);
      altToolRef.current = null;
    }
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => keyRef.current(e);
    const up = (e: KeyboardEvent) => keyUpRef.current(e);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Se a janela perde o foco com Alt (conta-gotas) ou Espaço (pan) segurados,
  // o keyup nunca chega — destrava os estados para não voltar "preso" do Alt+Tab
  useEffect(() => {
    const onBlur = () => {
      if (altToolRef.current !== null) {
        setTool(altToolRef.current);
        altToolRef.current = null;
      }
      setSpaceDown(false);
      setPanelOpen(false);
    };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, []);

  // iOS Safari: bloqueia o zoom de página por gesto nativo —
  // o zoom do app é feito com a pinça sobre a tela de pintura
  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();
    const opts = { passive: false };
    document.addEventListener('gesturestart', prevent, opts);
    document.addEventListener('gesturechange', prevent, opts);
    document.addEventListener('gestureend', prevent, opts);
    return () => {
      document.removeEventListener('gesturestart', prevent);
      document.removeEventListener('gesturechange', prevent);
      document.removeEventListener('gestureend', prevent);
    };
  }, []);

  // boas-vindas (mensagem adaptada ao tipo de ponteiro)
  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const id = window.setTimeout(
      () =>
        toast(
          coarse
            ? 'Bem-vindo ao Traço! Um dedo pinta · pinça dá zoom · dois dedos movem a tela.'
            : 'Bem-vindo ao Traço! Arraste para pintar · Ctrl+roda dá zoom · Espaço move a tela.',
          5200,
        ),
      500,
    );
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // instalação como app (PWA → APK via TWA): captura o prompt nativo do navegador
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallEvt(null);
      toast('App instalado! Abra-o pela tela inicial — funciona até offline.', 4200);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const requestInstall = async () => {
    const evt = installEvtRef.current;
    if (!evt) {
      toast('Use o menu do navegador: "Adicionar à tela inicial" ou "Instalar app".');
      return;
    }
    await evt.prompt();
    const choice = await evt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallEvt(null);
      toast('Instalação iniciada — acompanhe na tela inicial.');
    }
  };

  /* ---------- render ---------- */
  const spec = BRUSHES[tool];

  return (
    <div className="flex h-full flex-col overflow-hidden bg-ink-950 font-ui text-ink-100">
      <TopBar
        doc={doc}
        zoom={zoom}
        canUndo={undoRef.current.length > 0}
        canRedo={redoRef.current.length > 0}
        canInstall={installEvt !== null}
        onInstall={requestInstall}
        onNew={() => setModal('new')}
        onUndo={undo}
        onRedo={redo}
        onZoomIn={() => zoomStep(1.25)}
        onZoomOut={() => zoomStep(1 / 1.25)}
        onFit={() => stageRef.current?.fit()}
        onActual={() => {
          const v = stageRef.current?.viewSize() ?? { w: 800, h: 600 };
          zoomAt(1, v.w / 2, v.h / 2);
        }}
        onExport={exportImage}
        onKeys={() => setModal('keys')}
      />

      <div className="flex min-h-0 flex-1">
        <ToolRail tool={tool} brushSize={size} onTool={setTool} />

        <main className="flex min-w-0 flex-1 flex-col">
          <OptionsBar
            tool={tool}
            size={size}
            opacity={opacity}
            stab={stab}
            pressureMode={pressureMode}
            tolerance={tolerance}
            color={color}
            shape={shape}
            shapeAngle={shapeAngle}
            shapeAspect={shapeAspect}
            onSize={setSize}
            onOpacity={setOpacity}
            onStab={setStab}
            onPressureMode={setPressureMode}
            onTolerance={setTolerance}
            onShape={setShape}
            onShapeAngle={setShapeAngle}
            onShapeAspect={setShapeAspect}
          />
          <CanvasStage
            ref={stageRef}
            engineRef={engineRef}
            docRev={docRev}
            tool={tool}
            brushSize={size}
            spaceDown={spaceDown}
            canvasShadow={prefs.canvasShadow}
            pixelGrid={prefs.pixelGrid}
            onDown={handleDown}
            onMove={handleMove}
            onUp={handleUp}
            onZoomAt={(f, cx, cy) => zoomAt(engineRef.current.zoom * f, cx, cy)}
            onPanBy={(dx, dy) => {
              const e = engineRef.current;
              e.pan.x += dx;
              e.pan.y += dy;
              e.dirty = true;
            }}
            onFitSync={setZoom}
          />
        </main>

        {/* backdrop do drawer (mobile) */}
        {panelOpen && (
          <button
            type="button"
            aria-label="Fechar painel"
            onClick={() => setPanelOpen(false)}
            className="fixed inset-0 z-40 cursor-default bg-black/55 backdrop-blur-[1.5px] md:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 right-0 z-50 flex w-[min(320px,88vw)] flex-col border-l border-ink-800 bg-ink-900 shadow-[-18px_0_60px_rgba(0,0,0,0.55)] transition-transform duration-200 ease-out md:static md:z-auto md:w-[276px] md:shrink-0 md:translate-x-0 md:shadow-none ${
            panelOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* cabeçalho do drawer (mobile) */}
          <div className="flex shrink-0 items-center justify-between border-b border-ink-800 px-3 py-2 md:hidden">
            <span className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-ink-300">Painel</span>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Fechar painel"
              className="grid h-8 w-8 place-items-center rounded-md text-ink-400 transition-all hover:bg-ink-750 hover:text-ink-100 active:scale-90"
            >
              <IX size={16} />
            </button>
          </div>

          {/* abas do painel lateral */}
          <div className="flex shrink-0 border-b border-ink-800">
            {([
              { id: 'cor', label: 'Cor', Icon: IDroplet },
              { id: 'camadas', label: 'Camadas', Icon: ILayers },
              { id: 'texturas', label: 'Texturas', Icon: IGrid },
              { id: 'ajustes', label: 'Ajustes', Icon: ISliders },
            ] as const).map(({ id, label, Icon }) => {
              const active = sideTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSideTab(id)}
                  aria-pressed={active}
                  className={`relative flex flex-1 flex-col items-center gap-0.5 pb-2 pt-2.5 transition-colors duration-150 ${
                    active ? 'text-ember-300' : 'text-ink-500 hover:bg-ink-850 hover:text-ink-200'
                  }`}
                >
                  <Icon size={14} />
                  <span className="text-[9px] font-bold uppercase tracking-[0.08em]">{label}</span>
                  <span
                    className={`absolute inset-x-2 bottom-0 h-[2px] rounded-t bg-ember-500 transition-transform duration-200 ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="min-h-0 flex-1 overflow-hidden">
            {sideTab === 'cor' && (
              <div className="tz-scroll h-full overflow-y-auto">
                <ColorPanel color={color} recent={recent} onChange={setColor} />
              </div>
            )}
            {sideTab === 'camadas' && (
              <LayersPanel
                layers={layers}
                activeId={activeId}
                onSelect={setActiveId}
                onAdd={addLayer}
                onDuplicate={duplicateLayer}
                onDelete={deleteLayer}
                onMove={moveLayer}
                onMergeDown={mergeDown}
                onToggleVis={(id) => patchLayer(id, { visible: !layers.find((l) => l.id === id)?.visible })}
                onOpacity={(id, v) => patchLayer(id, { opacity: v })}
                onBlend={(id, v) => patchLayer(id, { blend: v })}
                onRename={(id, name) => patchLayer(id, { name })}
              />
            )}
            {sideTab === 'texturas' && (
              <div className="tz-scroll h-full overflow-y-auto">
                <TexturesPanel
                  textureId={prefs.textureId}
                  scale={prefs.textureScale}
                  intensity={prefs.textureIntensity}
                  color={color}
                  brushSize={size}
                  onTexture={(id) => patchPrefs({ textureId: id })}
                  onScale={(v) => patchPrefs({ textureScale: v })}
                  onIntensity={(v) => patchPrefs({ textureIntensity: v })}
                />
              </div>
            )}
            {sideTab === 'ajustes' && (
              <div className="tz-scroll h-full overflow-y-auto">
                <SettingsPanel
                  prefs={prefs}
                  onPatch={patchPrefs}
                  onReset={resetPrefs}
                  onClearRecent={clearRecent}
                  onOpenApk={() => setModal('apk')}
                />
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* dock de ferramentas (mobile) */}
      <ToolDock tool={tool} brushSize={size} onTool={setTool} />

      {/* botão flutuante do painel (mobile) */}
      {!panelOpen && (
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          aria-label="Abrir painel de cor, camadas, texturas e ajustes"
          className="fixed bottom-[calc(4.9rem+env(safe-area-inset-bottom))] right-3 z-30 grid h-12 w-12 place-items-center rounded-full bg-ember-500 text-ink-950 shadow-[0_6px_22px_rgba(239,159,46,0.45)] transition-all duration-150 hover:bg-ember-400 active:scale-90 md:hidden"
        >
          <ILayers size={20} />
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-ink-950 px-1 font-mono text-[8.5px] font-semibold text-ember-300 shadow">
            {layers.length}
          </span>
        </button>
      )}

      <div className="hidden md:block">
        <StatusBar
          zoom={zoom}
          toolLabel={spec.label}
          brushSize={size}
          brushy={spec.brushy}
          showTips={prefs.showTips}
          onOpenKeys={() => setModal('keys')}
        />
      </div>

      {modal === 'new' && <NewFileModal onClose={() => setModal(null)} onCreate={createDoc} />}
      {modal === 'keys' && <KeysModal onClose={() => setModal(null)} />}
      {modal === 'apk' && <ApkModal onClose={() => setModal(null)} />}

      {/* toasts */}
      <div className="pointer-events-none fixed bottom-[calc(5.4rem+env(safe-area-inset-bottom))] right-3 z-[60] flex max-w-[86vw] flex-col items-end gap-2 md:bottom-10 md:right-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="anim-toast flex items-center gap-2.5 rounded-lg border border-ink-600 bg-ink-800/95 px-3.5 py-2.5 text-xs text-ink-100 shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ember-400" />
            {t.msg}
          </div>
        ))}
      </div>

      {/* mantém o TS ciente das versões de histórico */}
      <span className="hidden">{histVersion}</span>
    </div>
  );
}

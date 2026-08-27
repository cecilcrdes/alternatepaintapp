export type ToolId =
  | 'pen' | 'pencil' | 'marker' | 'water' | 'airbrush'
  | 'eraser' | 'line' | 'fill' | 'picker' | 'pan';

export interface BrushSpec {
  id: ToolId;
  label: string;
  hotkey: string;
  brushy: boolean;
  dab?: boolean;
  dabAlpha?: number;
  rim?: boolean;
  shapable?: boolean; // aceita formatos de bico (chato, caligráfico…)
  defaultSize: number;
}

export const BRUSHES: Record<ToolId, BrushSpec> = {
  pen:      { id: 'pen',      label: 'Caneta',     hotkey: 'B', brushy: true,  shapable: true, defaultSize: 10 },
  pencil:   { id: 'pencil',   label: 'Lápis',      hotkey: 'L', brushy: true,  defaultSize: 8 },
  marker:   { id: 'marker',   label: 'Marcador',   hotkey: 'M', brushy: true,  shapable: true, defaultSize: 22 },
  water:    { id: 'water',    label: 'Aquarela',   hotkey: 'A', brushy: true,  dab: true, dabAlpha: 0.22, rim: true, defaultSize: 30 },
  airbrush: { id: 'airbrush', label: 'Aerógrafo',  hotkey: 'S', brushy: true,  dab: true, dabAlpha: 0.085, defaultSize: 44 },
  eraser:   { id: 'eraser',   label: 'Borracha',   hotkey: 'E', brushy: true,  shapable: true, defaultSize: 26 },
  line:     { id: 'line',     label: 'Reta',       hotkey: 'R', brushy: true,  defaultSize: 6 },
  fill:     { id: 'fill',     label: 'Balde',      hotkey: 'G', brushy: false, defaultSize: 0 },
  picker:   { id: 'picker',   label: 'Conta-gotas', hotkey: 'I', brushy: false, defaultSize: 0 },
  pan:      { id: 'pan',      label: 'Mover tela', hotkey: 'H', brushy: false, defaultSize: 0 },
};

export const TOOL_ORDER: ToolId[] = [
  'pen', 'pencil', 'marker', 'water', 'airbrush', 'eraser', 'line', 'fill', 'picker', 'pan',
];

/* ---------- amostra de ponteiro (mesa digitalizadora / S Pen / mouse / toque) ---------- */
export interface Sample {
  x: number;         // coordenada no documento
  y: number;
  pressure: number;  // 0..1 reportado pelo dispositivo
  tiltX: number;     // inclinação em graus (-90..90)
  tiltY: number;
  pointerType: string; // 'pen' | 'mouse' | 'touch'
}

/* ---------- formatos de bico ---------- */
export type ShapeId = 'round' | 'flat' | 'square' | 'calligraphy' | 'textured';

export interface ShapeSpec {
  id: ShapeId;
  label: string;
  hint: string;
  hasAngle: boolean;
  hasAspect: boolean;
}

export const SHAPES: ShapeSpec[] = [
  { id: 'round',       label: 'Redondo',     hint: 'Traço vetorial suave, espessura uniforme na seção.', hasAngle: false, hasAspect: false },
  { id: 'flat',        label: 'Chato',       hint: 'Bico elíptico que acompanha a direção do gesto.', hasAngle: true, hasAspect: true },
  { id: 'square',      label: 'Quadrado',    hint: 'Bico quadrado que gira com o traço — cantos marcados.', hasAngle: true, hasAspect: false },
  { id: 'calligraphy', label: 'Caligráfico', hint: 'Pena fixa em ângulo constante, como lettering com bico chanfrado.', hasAngle: true, hasAspect: true },
  { id: 'textured',    label: 'Texturizado', hint: 'Grão de papel seco, com falhas naturais de pigmento.', hasAngle: false, hasAspect: false },
];

export interface ShapeCfg {
  shape: ShapeId;
  angle: number;  // radianos
  aspect: number; // 0..1 (estreiteza do bico)
}

/* ---------- modos de sensibilidade à pressão ---------- */
export type PressureMode = 'auto' | 'pen' | 'velocity' | 'fixed';

export const PRESSURE_MODES: { id: PressureMode; label: string; hint: string }[] = [
  { id: 'auto',     label: 'Auto',    hint: 'Pressão real da caneta quando detectada (S Pen, Wacom, Huion…); simulação por velocidade no mouse.' },
  { id: 'pen',      label: 'Caneta',  hint: 'Usa sempre a pressão reportada pelo dispositivo.' },
  { id: 'velocity', label: 'Velocid.', hint: 'Simula a pressão pela velocidade do gesto — ideal para mouse.' },
  { id: 'fixed',    label: 'Fixa',    hint: 'Espessura constante, sem variação.' },
];

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;   // 0..1
  blend: string;     // GlobalCompositeOperation
  canvas: HTMLCanvasElement;
  thumb: string;     // dataURL
}

export interface DocMeta {
  w: number;
  h: number;
  bg: string; // 'transparent' ou hex
}

export interface StrokeOverlay {
  canvas: HTMLCanvasElement;
  erase: boolean;
  opacity: number;
}

export interface EngineState {
  doc: DocMeta;
  layers: Layer[];
  zoom: number;
  pan: { x: number; y: number };
  flat: HTMLCanvasElement;
  stroke: StrokeOverlay | null;
  dirty: boolean;
}

export interface StageHandle {
  redraw(): void;
  fit(): void;
  viewSize(): { w: number; h: number };
}

export interface Prefs {
  defStab: number;            // estabilizador padrão ao abrir o app
  defPressure: PressureMode;  // modo de pressão padrão
  mouseSmooth: boolean;       // suavização extra para traços de mouse/toque
  minStroke: number;          // largura mínima (% do tamanho) na pressão por velocidade
  textureId: string;          // 'none' ou id da textura ativa
  textureScale: number;       // 50..250 (%)
  textureIntensity: number;   // 0..100 (%)
  canvasShadow: boolean;      // sombra projetada da tela
  pixelGrid: boolean;         // grade de pixels em zoom alto
  showTips: boolean;          // dicas rotativas na barra de status
  exportFormat: 'png' | 'jpeg';
  jpegQuality: number;        // 50..100
}

export const DEFAULT_PREFS: Prefs = {
  defStab: 7,
  defPressure: 'auto',
  mouseSmooth: true,
  minStroke: 18,
  textureId: 'none',
  textureScale: 100,
  textureIntensity: 65,
  canvasShadow: true,
  pixelGrid: true,
  showTips: true,
  exportFormat: 'png',
  jpegQuality: 92,
};

export const BLEND_MODES: { id: string; label: string }[] = [
  { id: 'source-over', label: 'Normal' },
  { id: 'multiply',    label: 'Multiplicar' },
  { id: 'screen',      label: 'Tela' },
  { id: 'lighten',     label: 'Clarear' },
  { id: 'overlay',     label: 'Sobrepor' },
  { id: 'soft-light',  label: 'Luz suave' },
];

export interface CanvasPreset { label: string; w: number; h: number; }

export const PRESETS: CanvasPreset[] = [
  { label: 'Rascunho',       w: 1280, h: 800 },
  { label: 'Quadrado',       w: 1024, h: 1024 },
  { label: 'Tira de HQ',     w: 2000, h: 1000 },
  { label: 'Pôster A4',      w: 1748, h: 2480 },
  { label: 'Story vertical', w: 1080, h: 1920 },
];

export const SHORTCUTS: { group: string; items: { keys: string[]; label: string }[] }[] = [
  {
    group: 'Ferramentas',
    items: [
      { keys: ['B'], label: 'Caneta' },
      { keys: ['L'], label: 'Lápis' },
      { keys: ['M'], label: 'Marcador' },
      { keys: ['A'], label: 'Aquarela' },
      { keys: ['S'], label: 'Aerógrafo' },
      { keys: ['E'], label: 'Borracha' },
      { keys: ['R'], label: 'Reta' },
      { keys: ['G'], label: 'Balde de tinta' },
      { keys: ['I'], label: 'Conta-gotas' },
      { keys: ['H'], label: 'Mover tela' },
      { keys: ['Alt'], label: 'Conta-gotas temporário (segure)' },
    ],
  },
  {
    group: 'Edição',
    items: [
      { keys: ['[', ']'], label: 'Diminuir / aumentar pincel' },
      { keys: ['Ctrl', 'Z'], label: 'Desfazer' },
      { keys: ['Ctrl', 'Shift', 'Z'], label: 'Refazer' },
      { keys: ['Ctrl', 'S'], label: 'Exportar PNG' },
    ],
  },
  {
    group: 'Navegação',
    items: [
      { keys: ['Espaço', 'arrastar'], label: 'Mover a tela' },
      { keys: ['Ctrl', 'roda'], label: 'Zoom no cursor' },
      { keys: ['Ctrl', '0'], label: 'Ajustar à janela' },
      { keys: ['Ctrl', '1'], label: 'Zoom 100%' },
      { keys: ['Ctrl', '+', '−'], label: 'Zoom passo a passo' },
    ],
  },
];

export const TIPS: string[] = [
  'Segure Espaço e arraste para navegar pela tela.',
  'Ctrl + roda do mouse dá zoom direto no cursor.',
  'Estabilizador alto deixa linhas longas bem firmes.',
  'Use [ e ] para ajustar o tamanho do pincel sem sair do traço.',
  'Camadas em “Multiplicar” são ótimas para sombras.',
  'O aerógrafo continua soltando tinta com a mão parada.',
  'Aquarela acumula pigmento nas bordas, como papel molhado.',
  'Ctrl+S exporta sua arte em PNG na hora.',
  'Balde com tolerância alta alcança áreas irregulares.',
  'Ctrl+0 reenquadra a tela inteira num toque.',
  'Com S Pen ou mesa digitalizadora, a pressão real da caneta controla a espessura do traço.',
  'Incline a caneta para alargar o traço do lápis, como grafite de verdade.',
  'O formato Caligráfico mantém o bico em ângulo fixo — perfeito para lettering.',
  'O bico Chato acompanha a direção do gesto, como um pincel de cerdas achatadas.',
  'Dá para instalar o Traço na tela inicial — e no Android ele vira APK pelo PWABuilder.',
];

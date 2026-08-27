export interface CursorInfo {
  x: number;
  y: number;
  inside: boolean;
  pointer: string;   // 'pen' | 'mouse' | 'touch' | ''
  pressure: number;  // 0..1
}

// O snapshot é recriado a cada set() para que o useSyncExternalStore
// detecte a mudança (comparação por referência via Object.is).
let state: CursorInfo = { x: 0, y: 0, inside: false, pointer: '', pressure: 0 };
const listeners = new Set<() => void>();

export const cursorBus = {
  get(): CursorInfo {
    return state;
  },
  set(x: number, y: number, inside: boolean, pointer: string, pressure: number) {
    state = { x, y, inside, pointer, pressure };
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

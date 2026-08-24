export interface CursorInfo {
  x: number;
  y: number;
  inside: boolean;
  pointer: string;   // 'pen' | 'mouse' | 'touch' | ''
  pressure: number;  // 0..1
}

const state: CursorInfo = { x: 0, y: 0, inside: false, pointer: '', pressure: 0 };
const listeners = new Set<() => void>();

export const cursorBus = {
  get(): CursorInfo {
    return state;
  },
  set(x: number, y: number, inside: boolean, pointer: string, pressure: number) {
    state.x = x;
    state.y = y;
    state.inside = inside;
    state.pointer = pointer;
    state.pressure = pressure;
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export interface CursorInfo {
  x: number;
  y: number;
  inside: boolean;
}

let state: CursorInfo = { x: 0, y: 0, inside: false };
const listeners = new Set<() => void>();

export const cursorBus = {
  get(): CursorInfo {
    return state;
  },
  set(x: number, y: number, inside: boolean) {
    // novo objeto a cada atualização para o useSyncExternalStore perceber a mudança
    state = { x, y, inside };
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

/**
 * Stato condiviso dei controlli (fuori da React, così i frame non
 * provocano re-render): sguardo, tasti, pulsanti e cammino automatico.
 */
export interface WalkTarget {
  x: number;
  z: number;
  yaw: number | null;
  t: number;
}

export const input = {
  yaw: 0,
  pitch: 0,
  forward: false,
  back: false,
  turnLeft: false,
  turnRight: false,
  keys: new Set<string>(),
  target: null as WalkTarget | null,
};

export function resetInput() {
  input.yaw = 0;
  input.pitch = 0;
  input.forward = false;
  input.back = false;
  input.turnLeft = false;
  input.turnRight = false;
  input.keys.clear();
  input.target = null;
}

export function walkTo(x: number, z: number, yaw: number | null = null) {
  input.target = { x, z, yaw, t: 0 };
}

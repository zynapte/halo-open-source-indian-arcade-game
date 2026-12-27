export type V3 = [number, number, number];

export interface Face {
  value: number;
  normal: V3;
  u: V3;
  v: V3;
}

/** Opposite faces add to 7: 1/6 on z, 2/5 on x, 3/4 on y. */
export const FACES: Face[] = [
  { value: 1, normal: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { value: 6, normal: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
  { value: 2, normal: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { value: 5, normal: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { value: 3, normal: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { value: 4, normal: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
];

export const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

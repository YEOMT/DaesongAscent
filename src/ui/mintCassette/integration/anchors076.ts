import type { ActorID, Pose } from './mint'

// 256-unit actor coordinates, before the pivot and camera transforms.
// Preserve the common foot plane. Grip is the palm; second is an alternate
// gesture or scale pan, never an automatic second source of sound waves.
type Pair = [number, number]
type Anchors = { emit: Pair; hurt: Pair; grip?: Pair; second?: Pair; guard: Pair }
export const actors076 = {
  boy: {
    idle: { emit: [185, 191], hurt: [118.1, 121.38], grip: [147.8, 149.67], guard: [188, 121.38] },
    windup: { emit: [135.6, 135.6], hurt: [109.62, 114.22], grip: [78.51, 128.37], guard: [176, 114.22] },
    attack: { emit: [230.6, 108.7], hurt: [106.79, 128.72], grip: [177.49, 108.92], guard: [186, 128.72] },
    follow: { emit: [178.9, 205.4], hurt: [119.52, 137.56], grip: [137.9, 163.01], guard: [178, 137.56] },
    guard: { emit: [101, 192], hurt: [118.1, 124.92], grip: [79.92, 143.3], guard: [182, 122] },
    hurt: { emit: [144.8, 195.5], hurt: [122.34, 133.32], grip: [116.69, 163.01], guard: [185, 133.32] },
  },
  science: {
    idle: { emit: [92.39, 56.42], hurt: [133.7, 117.67], guard: [86, 117.67] },
    windup: { emit: [102, 103], hurt: [126.58, 137.61], guard: [72, 137.61] },
    attack: { emit: [62.47, 38.44], hurt: [137.97, 115.36], guard: [64, 115.36] },
    follow: { emit: [71, 109], hurt: [135.12, 133.7], guard: [63, 133.7] },
    guard: { emit: [154, 98], hurt: [125.15, 122.3], guard: [116, 122.3] },
    hurt: { emit: [139.4, 73.87], hurt: [125.15, 119.45], guard: [114, 119.45] },
  },
  ethics: {
    idle: { emit: [89.82, 88.96], hurt: [128, 121.48], guard: [86, 121.48] },
    windup: { emit: [70.03, 96.03], hurt: [120.93, 115.83], guard: [66, 115.83] },
    attack: { emit: [31.85, 79.07], hurt: [130.83, 117.24], guard: [47, 117.24] },
    follow: { emit: [112, 98], hurt: [132.24, 127.14], guard: [112, 127.14] },
    guard: { emit: [111.03, 91.79], hurt: [126.59, 117.24], guard: [110, 117.24] },
    hurt: { emit: [122.34, 81.89], hurt: [128, 124.31], guard: [118, 124.31] },
  },
  social: {
    idle: { emit: [110.94, 111.95], hurt: [129.42, 123.32], second: [141, 112], guard: [95, 123.32] },
    windup: { emit: [51.24, 113.37], hurt: [136.53, 127.58], second: [85, 104], guard: [53, 127.58] },
    attack: { emit: [51.24, 65.48], hurt: [132.26, 112.39], second: [82.51, 65.48], guard: [53, 112.39] },
    follow: { emit: [95.31, 111.06], hurt: [128, 118.17], second: [123, 112], guard: [87, 118.17] },
    guard: { emit: [119.47, 107.77], hurt: [130.84, 121.99], second: [154, 96], guard: [109, 121.99] },
    hurt: { emit: [128, 117.81], hurt: [136.53, 122.08], second: [160, 111], guard: [100, 122.08] },
  },
  technology: {
    idle: { emit: [98.51, 64.65], hurt: [130.81, 112.39], guard: [92, 112.39] },
    windup: { emit: [143.44, 32.36], hurt: [119.58, 106.78], guard: [78, 106.78] },
    attack: { emit: [35.33, 204.01], hurt: [126.6, 119.76], guard: [76, 119.76] },
    follow: { emit: [56.39, 205.32], hurt: [133.62, 125.29], guard: [78, 125.29] },
    guard: { emit: [74.64, 67.72], hurt: [129.4, 121.08], guard: [70, 121.08] },
    hurt: { emit: [158.89, 167.06], hurt: [116.77, 113.71], guard: [90, 113.71] },
  },
  vice: {
    idle: { emit: [121, 107], hurt: [132.22, 117.85], guard: [100, 117.85] },
    windup: { emit: [102.67, 70.44], hurt: [125.19, 115.47], guard: [92, 115.47] },
    attack: { emit: [110.5, 68.2], hurt: [132.22, 116.44], second: [36.53, 74.22], guard: [41, 116.44] },
    follow: { emit: [110, 102], hurt: [129.41, 116.44], guard: [99, 116.44] },
    guard: { emit: [136, 94], hurt: [128, 115.47], guard: [52, 115.47] },
    hurt: { emit: [118.15, 85.48], hurt: [125.19, 116.44], guard: [100, 116.44] },
  },
  principal: {
    idle: { emit: [86.13, 152.69], hurt: [126.6, 116.4], guard: [87, 116.4] },
    windup: { emit: [104.28, 64.77], hurt: [128, 115.01], guard: [89, 115.01] },
    attack: { emit: [107.3, 61.9], hurt: [130.79, 116.4], second: [69.4, 85.7], guard: [77, 116.4] },
    follow: { emit: [105.67, 62.94], hurt: [129.4, 115.97], second: [76.7, 115.7], guard: [84, 115.97] },
    guard: { emit: [91.72, 90.85], hurt: [128, 115.97], guard: [91, 115.97] },
    hurt: { emit: [94.51, 68.96], hurt: [132.19, 120.59], guard: [83, 120.59] },
  },
} satisfies Partial<Record<ActorID, Record<Pose, Anchors>>>
export type Actor076 = keyof typeof actors076
export function has076(id: string): id is Actor076 {
  return Object.hasOwn(actors076, id)
}
export function anchor076(id: ActorID, pose: Pose): Anchors | undefined {
  return has076(id) ? actors076[id][pose] : undefined
}

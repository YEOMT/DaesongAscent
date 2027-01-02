import { elitePose, isEliteVisual, type ActorID, type Pose } from './mint'
import marks from './rework7-anchors.json' with { type: 'json' }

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
    idle: { emit: [108, 108], hurt: [126, 97], guard: [88, 87], grip: [125, 114], second: [141, 108] },
    windup: { emit: [59, 106], hurt: [149, 97], guard: [86, 78], grip: [77, 62], second: [94, 101] },
    attack: {
      emit: [68.334, 61.878],
      hurt: [155, 94],
      guard: [100, 44],
      grip: [89, 27],
      second: [99.786, 61.415],
    },
    follow: { emit: [86, 106], hurt: [129, 96], guard: [103, 114], grip: [104, 109], second: [123, 104] },
    guard: { emit: [124, 103], hurt: [145, 96], guard: [83, 76], grip: [140, 102], second: [158, 98] },
    hurt: { emit: [97, 105], hurt: [132, 98], guard: [93, 115], grip: [116, 102], second: [138, 104] },
  },
  gradeHead: {
    idle: { emit: [110, 72], hurt: [125, 100], guard: [82, 96], grip: [97, 98] },
    windup: { emit: [64, 7], hurt: [125, 99], guard: [50, 62], grip: [68, 44] },
    attack: { emit: [24.904, 63.611], hurt: [154, 100], guard: [40, 81], grip: [65, 73] },
    follow: { emit: [42, 191], hurt: [132, 109], guard: [92, 124], grip: [78, 178] },
    guard: { emit: [105, 57], hurt: [128, 101], guard: [107, 72], grip: [104, 86] },
    hurt: { emit: [93, 71], hurt: [110, 96], guard: [73, 103], grip: [127, 88] },
  },
  senior: {
    idle: { emit: [102, 121], hurt: [130, 94], guard: [98, 105] },
    windup: { emit: [74, 120], hurt: [131, 121], guard: [87, 129] },
    attack: { emit: [36.691, 109.925], hurt: [113, 108], guard: [55, 121] },
    follow: { emit: [43, 214], hurt: [117, 124], guard: [70, 153] },
    guard: { emit: [94, 67], hurt: [131, 85], guard: [96, 74] },
    hurt: { emit: [66, 125], hurt: [108, 94], guard: [68, 101] },
  },
  hustler: {
    idle: { emit: [93, 65], hurt: [128, 107], guard: [94, 122], grip: [93, 109] },
    windup: { emit: [29, 138], hurt: [134, 105], guard: [74, 131], grip: [163, 102] },
    attack: { emit: [12.147, 131.112], hurt: [143, 124], guard: [84, 128], grip: [184, 131] },
    follow: { emit: [70, 211], hurt: [136, 101], guard: [97, 87], grip: [162, 139] },
    guard: { emit: [49, 46], hurt: [133, 102], guard: [92, 85], grip: [149, 128] },
    hurt: { emit: [56, 69], hurt: [121, 104], guard: [99, 100], grip: [116, 146] },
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
// Left page tip and left rope handle, in the same 256-unit plane as the shared rigs.
const mobileMarks: Record<'PRINT94' | 'ROPE94', Record<ReturnType<typeof elitePose>, Anchors>> = {
  PRINT94: {
    idle: { emit: [62, 206], hurt: [123, 172], guard: [70, 170] },
    attack: { emit: [42, 179], hurt: [124, 169], guard: [84, 169] },
    hurt: { emit: [55, 201], hurt: [124, 167], guard: [72, 167] },
  },
  ROPE94: {
    idle: { emit: [72, 117], hurt: [126, 116], guard: [86, 120] },
    attack: { emit: [62, 117], hurt: [127, 110], guard: [74, 114] },
    hurt: { emit: [54, 136], hurt: [124, 116], guard: [73, 126] },
  },
}
export function anchor076(id: ActorID, pose: Pose, encounter?: string): Anchors | undefined {
  if ((encounter === 'ROPE94' && id === 'senior') || (encounter === 'PRINT94' && id === 'textbook'))
    return mobileMarks[encounter][elitePose(pose)]
  if (id === 'technology' || id === 'music' || id === 'math') return marks[id][pose] as Anchors
  if (isEliteVisual(id, encounter)) {
    const bank = marks[id as keyof typeof marks]
    return bank[elitePose(pose)] as Anchors
  }
  return has076(id) ? actors076[id][pose] : undefined
}

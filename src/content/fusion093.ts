import pairs from '../data093/fusion093.json'
export const fusion093: Record<string, (typeof pairs)[number]> = Object.fromEntries(
  pairs.map((row) => [row.id, row]),
)

export type Ring = [number, number][]

/**
 * Reads the generated logo paths ("M x yL x y...Z"). The outline comes first and
 * any holes follow it.
 */
export function parseRings(path: string): Ring[] {
  return path
    .split('M')
    .filter(Boolean)
    .map((part) =>
      part
        .replace('Z', '')
        .split('L')
        .map((pair) => pair.trim().split(' ').map(Number) as [number, number]),
    )
}

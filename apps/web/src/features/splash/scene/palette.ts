/** Theme A colours as the numbers the graphics card needs (see app_colors.css). */
const rgb = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255) as [number, number, number]

export const BUTTER = rgb('#ffefb3')
export const MUTED = rgb('#c5d8ce')
export const LINE = rgb('#75958a')
export const GREEN = rgb('#013e37')
/** Deep green lifted slightly, for the unlit sides of the layers. */
export const SHADE = rgb('#0b4a41')

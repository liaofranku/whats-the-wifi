export const STYLES = [
  { id: 'cozy', label: 'Cozy' },
  { id: 'pixel', label: 'Pixel' },
  { id: '3d', label: '3D pixel' },
  { id: 'classic', label: 'Original' },
] as const
export type StyleId = (typeof STYLES)[number]['id']

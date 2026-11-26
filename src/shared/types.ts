export type VeilColor = 'black' | 'white'

export interface FuzzySettings {
  enabled: boolean
  opacity: number
  color: VeilColor
}

export const DEFAULT_SETTINGS: FuzzySettings = {
  enabled: false,
  opacity: 30,
  color: 'black',
}

export const MIN_OPACITY = 0
export const MAX_OPACITY = 100

export const STORAGE_KEY_ENABLED = 'fuzzy.enabled'
export const STORAGE_KEY_OPACITY = 'fuzzy.opacity'
export const STORAGE_KEY_COLOR = 'fuzzy.color'

export const VEIL_COLORS: Record<VeilColor, string> = {
  black: '#000000',
  white: '#ffffff',
}

export function clampOpacity(value: unknown): number {
  const num = Number(value)
  if (!Number.isFinite(num)) return DEFAULT_SETTINGS.opacity
  return Math.min(MAX_OPACITY, Math.max(MIN_OPACITY, Math.round(num)))
}

export function normalizeColor(value: unknown): VeilColor {
  return value === 'white' ? 'white' : 'black'
}

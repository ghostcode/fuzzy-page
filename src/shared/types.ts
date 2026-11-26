export type VeilColor = 'black' | 'white'

export interface FuzzySettings {
  enabled: boolean
  opacity: number
  color: VeilColor
}

export type SiteSettingsMap = Record<string, FuzzySettings>

export interface ResolvedSettings {
  settings: FuzzySettings
  hasOverride: boolean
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
export const STORAGE_KEY_SITES = 'fuzzy.sites'
export const STORAGE_KEY_VERSION = 'fuzzy.settingsVersion'
export const SETTINGS_VERSION = 1

export const STORAGE_KEYS = [
  STORAGE_KEY_ENABLED,
  STORAGE_KEY_OPACITY,
  STORAGE_KEY_COLOR,
  STORAGE_KEY_SITES,
]

export const VEIL_COLORS: Record<VeilColor, string> = {
  black: '#000000',
  white: '#ffffff',
}

export function clampOpacity(value: unknown, fallback = DEFAULT_SETTINGS.opacity): number {
  const num = Number(value)
  if (!Number.isFinite(num)) return fallback
  return Math.min(MAX_OPACITY, Math.max(MIN_OPACITY, Math.round(num)))
}

export function normalizeColor(value: unknown, fallback: VeilColor = 'black'): VeilColor {
  if (value === 'white' || value === 'black') return value
  return fallback
}

export function normalizeSettings(value: unknown, fallback: FuzzySettings): FuzzySettings {
  if (!value || typeof value !== 'object') return { ...fallback }
  const raw = value as Partial<FuzzySettings>
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : fallback.enabled,
    opacity: clampOpacity(raw.opacity, fallback.opacity),
    color: normalizeColor(raw.color, fallback.color),
  }
}

/** Site rule wins; otherwise fall back to the global defaults. */
export function resolveSettings(
  result: Record<string, unknown>,
  hostname: string,
): ResolvedSettings {
  const global = normalizeSettings(
    {
      enabled: result[STORAGE_KEY_ENABLED],
      opacity: result[STORAGE_KEY_OPACITY],
      color: result[STORAGE_KEY_COLOR],
    },
    DEFAULT_SETTINGS,
  )

  const rawSites = result[STORAGE_KEY_SITES]
  const sites = rawSites && typeof rawSites === 'object' ? (rawSites as Record<string, unknown>) : {}
  const siteValue = hostname ? sites[hostname] : undefined

  if (!siteValue) return { settings: global, hasOverride: false }
  return { settings: normalizeSettings(siteValue, global), hasOverride: true }
}

export function readSiteMap(value: unknown): SiteSettingsMap {
  if (!value || typeof value !== 'object') return {}
  return { ...(value as SiteSettingsMap) }
}

/**
 * One-time initialization. Older builds persisted an enabled veil, so every
 * site inherited it. This restores a clean, disabled-by-default state while
 * keeping any future per-site rules the user creates.
 */
export function ensureDefaults(done: () => void): void {
  chrome.storage.local.get([STORAGE_KEY_VERSION], (result) => {
    if (result[STORAGE_KEY_VERSION] === SETTINGS_VERSION) {
      done()
      return
    }

    chrome.storage.local.set(
      {
        [STORAGE_KEY_ENABLED]: DEFAULT_SETTINGS.enabled,
        [STORAGE_KEY_OPACITY]: DEFAULT_SETTINGS.opacity,
        [STORAGE_KEY_COLOR]: DEFAULT_SETTINGS.color,
        [STORAGE_KEY_SITES]: {},
        [STORAGE_KEY_VERSION]: SETTINGS_VERSION,
      },
      done,
    )
  })
}

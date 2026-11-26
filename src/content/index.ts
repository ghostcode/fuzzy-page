import {
  DEFAULT_SETTINGS,
  STORAGE_KEY_COLOR,
  STORAGE_KEY_ENABLED,
  STORAGE_KEY_OPACITY,
  VEIL_COLORS,
  clampOpacity,
  normalizeColor,
  type FuzzySettings,
} from '../shared/types'

const OVERLAY_ID = '__fuzzy_page_overlay__'

let settings: FuzzySettings = { ...DEFAULT_SETTINGS }

/**
 * A non-interactive veil above the document. Its color and opacity are
 * controlled from the popup; pointer-events:none keeps the page fully
 * clickable and scrollable underneath it.
 */
function ensureOverlay(): HTMLElement | null {
  const existing = document.getElementById(OVERLAY_ID)
  if (existing) return existing

  const host = document.documentElement
  if (!host) return null

  const overlay = document.createElement('div')
  overlay.id = OVERLAY_ID
  const style = overlay.style
  style.position = 'fixed'
  style.top = '0'
  style.right = '0'
  style.bottom = '0'
  style.left = '0'
  style.zIndex = '2147483647'
  style.pointerEvents = 'none'
  style.background = VEIL_COLORS[settings.color]
  style.opacity = '0'
  style.display = 'none'

  host.appendChild(overlay)
  return overlay
}

function render(): void {
  const overlay = ensureOverlay()
  if (!overlay) return

  const active = settings.enabled && settings.opacity > 0
  overlay.style.display = active ? 'block' : 'none'
  overlay.style.background = VEIL_COLORS[settings.color]
  overlay.style.opacity = active ? String(settings.opacity / 100) : '0'
}

function readStorage(): void {
  chrome.storage.local.get(
    [STORAGE_KEY_ENABLED, STORAGE_KEY_OPACITY, STORAGE_KEY_COLOR],
    (result) => {
      const storedEnabled = result[STORAGE_KEY_ENABLED]
      settings = {
        enabled: typeof storedEnabled === 'boolean' ? storedEnabled : DEFAULT_SETTINGS.enabled,
        opacity: clampOpacity(result[STORAGE_KEY_OPACITY]),
        color: normalizeColor(result[STORAGE_KEY_COLOR]),
      }
      render()
    },
  )
}

function start(): void {
  readStorage()

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return

    const enabledChange = changes[STORAGE_KEY_ENABLED]
    const opacityChange = changes[STORAGE_KEY_OPACITY]
    const colorChange = changes[STORAGE_KEY_COLOR]
    if (!enabledChange && !opacityChange && !colorChange) return

    if (enabledChange) settings.enabled = Boolean(enabledChange.newValue)
    if (opacityChange) settings.opacity = clampOpacity(opacityChange.newValue)
    if (colorChange) settings.color = normalizeColor(colorChange.newValue)
    render()
  })
}

if (document.documentElement) {
  start()
} else {
  document.addEventListener('DOMContentLoaded', start, { once: true })
}

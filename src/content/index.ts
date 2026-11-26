import {
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  VEIL_COLORS,
  ensureDefaults,
  resolveSettings,
  type FuzzySettings,
} from '../shared/types'

const OVERLAY_ID = '__fuzzy_page_overlay__'
const hostname = location.hostname

let settings: FuzzySettings = { ...DEFAULT_SETTINGS }
let readToken = 0

/**
 * A non-interactive veil above the document. Its color and opacity come from
 * the current site's own rule (or the global default); pointer-events:none
 * keeps the page fully clickable and scrollable underneath it.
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

function refresh(): void {
  // Slider drags fire many storage writes; only the newest read may render.
  const token = ++readToken
  chrome.storage.local.get(STORAGE_KEYS, (result) => {
    if (token !== readToken) return
    settings = resolveSettings(result, hostname).settings
    render()
  })
}

function start(): void {
  ensureDefaults(() => {
    refresh()

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local') return
      if (!STORAGE_KEYS.some((key) => key in changes)) return
      refresh()
    })
  })
}

if (document.documentElement) {
  start()
} else {
  document.addEventListener('DOMContentLoaded', start, { once: true })
}

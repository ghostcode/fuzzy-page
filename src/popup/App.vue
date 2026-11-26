<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  DEFAULT_SETTINGS,
  MAX_OPACITY,
  MIN_OPACITY,
  STORAGE_KEY_COLOR,
  STORAGE_KEY_ENABLED,
  STORAGE_KEY_OPACITY,
  VEIL_COLORS,
  clampOpacity,
  normalizeColor,
  type VeilColor,
} from '../shared/types'

const enabled = ref<boolean>(DEFAULT_SETTINGS.enabled)
const opacity = ref<number>(DEFAULT_SETTINGS.opacity)
const color = ref<VeilColor>(DEFAULT_SETTINGS.color)
const ready = ref(false)
const saved = ref(false)

const presets = [
  { label: '轻微', value: 10 },
  { label: '适中', value: 30 },
  { label: '重度', value: 60 },
  { label: '极强', value: 90 },
] as const

const colorOptions: { label: string; value: VeilColor }[] = [
  { label: '黑色', value: 'black' },
  { label: '白色', value: 'white' },
]

const fill = computed(() => ((opacity.value - MIN_OPACITY) / (MAX_OPACITY - MIN_OPACITY)) * 100)
const effectiveOpacity = computed(() => (enabled.value ? opacity.value : 0))
const veilBackground = computed(() => VEIL_COLORS[color.value])

const statusText = computed(() => {
  if (!enabled.value) return '当前页面清晰'
  if (opacity.value === 0) return '遮罩透明度为 0，等于未开启'
  return `${color.value === 'black' ? '黑色' : '白色'}遮罩 ${opacity.value}%`
})

let savedTimer: number | undefined

onMounted(() => {
  chrome.storage.local.get(
    [STORAGE_KEY_ENABLED, STORAGE_KEY_OPACITY, STORAGE_KEY_COLOR],
    (result) => {
      const storedEnabled = result[STORAGE_KEY_ENABLED]
      enabled.value = typeof storedEnabled === 'boolean' ? storedEnabled : DEFAULT_SETTINGS.enabled
      opacity.value = clampOpacity(result[STORAGE_KEY_OPACITY])
      color.value = normalizeColor(result[STORAGE_KEY_COLOR])
      ready.value = true
    },
  )
})

watch([enabled, opacity, color], () => {
  if (!ready.value) return

  chrome.storage.local.set({
    [STORAGE_KEY_ENABLED]: enabled.value,
    [STORAGE_KEY_OPACITY]: opacity.value,
    [STORAGE_KEY_COLOR]: color.value,
  })

  saved.value = true
  window.clearTimeout(savedTimer)
  savedTimer = window.setTimeout(() => {
    saved.value = false
  }, 1200)
})

function setOpacity(value: number): void {
  opacity.value = clampOpacity(value)
}
</script>

<template>
  <main class="popup">
    <header class="head">
      <div class="mark" aria-hidden="true"><span></span></div>
      <div class="head-text">
        <h1>Fuzzy Page</h1>
        <p>让页面柔和一点</p>
      </div>
      <span class="version">v1.0</span>
    </header>

    <section class="preview" :class="{ 'is-off': !enabled }" aria-label="遮罩效果预览">
      <div class="preview-art">
        <div class="pv-orb"></div>
        <div class="pv-lines">
          <i></i><i></i><i></i>
        </div>
        <span class="pv-word">Fuzzy Page</span>
        <div
          class="preview-veil"
          :style="{ background: veilBackground, opacity: effectiveOpacity / 100 }"
        ></div>
      </div>
      <span class="preview-badge">{{ effectiveOpacity }}%</span>
    </section>

    <section class="control">
      <div class="row">
        <div>
          <p class="label">启用遮罩</p>
          <p class="hint">{{ statusText }}</p>
        </div>
        <button
          class="switch"
          :class="{ on: enabled }"
          type="button"
          role="switch"
          :aria-checked="enabled"
          aria-label="启用遮罩"
          @click="enabled = !enabled"
        >
          <span></span>
        </button>
      </div>

      <div class="color-row">
        <span class="color-label">遮罩颜色</span>
        <div class="color-options" role="group" aria-label="遮罩颜色">
          <button
            v-for="option in colorOptions"
            :key="option.value"
            class="color-option"
            :class="{ active: color === option.value }"
            type="button"
            :aria-pressed="color === option.value"
            @click="color = option.value"
          >
            <i class="swatch" :class="`swatch-${option.value}`"></i>
            {{ option.label }}
          </button>
        </div>
      </div>

      <div class="slider-block" :class="{ disabled: !enabled }">
        <div class="slider-head">
          <label for="opacity-slider">遮罩透明度</label>
          <output for="opacity-slider">{{ opacity }}%</output>
        </div>
        <input
          id="opacity-slider"
          v-model.number="opacity"
          class="slider"
          type="range"
          :min="MIN_OPACITY"
          :max="MAX_OPACITY"
          step="1"
          :style="{ '--fill': `${fill}%` }"
          :disabled="!enabled"
        />
        <div class="ticks"><span>0%</span><span>50%</span><span>100%</span></div>
      </div>

      <div class="presets">
        <button
          v-for="preset in presets"
          :key="preset.value"
          class="chip"
          :class="{ active: opacity === preset.value }"
          type="button"
          :disabled="!enabled"
          :aria-pressed="opacity === preset.value"
          @click="setOpacity(preset.value)"
        >
          {{ preset.label }}
        </button>
      </div>
    </section>

    <footer class="foot">
      <span class="dot" :class="{ saved }"></span>
      <span>{{ saved ? '设置已保存' : '遮罩可穿透，页面仍可正常点击' }}</span>
    </footer>
  </main>
</template>

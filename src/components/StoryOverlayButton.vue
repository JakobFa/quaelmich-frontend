<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { getFestive500, type Festive500 } from '../api'
import {
  isFestive500Day,
  overlayFilename,
  renderOverlayBlob,
  shareOverlay,
  type OverlayData,
  type OverlayVariant,
} from '../plan/storyOverlay'

const props = defineProps<{
  data: OverlayData
  /** Tag der Radfahrt ("YYYY-MM-DD") für den Stand der Festive 500; fehlt bei anderen Sportarten */
  rideDay?: string
  /** Holt die Strecke erst beim Öffnen (Zusatzfahrten in der Liste), wenn sie nicht schon in data steht */
  loadRoute?: () => Promise<[number, number][] | null>
}>()

/** Beim Öffnen nachgeladen; ohne geht das Overlay auch */
const route = ref<[number, number][] | null>(null)
const festive500 = ref<Festive500 | null>(null)
const loadingExtras = ref(false)

const fullData = computed<OverlayData>(() => ({
  ...props.data,
  route: props.data.route ?? route.value ?? undefined,
  festive500: festive500.value ?? undefined,
}))

async function loadExtras() {
  const { rideDay, loadRoute } = props
  const wantsRoute = !!loadRoute && !props.data.route && !route.value
  const wantsFestive = !!rideDay && isFestive500Day(rideDay)
  if (!wantsRoute && !wantsFestive) return
  loadingExtras.value = true
  const [points, status] = await Promise.allSettled([
    wantsRoute ? loadRoute() : null,
    wantsFestive ? getFestive500(rideDay) : null,
  ])
  if (points.status === 'fulfilled' && points.value) route.value = points.value
  if (status.status === 'fulfilled') festive500.value = status.value
  loadingExtras.value = false
}

const open = ref(false)
/** Soll gegen Ist mit der gefahrenen Kurve, sobald die Fahrt ausgewertet ist, sonst das Profil des Trainings */
const variant = ref<OverlayVariant>(props.data.ride ? 'actual' : 'profile')
const busy = ref(false)
const error = ref('')
const message = ref('')
const previewUrl = ref('')
let blob: Blob | null = null

function revoke() {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = ''
}

async function show() {
  open.value = true
  variant.value = props.data.ride ? 'actual' : 'profile'
  await Promise.all([render(), loadExtras()])
}

// Auswertung und Route laden nach: bei offenem Dialog neu zeichnen, mit der Kurve gleich auf Soll & Ist wechseln
watch(fullData, async (data, before) => {
  if (!open.value) return
  if (!!data.ride !== !!before.ride) variant.value = data.ride ? 'actual' : 'profile'
  await render()
})

async function choose(next: OverlayVariant) {
  if (variant.value === next || busy.value) return
  variant.value = next
  await render()
}

/** Zählt die Zeichenvorgänge: nur der neueste zählt, ein langsamer älterer überschreibt ihn nicht */
let latestRender = 0

async function render() {
  const current = ++latestRender
  busy.value = true
  error.value = ''
  message.value = ''
  try {
    const rendered = await renderOverlayBlob(fullData.value, variant.value)
    if (current !== latestRender || !open.value) return
    blob = rendered
    revoke()
    previewUrl.value = URL.createObjectURL(blob)
  } catch {
    if (current === latestRender) error.value = 'Das Overlay konnte nicht erstellt werden.'
  } finally {
    if (current === latestRender) busy.value = false
  }
}

async function share() {
  if (!blob) return
  const result = await shareOverlay(blob, overlayFilename(props.data))
  message.value =
    result === 'downloaded'
      ? 'Gespeichert. In der Instagram-Story als Sticker über dein Foto legen.'
      : ''
}

function close() {
  open.value = false
  revoke()
  blob = null
}

onBeforeUnmount(revoke)
</script>

<template>
  <div class="story">
    <button type="button" class="open" @click="show">Story-Overlay</button>

    <div v-if="open" class="backdrop" @click.self="close">
      <div class="dialog reveal" role="dialog" aria-label="Story-Overlay">
        <p class="kicker">Instagram-Story</p>
        <div v-if="data.ride" class="variants" role="group" aria-label="Variante">
          <button
            type="button"
            :class="{ active: variant === 'actual' }"
            :aria-pressed="variant === 'actual'"
            @click="choose('actual')"
          >
            {{ data.ride?.unit === 'bpm' ? 'Mit Puls' : 'Mit Leistung' }}
          </button>
          <button
            type="button"
            :class="{ active: variant === 'profile' }"
            :aria-pressed="variant === 'profile'"
            @click="choose('profile')"
          >
            Nur Plan
          </button>
        </div>
        <p v-if="busy && !previewUrl" class="hint">Wird erstellt …</p>
        <p v-else-if="error" class="error" role="alert">{{ error }}</p>
        <div v-else class="preview" :aria-busy="busy">
          <img :src="previewUrl" alt="Vorschau des Overlays" />
        </div>
        <p class="hint">Durchsichtiges PNG: In der Story als Foto-Sticker über dein Bild legen.</p>
        <p v-if="loadingExtras" class="hint" role="status">Weitere Daten werden geladen …</p>
        <p v-if="message" class="message" role="status">{{ message }}</p>
        <div class="actions">
          <button
            type="button"
            class="primary"
            :disabled="busy || loadingExtras || !!error"
            @click="share"
          >
            Teilen / Speichern
          </button>
          <button type="button" class="secondary" @click="close">Schließen</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.open {
  font-family: var(--font-display);
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--color-ink);
  background: var(--color-lilac);
  border: 0;
  border-radius: var(--half-round);
  padding: 0.5rem 1.2rem 0.5rem 0.9rem;
  cursor: pointer;
}

.open:hover {
  background: var(--color-hot);
}

.backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: rgba(10, 11, 10, 0.8);
}

.dialog {
  width: min(26rem, 100%);
  max-height: 100%;
  overflow-y: auto;
  padding: 1.1rem;
  background: var(--color-panel);
  border: 1px solid var(--color-plum);
}

.variants {
  display: flex;
  gap: 0.4rem;
  margin: 0.5rem 0 0;
}

.variants button {
  flex: 1;
  font-family: var(--font-display);
  font-size: 0.9rem;
  font-weight: 700;
  padding: 0.45rem 0.5rem;
  cursor: pointer;
  color: var(--color-lilac);
  background: transparent;
  border: 1px solid var(--color-lilac);
  border-radius: var(--half-round);
}

.variants button.active {
  color: var(--color-ink);
  background: var(--color-lilac);
}

.preview {
  /* Schachbrett zeigt, dass der Hintergrund durchsichtig ist */
  background: repeating-conic-gradient(#3a423f 0% 25%, #2a312e 0% 50%) 50% / 24px 24px;
  aspect-ratio: 9 / 16;
  max-height: 60vh;
  margin: 0.6rem auto;
}

.preview img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.hint {
  margin: 0.4rem 0;
  font-size: 0.95rem;
  color: var(--color-text-muted);
}

.error {
  color: var(--color-hot);
}

.message {
  color: var(--color-lilac);
}

.actions {
  display: flex;
  gap: 0.6rem;
  margin-top: 0.8rem;
}

.primary,
.secondary {
  flex: 1;
  font-family: var(--font-display);
  font-size: 0.95rem;
  font-weight: 700;
  padding: 0.7rem 0.5rem;
  cursor: pointer;
  border: 1px solid var(--color-lilac);
  border-radius: var(--half-round);
}

.primary {
  background: var(--color-hot);
  color: var(--color-ink);
  border-color: var(--color-hot);
}

.primary:disabled {
  opacity: 0.5;
  cursor: default;
}

.secondary {
  background: transparent;
  color: var(--color-lilac);
}
</style>

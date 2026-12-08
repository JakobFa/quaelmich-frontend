<script setup lang="ts">
import { computed } from 'vue'

import type { AiAssessment, Progress } from '../api'
import { streakTile, type StatusTile, type Tone } from '../plan/status'
import TrendLine from './TrendLine.vue'

/**
 * Deine Werte als Fußzeile unter dem Tagesplakat, wie die Sponsorenzeile auf alten Tour-Plakaten.
 * Antippen klappt Verlauf und Vergleichswerte auf.
 */
const props = defineProps<{
  progress: Progress
  /** KI-Modus an: quaelmich passt den Plan nicht selbst an */
  aiMode?: boolean
  /** Einschätzung der KI (nur im KI-Modus); ist sie frisch, steht sie unter den Werten */
  aiAssessment?: AiAssessment | null
  /** Form, FTP, Schlaf, Erholung, von quaelmich gerechnet */
  tiles?: StatusTile[]
  /** Hinweis, wenn seit Tagen keine Schlafdaten mehr kommen */
  sleepNote?: string | null
}>()

/** Einschätzung der letzten 7 Tage: zu wenig, auf Kurs, zu viel */
const loadLabels = {
  TOO_LITTLE: {
    title: '▼ Etwas wenig',
    hint: 'Kein Drama – nicht nachholen, einfach normal weitermachen.',
  },
  ON_TRACK: { title: '✓ Auf Kurs', hint: 'Belastung passt gut.' },
  A_BIT_MUCH: {
    title: '▲ Etwas viel',
    hint: 'Mehr als zuletzt gewohnt – achte auf Schlaf und lockere Tage.',
  },
  TOO_MUCH: {
    title: '▲▲ Zu viel',
    hint: 'Deutlich mehr als sonst – gönn dir Erholung. quaelmich macht das nächste harte Training schon leichter.',
  },
  RESTING: { title: 'Ruhephase', hint: 'Gerade steht nichts an.' },
} as const
const load = computed(() => props.progress.load ?? null)

/** Kurze Einschätzung der KI zur Form – nur im KI-Modus, nur frisch, unter der Statuskarte */
const ai = computed(() =>
  props.aiMode && props.aiAssessment?.fresh && props.aiAssessment.note ? props.aiAssessment : null,
)

const streak = computed(() => streakTile(props.progress))

/** Im KI-Modus passt quaelmich nichts selbst an – der Satz dazu darf dann nicht dastehen */
const loadHint = computed(() => {
  const current = load.value
  // „Auf Kurs“ braucht keinen Satz dazu
  if (!current || current.status === 'ON_TRACK') return null
  if (props.aiMode && current.status === 'TOO_MUCH') {
    return 'Deutlich mehr als sonst – gönn dir Erholung. Im KI-Modus passt deine KI den Plan an.'
  }
  return loadLabels[current.status].hint
})

/** Im KI-Modus, wenn die KI lange nichts gesagt hat */
const aiStaleNote = computed(() => {
  if (!props.aiMode || ai.value || !props.aiAssessment) return null
  return `Deine KI hat sich seit ${formatWhen(props.aiAssessment.updatedAt)} nicht zu deiner Form gemeldet.`
})

function formatWhen(instant: string) {
  return new Date(instant).toLocaleString('de-DE', {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** "Zu wenig" vergleicht mit dem Plan, "zu viel" mit dem Schnitt der letzten Wochen */
const loadReference = computed(() => {
  const current = load.value
  if (!current) return null
  const vsChronic = current.status === 'A_BIT_MUCH' || current.status === 'TOO_MUCH'
  return vsChronic
    ? { value: current.chronicTss, label: 'Schnitt' }
    : { value: current.plannedTss, label: 'geplant' }
})

const loadTones: Record<keyof typeof loadLabels, Tone> = {
  TOO_LITTLE: 'warn',
  ON_TRACK: 'good',
  A_BIT_MUCH: 'warn',
  TOO_MUCH: 'bad',
  RESTING: null,
}

const loadTile = computed<StatusTile | null>(() => {
  const current = load.value
  if (!current) return null
  const reference = loadReference.value!
  return {
    key: 'load',
    label: 'Letzte 7 Tage',
    value: loadLabels[current.status].title,
    sub: `${current.actualTss} / ${reference.value} TSS ${reference.label}`,
    tone: loadTones[current.status],
  }
})

const allTiles = computed(() =>
  [...(props.tiles ?? []), loadTile.value, streak.value].filter(
    (tile): tile is StatusTile => tile !== null,
  ),
)

/** Auf dem Handy stehen nur Auffälliges und die zwei wichtigsten Werte in der Zeile, der Rest unter „Details“ */
const mainKeys = computed(() => {
  const order = ['form', 'sleep', 'load', 'ftp', 'recovery', 'streak']
  const loud = allTiles.value.filter(({ tone }) => tone === 'warn' || tone === 'bad')
  const calm = allTiles.value
    .filter((tile) => !loud.includes(tile))
    .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
  return [...loud, ...calm.slice(0, Math.max(0, 2 - loud.length))].map(({ key }) => key)
})
</script>

<template>
  <div class="status-strip">
    <details v-if="allTiles.length" data-test="status-card">
      <summary>
        <span
          v-for="tile in allTiles"
          :key="tile.key"
          class="item"
          :class="{ minor: !mainKeys.includes(tile.key) }"
        >
          {{ tile.label }} <strong :class="tile.tone">{{ tile.value }}</strong>
        </span>
        <span class="toggle">Details</span>
      </summary>
      <div class="status reveal">
        <div
          v-for="tile in allTiles"
          :key="tile.key"
          class="tile"
          :class="tile.tone"
          :data-test="`tile-${tile.key}`"
        >
          <span class="tile-label">{{ tile.label }}</span>
          <strong class="tile-value">{{ tile.value }}</strong>
          <TrendLine v-if="tile.trend" :trend="tile.trend" :tone="tile.tone" />
          <small v-if="tile.sub">{{ tile.sub }}</small>
        </div>
      </div>
    </details>
    <p v-if="loadHint" class="load-hint">{{ loadHint }}</p>
    <p v-if="sleepNote" class="load-hint" role="note" data-test="sleep-gap">{{ sleepNote }}</p>
    <div v-if="ai" class="ai-note" role="note" data-test="ai-assessment">
      <span class="ai-label">✦ Deine KI · {{ formatWhen(ai.updatedAt) }}</span>
      <p>{{ ai.note }}</p>
    </div>
    <p v-else-if="aiStaleNote" class="load-hint" data-test="ai-stale">{{ aiStaleNote }}</p>
  </div>
</template>

<style scoped>
summary {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 16px;
  padding: 12px 16px 14px;
  background: var(--color-lilac);
  color: #1c0620;
  list-style: none;
  cursor: pointer;
}

summary::-webkit-details-marker {
  display: none;
}

summary:focus-visible {
  outline: 3px solid var(--color-hot);
  outline-offset: -3px;
}

@media (max-width: 600px) {
  .item.minor {
    display: none;
  }
}

.item strong {
  font-weight: 800;
}

/* Auffälliges dunkel hinterlegt: Gelb und Rot wären auf Pink nicht lesbar */
.item .warn,
.item .bad {
  padding: 0 0.75em 1px 0.5em;
  background: var(--color-ink);
  border-radius: var(--half-round);
}

.item .warn {
  color: var(--color-warn);
}

.item .bad {
  color: #ff7a90;
}

.toggle {
  margin-left: auto;
  text-decoration: underline;
  text-underline-offset: 3px;
}

details[open] .toggle {
  text-decoration-style: dotted;
}

/* Zeilen wie in einer Startliste: links wofür, daneben der Wert, rechts der Verlauf */
.status {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: 0 32px;
  margin: 8px 0 0;
}

.tile {
  display: grid;
  grid-template-columns: 5.2rem minmax(0, 1fr) 6rem;
  grid-template-rows: auto 1fr;
  column-gap: 12px;
  align-items: baseline;
  padding: 9px 0;
  border-bottom: 1px solid var(--color-panel-raised);
}

.tile-label {
  font-size: 0.95rem;
  color: var(--color-text-muted);
}

.tile-value {
  font-size: 1.15rem;
  font-style: italic;
  font-weight: 800;
  line-height: 1.2;
}

.tile :deep(.trend) {
  grid-area: 1 / 3 / span 2;
  align-self: center;
  margin: 0;
}

.tile small {
  grid-area: 2 / 2;
  font-size: 0.85rem;
  color: var(--color-text-muted);
  overflow-wrap: anywhere;
}

.tile.good .tile-value {
  color: var(--color-good);
}

.tile.warn .tile-value {
  color: var(--color-warn);
}

.tile.bad .tile-value {
  color: var(--color-bad);
}

.ai-note {
  margin: 10px 0 0;
  padding: 8px 10px;
  background: var(--color-panel-raised);
}

.ai-note p {
  margin: 2px 0 0;
  font-size: 0.9rem;
}

.ai-label {
  font-family: var(--font-display);
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-lilac);
}

.load-hint {
  margin: 10px 0 0;
  font-size: 0.95rem;
  color: var(--color-text-muted);
}

/* Handy: bis an den Bildschirmrand, wie das Plakat darüber */
@media (max-width: 832px) {
  details {
    margin: 0 -16px;
  }

  .status {
    padding: 0 16px;
  }
}
</style>

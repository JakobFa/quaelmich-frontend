<script setup lang="ts">
import { computed } from 'vue'

import type { Progress } from '../api'
import { ROUTE_WIDTH, routePath, routePoints, routeStops } from '../plan/route'
import { mondayOf, type PlanWeek } from '../plan/weeks'
import { phaseLabels } from '../types/plan'

/**
 * Die Saison als Strecke wie auf einer Tourkarte: Gefahrenes durchgezogen, Kommendes gepunktet,
 * am Ende das Ziel. Jede Woche ist ein Knopf und öffnet diese Woche.
 */
const props = defineProps<{
  weeks: PlanWeek[]
  /** heute als "YYYY-MM-DD" */
  today: string
  /** aktuell angezeigte Woche (wird hervorgehoben) */
  selectedWeek: number
  /** Countdown zum Event oder bei einem Ziel ohne Event zum FTP-Test */
  countdown?: Progress['plan']
}>()

const emit = defineEmits<{ 'select-week': [index: number] }>()

const route = computed(() => routePoints(props.weeks.length))
const stops = computed(() => routeStops(props.weeks))
const finish = computed(() => route.value.points[props.weeks.length]!)

/** So viele Wochen sind erreicht: vor dem Planstart keine (-1), nach dem Ende alle */
const currentWeek = computed(() => {
  const monday = mondayOf(props.today)
  return props.weeks.filter((week) => week.monday <= monday).length - 1
})
const isRunning = computed(() => props.weeks[currentWeek.value]?.monday === mondayOf(props.today))

const ridden = computed(() => routePath(route.value.points, 0, currentWeek.value))
const ahead = computed(() =>
  routePath(route.value.points, Math.max(0, currentWeek.value), props.weeks.length),
)

/** Der Plan endet mit dem letzten Event; ohne Event gibt es kein Datum */
const finishDate = computed(
  () => props.weeks[props.weeks.length - 1]?.days.filter((day) => day.isEvent).pop()?.date,
)
const finishLabel = computed(() =>
  finishDate.value
    ? new Date(`${finishDate.value}T12:00:00`).toLocaleDateString('de-DE', {
        day: 'numeric',
        month: 'short',
      })
    : 'Ziel',
)

function position(point: { x: number; y: number }) {
  return {
    left: `${(point.x / ROUTE_WIDTH) * 100}%`,
    top: `${(point.y / route.value.height) * 100}%`,
  }
}

function label(index: number) {
  const stop = stops.value[index]!
  return [
    `Woche ${index + 1}: ${phaseLabels[stop.phase]}`,
    stop.eventName,
    isRunning.value && index === currentWeek.value ? 'diese Woche' : null,
  ]
    .filter(Boolean)
    .join(', ')
}
</script>

<template>
  <section class="season" aria-labelledby="season-title">
    <h2 id="season-title" class="poster-title">
      <template v-if="countdown">
        Noch <em>{{ countdown.daysToEvent }}</em> {{ countdown.daysToEvent === 1 ? 'Tag' : 'Tage' }}
        <small>bis</small>
        {{ countdown.eventName }}
      </template>
      <template v-else>{{ weeks.length }} Wochen</template>
    </h2>
    <p v-if="countdown?.cycle" class="cycle">
      Zyklus {{ countdown.cycle }}, Woche {{ countdown.week }} von {{ countdown.totalWeeks }}
    </p>

    <div class="route" :style="{ aspectRatio: `${ROUTE_WIDTH} / ${route.height}` }">
      <svg :viewBox="`0 0 ${ROUTE_WIDTH} ${route.height}`" aria-hidden="true">
        <path class="ahead" :d="ahead" />
        <path class="ridden" :d="ridden" />
      </svg>
      <button
        v-for="stop in stops"
        :key="stop.monday"
        type="button"
        class="stop"
        :class="[
          stop.phase.toLowerCase(),
          {
            past: stop.index <= currentWeek,
            current: isRunning && stop.index === currentWeek,
            selected: stop.index === selectedWeek,
          },
        ]"
        :style="position(route.points[stop.index]!)"
        :aria-label="label(stop.index)"
        :aria-current="isRunning && stop.index === currentWeek ? 'step' : undefined"
        @click="emit('select-week', stop.index)"
      >
        <span class="number">{{ stop.index + 1 }}</span>
        <span v-if="stop.eventName" class="flag small" data-test="event-flag"></span>
        <span v-if="stop.showPhase" class="phase">{{ phaseLabels[stop.phase] }}</span>
      </button>
      <div class="finish" :style="position(finish)">
        <span class="flag"></span>
        <span class="phase">{{ finishLabel }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.season {
  margin-top: 44px;
}

.cycle {
  margin: 4px 0 0;
  color: var(--color-text-muted);
}

.route {
  position: relative;
  max-width: 500px;
  margin-top: 8px;
}

svg {
  display: block;
  width: 100%;
  height: 100%;
}

path {
  fill: none;
}

.ridden {
  stroke: var(--color-lilac);
  stroke-width: 6;
}

.ahead {
  stroke: var(--color-lilac-dim);
  stroke-width: 4;
  stroke-dasharray: 3 7;
}

/* Klickfläche größer als der sichtbare Kreis */
.stop {
  position: absolute;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  margin: -21px 0 0 -21px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.number {
  display: grid;
  place-items: center;
  width: 27px;
  height: 27px;
  border: 2.5px solid var(--color-lilac-dim);
  border-radius: 50%;
  background: var(--color-ink);
  font-size: 0.95rem;
  font-weight: 700;
  line-height: 1;
}

.stop:hover .number {
  border-color: var(--color-text);
}

.recovery .number {
  border-color: var(--color-text-muted);
}

.past .number {
  border-color: var(--color-lilac);
  background: var(--color-lilac);
  color: var(--color-ink);
}

.current .number {
  width: 36px;
  height: 36px;
  border-color: var(--color-hot);
  background: var(--color-hot);
  font-size: 1.15rem;
  color: var(--color-ink);
}

.selected .number {
  outline: 2px solid var(--color-text);
  outline-offset: 2px;
}

.phase {
  position: absolute;
  top: calc(50% + 19px);
  left: 50%;
  padding: 0 3px;
  translate: -50% 0;
  background: var(--color-ink);
  font-size: 0.95rem;
  line-height: 1.15;
  white-space: nowrap;
  color: var(--color-text-muted);
}

.current .phase {
  top: calc(50% + 23px);
}

.finish {
  position: absolute;
}

.finish .phase {
  top: 6px;
  font-weight: 700;
  color: var(--color-text);
}

/* Zielflagge: der Fuß des Mastes steht auf der Strecke */
.flag {
  position: absolute;
  bottom: 0;
  left: -2px;
  width: 30px;
  height: 36px;
  background: var(--color-hot);
  clip-path: polygon(0 0, 100% 0, 78% 28%, 100% 56%, 12% 56%, 12% 100%, 0 100%);
}

.flag.small {
  bottom: calc(50% + 12px);
  left: 50%;
  width: 16px;
  height: 20px;
}
</style>

<script setup lang="ts">
import { computed } from 'vue'

import type { Progress } from '../api'
import {
  dayPosition,
  heightAt,
  phaseLabelsFor,
  profilePoints,
  ridgePath,
  weekPhases,
} from '../plan/seasonProfile'
import { mondayOf, type PlanWeek } from '../plan/weeks'
import { phaseLabels } from '../types/plan'

/**
 * Die Saison als Steigungsprofil wie im Roadbook: Geschafftes ist ausgefüllt, der Punkt zeigt, wo du heute bist,
 * am Ende steht das Ziel. Jede Woche ist ein Knopf und öffnet diese Woche.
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

const points = computed(() => profilePoints(props.weeks))
const ridge = computed(() => ridgePath(points.value))
const area = computed(() => (ridge.value ? `${ridge.value}V100H0Z` : ''))

const phases = computed(() => weekPhases(props.weeks))
const labels = computed(() => phaseLabelsFor(phases.value, phaseLabels))

const todayX = computed(() => dayPosition(props.weeks, props.today))
const currentWeek = computed(() =>
  props.weeks.findIndex((week) => week.monday === mondayOf(props.today)),
)

const events = computed(() =>
  props.weeks
    .flatMap((week) => week.days)
    .filter((day) => day.isEvent)
    .map((day) => ({ date: day.date, name: day.eventName ?? 'Event' })),
)
/** Der Plan endet mit dem letzten Event; die anderen liegen unterwegs */
const finish = computed(() => events.value[events.value.length - 1] ?? null)
const eventsOnTheWay = computed(() => events.value.slice(0, -1))

function onProfile(x: number) {
  return { left: `${x}%`, bottom: `${heightAt(points.value, x)}%` }
}

function formatDay(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })
}

function weekLabel(index: number) {
  const week = props.weeks[index]!
  return [
    `Woche ${index + 1}: ${phaseLabels[phases.value[index]!]}`,
    `${week.totalTss} TSS`,
    ...week.days.filter((day) => day.isEvent).map((day) => day.eventName ?? 'Event'),
    ...(index === currentWeek.value ? ['diese Woche'] : []),
  ].join(', ')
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

    <div class="profile">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path class="ahead" :d="area" />
        <path class="ridge" :d="ridge" vector-effect="non-scaling-stroke" />
        <!-- das innere Bild schneidet bei „heute“ ab -->
        <svg :width="todayX" height="100" data-test="ridden">
          <path class="ridden" :d="area" />
        </svg>
      </svg>

      <div class="weeks">
        <button
          v-for="(week, index) in weeks"
          :key="week.monday"
          type="button"
          class="week"
          :class="{ selected: index === selectedWeek }"
          :aria-label="weekLabel(index)"
          :title="weekLabel(index)"
          :aria-current="index === currentWeek ? 'step' : undefined"
          @click="emit('select-week', index)"
        ></button>
      </div>

      <span
        v-for="event in eventsOnTheWay"
        :key="event.date"
        class="flag small"
        :style="onProfile(dayPosition(weeks, event.date))"
        data-test="event-flag"
      ></span>
      <span class="flag finish" :style="onProfile(100)"></span>
      <span v-if="currentWeek >= 0" class="now" :style="onProfile(todayX)" data-test="now"></span>
    </div>

    <div class="phases" :class="{ double: labels.some((label) => label.row > 0) }">
      <span
        v-for="label in labels"
        :key="label.start"
        :class="{ second: label.row > 0 }"
        :style="{ left: `min(${label.start}%, 100% - ${label.width}px)` }"
        >{{ label.text }}</span
      >
    </div>
    <p class="legend">
      Je höher, desto mehr Belastung in der Woche.<template v-if="finish">
        Ziel am {{ formatDay(finish.date) }}.</template
      >
    </p>
  </section>
</template>

<style scoped>
.season {
  margin-top: 28px;
}

.cycle {
  margin: 4px 0 0;
  color: var(--color-text-muted);
}

.profile {
  position: relative;
  height: clamp(96px, 22vw, 150px);
  /* Platz für die Zielflagge über dem höchsten Punkt */
  margin-top: 44px;
  border-bottom: 3px solid var(--color-text);
}

.profile > svg {
  display: block;
  width: 100%;
  height: 100%;
}

.ahead {
  fill: var(--color-plum);
}

.ridge {
  fill: none;
  stroke: var(--color-lilac-dim);
  stroke-width: 2;
  stroke-linejoin: round;
}

.ridden {
  fill: var(--color-lilac);
}

.weeks {
  position: absolute;
  inset: 0;
  display: flex;
}

.week {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

.week:hover {
  background: rgb(255 255 255 / 12%);
}

.week.selected {
  background: rgb(255 255 255 / 16%);
  box-shadow: 0 3px 0 var(--color-hot);
}

.now,
.flag {
  position: absolute;
  pointer-events: none;
}

/* Du bist hier */
.now {
  width: 18px;
  height: 18px;
  margin: 0 0 -9px -9px;
  border: 3px solid var(--color-ink);
  border-radius: 50%;
  background: var(--color-hot);
}

/* Der Fuß des Mastes steht auf dem Profil */
.flag {
  width: 28px;
  height: 34px;
  background: var(--color-hot);
  clip-path: polygon(0 0, 100% 0, 78% 28%, 100% 56%, 10% 56%, 10% 100%, 0 100%);
}

.flag.small {
  width: 15px;
  height: 20px;
}

/* am rechten Rand weht sie nach innen */
.flag.finish {
  translate: -100% 0;
  scale: -1 1;
}

.phases {
  position: relative;
  height: 1.5em;
  margin-top: 6px;
  font-size: 1rem;
  line-height: 1.4;
}

.phases.double {
  height: 2.8em;
}

.phases span {
  position: absolute;
  top: 0;
  white-space: nowrap;
}

.phases .second {
  top: 1.3em;
}

.legend {
  margin: 4px 0 0;
  font-size: 0.95rem;
  color: var(--color-text-muted);
}

/* Handy: flacher, damit der Wochenplan darunter früher kommt */
@media (max-width: 600px) {
  .season {
    margin-top: 18px;
  }

  .poster-title {
    font-size: clamp(1.1rem, 5.2vw, 1.4rem);
  }

  .profile {
    height: 60px;
    margin-top: 26px;
  }

  .flag {
    width: 21px;
    height: 26px;
  }

  .legend {
    display: none;
  }
}
</style>

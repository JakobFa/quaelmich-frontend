<script setup lang="ts">
import { computed } from 'vue'

import { formatDuration, type PlanDay, type PlanWeek } from '../plan/weeks'
import { powerZoneFor } from '../plan/zones'

/** Die laufende Woche auf einen Blick: ein Balken pro Tag. Antippen springt zum Tag im Plan darunter. */
const props = defineProps<{
  week: PlanWeek
  /** heute als "YYYY-MM-DD" */
  today: string
}>()

const emit = defineEmits<{ 'select-day': [date: string] }>()

const tssOf = (day: PlanDay) => day.workouts.reduce((sum, { workout }) => sum + workout.tss, 0)

const days = computed(() => {
  const highest = Math.max(1, ...props.week.days.map(tssOf))
  return props.week.days.map((day) => {
    const date = new Date(`${day.date}T12:00:00`)
    const minutes = day.workouts.reduce((sum, { workout }) => sum + workout.durationInMinutes, 0)
    const hardest = Math.max(
      0,
      ...day.workouts.flatMap(({ workout }) =>
        workout.steps.flatMap((step) => [step.powerStartPercent, step.powerEndPercent]),
      ),
    )
    const planned = day.workouts.length > 0
    const done = planned && day.workouts.every((workout) => workout.completed)
    const skipped = planned && !done && day.workouts.every((w) => w.completed || w.skipReason)
    const what = day.isEvent
      ? (day.eventName ?? 'Event')
      : day.workouts.map(({ workout }) => workout.title).join(' und ') || 'Ruhetag'
    return {
      date: day.date,
      weekday: date.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''),
      text: day.isEvent ? 'Event' : done ? '✓' : planned ? formatDuration(minutes) : '',
      height: day.isEvent ? 100 : planned ? Math.max(14, (tssOf(day) / highest) * 100) : 0,
      color: day.isEvent ? 'var(--color-hot)' : powerZoneFor(hardest).color,
      faded: done || skipped,
      label: [
        date.toLocaleDateString('de-DE', { weekday: 'long' }),
        what,
        ...(done ? ['erledigt'] : skipped ? ['nicht gefahren'] : []),
      ].join(', '),
    }
  })
})
</script>

<template>
  <nav class="week-strip" aria-label="Diese Woche">
    <button
      v-for="day in days"
      :key="day.date"
      type="button"
      :class="{ today: day.date === today, faded: day.faded }"
      :aria-label="day.label"
      :aria-current="day.date === today ? 'date' : undefined"
      @click="emit('select-day', day.date)"
    >
      <span class="text">{{ day.text }}</span>
      <span class="track">
        <span
          v-if="day.height"
          class="bar"
          :style="{ height: `${day.height}%`, background: day.color }"
        ></span>
      </span>
      <span class="weekday">{{ day.weekday }}</span>
    </button>
  </nav>
</template>

<style scoped>
.week-strip {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
  margin-top: 14px;
}

button {
  display: grid;
  gap: 3px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-text);
  text-align: center;
  cursor: pointer;
}

.text {
  height: 1.3em;
  font-size: 0.85rem;
  line-height: 1.3;
  white-space: nowrap;
}

.track {
  display: flex;
  align-items: flex-end;
  height: 42px;
  border-bottom: 3px solid var(--color-panel-raised);
}

.bar {
  width: 100%;
}

.faded .bar {
  opacity: 0.45;
}

.weekday {
  font-family: var(--font-heading);
  font-size: 0.95rem;
  line-height: 1.4;
  color: var(--color-lilac);
}

.today .track {
  border-bottom-color: var(--color-hot);
}

.today .weekday {
  color: var(--color-hot);
}
</style>

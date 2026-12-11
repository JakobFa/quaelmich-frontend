<script setup lang="ts">
import { computed } from 'vue'

import { skipReasonLabels, type PlannedWorkout, type SkipReason } from '../types/plan'

/** Abhaken, Anstrengung bewerten und "Nicht gemacht?" mit Grund */
const props = defineProps<{ planned: PlannedWorkout; saving: boolean; saveError: boolean }>()
const skipOpen = defineModel<boolean>('skipOpen', { required: true })
const emit = defineEmits<{
  'toggle-completed': []
  rate: [value: number]
  skip: [reason: SkipReason]
}>()

const ratingLabels: Record<number, string> = {
  1: 'ganz locker',
  3: 'locker',
  5: 'fordernd',
  7: 'hart',
  9: 'sehr hart',
  10: 'am Limit',
}

const ratingHint = computed(() => {
  const rating = props.planned.rating
  if (!rating) return 'Wie anstrengend war es?'
  const key = [10, 9, 7, 5, 3, 1].find((k) => rating >= k)!
  return `${rating} / 10 – ${ratingLabels[key]}`
})

const skipReasons: SkipReason[] = ['NO_TIME', 'SICK', 'TIRED', 'INJURED', 'OTHER']
</script>

<template>
  <div class="panel progress" :class="{ done: planned.completed }">
    <button
      type="button"
      class="check"
      :aria-pressed="planned.completed"
      :disabled="saving"
      @click="emit('toggle-completed')"
    >
      <span class="box" aria-hidden="true">{{ planned.completed ? '✓' : '' }}</span>
      {{ planned.completed ? 'Erledigt' : 'Als erledigt abhaken' }}
    </button>

    <fieldset class="rating">
      <legend>{{ ratingHint }}</legend>
      <div class="scale">
        <button
          v-for="value in 10"
          :key="value"
          type="button"
          class="dot"
          :class="{ active: planned.rating !== null && value <= planned.rating }"
          :aria-label="`Anstrengung ${value} von 10`"
          :aria-pressed="planned.rating === value"
          :disabled="saving"
          @click="emit('rate', value)"
        >
          {{ value }}
        </button>
      </div>
    </fieldset>

    <!-- Nicht gefahren, auch nichts anderes -->
    <div v-if="!planned.completed && !planned.actual && !planned.skipReason" class="skip">
      <button type="button" class="link" :aria-expanded="skipOpen" @click="skipOpen = !skipOpen">
        ✗ Nicht gemacht?
      </button>
      <div v-if="skipOpen" class="skip-reasons reveal">
        <button
          v-for="reason in skipReasons"
          :key="reason"
          type="button"
          class="button button-ghost"
          :disabled="saving"
          @click="emit('skip', reason)"
        >
          {{ skipReasonLabels[reason] }}
        </button>
      </div>
    </div>

    <p v-if="saveError" class="error" role="alert">Speichern hat nicht geklappt.</p>
  </div>
</template>

<style scoped>
.panel {
  margin-bottom: 16px;
}

.skip {
  margin-top: 20px;
  padding-top: 12px;
  border-top: 2px solid var(--color-panel-raised);
}

.skip-reasons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.skip-reasons .button {
  padding: 8px 18px 8px 12px;
  font-size: 0.85rem;
}

.check {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: 1.2rem;
  font-weight: 900;
  font-style: italic;
  text-transform: uppercase;
  cursor: pointer;
}

.box {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 3px solid var(--color-lilac);
  border-radius: 50%;
  color: var(--color-ink);
  font-style: normal;
}

.done .box {
  background: var(--color-hot);
  border-color: var(--color-hot);
}

.rating {
  margin: 20px 0 0;
  padding: 0;
  border: 0;
}

.rating legend {
  margin-bottom: 8px;
  font-family: var(--font-display);
  font-size: 0.9rem;
  color: var(--color-text-muted);
}

.scale {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 4px;
}

.dot {
  padding: 10px 0;
  border: 2px solid var(--color-panel-raised);
  border-radius: 999px;
  background: var(--color-ink);
  color: var(--color-text-muted);
  font-family: var(--font-display);
  font-weight: 600;
  cursor: pointer;
}

.dot:hover:not(:disabled) {
  border-color: var(--color-lilac);
}

.dot.active {
  border-color: var(--color-lilac);
  background: var(--color-lilac);
  color: var(--color-plum);
}

.dot.active:nth-child(n + 8) {
  border-color: var(--color-hot);
  background: var(--color-hot);
}

.link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-lilac);
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.error {
  margin: 12px 0 0;
  color: var(--color-hot);
}
</style>

<script setup lang="ts">
import { ref } from 'vue'

import {
  ApiError,
  adjustPlannedWorkout,
  replacePlannedWorkout,
  resetPlannedWorkout,
  shufflePlannedWorkout,
} from '../api'
import WorkoutPicker from './WorkoutPicker.vue'
import type { AdjustDirection, AdjustOptions, PlannedWorkout } from '../types/plan'

/**
 * "Heute lieber anders?": leichter, härter, kürzer, länger, ein ganz anderes Training aus der Bibliothek oder ein
 * zufälliges, das in die Zeit passt – und zurück zum Original.
 */
const props = defineProps<{ planned: PlannedWorkout; options: AdjustOptions }>()
const emit = defineEmits<{ updated: [planned: PlannedWorkout] }>()

const adjustButtons: { direction: AdjustDirection; label: string; option: keyof AdjustOptions }[] =
  [
    { direction: 'EASIER', label: '▼ Leichter', option: 'easier' },
    { direction: 'HARDER', label: '▲ Härter', option: 'harder' },
    { direction: 'SHORTER', label: '− Kürzer', option: 'shorter' },
    { direction: 'LONGER', label: '+ Länger', option: 'longer' },
  ]
const adjusting = ref(false)
const adjustError = ref('')

async function adjust(direction: AdjustDirection | 'RESET') {
  adjusting.value = true
  adjustError.value = ''
  try {
    emit(
      'updated',
      direction === 'RESET'
        ? await resetPlannedWorkout(props.planned.id)
        : await adjustPlannedWorkout(props.planned.id, direction),
    )
  } catch (error) {
    adjustError.value =
      error instanceof ApiError && error.status === 409
        ? 'Das geht bei diesem Workout gerade nicht.'
        : 'Anpassen hat nicht geklappt. Bitte versuch es nochmal.'
  } finally {
    adjusting.value = false
  }
}

/** "Heute etwas ganz anderes": Auswahl aus der Bibliothek */
const picking = ref(false)

async function replace(workoutId: number, durationMinutes: number | undefined) {
  adjusting.value = true
  adjustError.value = ''
  try {
    emit('updated', await replacePlannedWorkout(props.planned.id, workoutId, durationMinutes))
    picking.value = false
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (error) {
    adjustError.value =
      error instanceof ApiError && error.status === 409
        ? 'Das geht bei diesem Workout gerade nicht.'
        : 'Tauschen hat nicht geklappt. Bitte versuch es nochmal.'
  } finally {
    adjusting.value = false
  }
}

/** "Überrasch mich": ein zufälliges anderes Workout, das in die Zeit des Tages passt */
async function shuffle() {
  adjusting.value = true
  adjustError.value = ''
  try {
    emit('updated', await shufflePlannedWorkout(props.planned.id))
    picking.value = false
  } catch (error) {
    adjustError.value =
      error instanceof ApiError && error.status === 409
        ? 'Für die Zeit an diesem Tag gibt es gerade nichts anderes.'
        : 'Das hat nicht geklappt. Bitte versuch es nochmal.'
  } finally {
    adjusting.value = false
  }
}
</script>

<template>
  <div class="panel customize">
    <p class="customize-title">Heute lieber anders?</p>
    <div class="customize-buttons">
      <button
        v-for="button in adjustButtons"
        :key="button.direction"
        type="button"
        class="button button-ghost"
        :disabled="adjusting || !options[button.option]"
        @click="adjust(button.direction)"
      >
        {{ button.label }}
      </button>
    </div>
    <div class="pick-buttons">
      <button
        type="button"
        class="button button-ghost pick-toggle"
        :aria-expanded="picking"
        @click="picking = !picking"
      >
        {{ picking ? '× Auswahl schließen' : '⇄ Ganz anderes Training wählen' }}
      </button>
      <button
        type="button"
        class="button button-ghost pick-toggle"
        :disabled="adjusting"
        title="Zufällig ein anderes Workout, das in deine Zeit an diesem Tag passt"
        @click="shuffle"
      >
        Überrasch mich
      </button>
    </div>
    <p class="hint shuffle-hint">
      Der Zufall nimmt deine verfügbare Zeit an diesem Tag und bleibt ungefähr so hart wie geplant.
    </p>
    <WorkoutPicker
      v-if="picking"
      :current-workout-id="planned.workout.id"
      :disabled="adjusting"
      @pick="replace"
    />
    <button
      v-if="options.reset"
      type="button"
      class="link"
      :disabled="adjusting"
      @click="adjust('RESET')"
    >
      ↺ Original wiederherstellen
    </button>
    <p v-if="adjustError" class="error" role="alert">{{ adjustError }}</p>
  </div>
</template>

<style scoped>
.panel {
  margin-bottom: 16px;
}

.customize-title {
  margin: 0 0 10px;
  font-family: var(--font-display);
  font-size: 0.9rem;
  color: var(--color-text-muted);
}

.customize-buttons {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

@media (min-width: 640px) {
  .customize-buttons {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.customize-buttons .button {
  padding: 10px 6px;
  font-size: 0.9rem;
}

.customize .link {
  display: block;
  margin-top: 12px;
}

.pick-buttons {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 8px;
  margin-top: 8px;
}

.pick-toggle {
  width: 100%;
  padding: 10px 6px;
  font-size: 0.9rem;
}

.shuffle-hint {
  margin: 6px 0 0;
  font-size: 0.75rem;
  color: var(--color-text-muted);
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

<script setup lang="ts">
import { computed } from 'vue'

import OutdoorRoutesPanel from './OutdoorRoutesPanel.vue'
import {
  elevationAdvice,
  formatClimb,
  formatRange,
  outdoorTip,
  routeDistance,
} from '../plan/routeDistance'
import type { Athlete } from '../types/athlete'
import type { Workout } from '../types/workout'

/** Kilometer-Empfehlung für draußen, je Untergrund (siehe plan/routeDistance.ts) */
const props = defineProps<{ workout: Workout; athlete: Athlete | null }>()

const input = computed(() => ({
  steps: props.workout.steps ?? [],
  ftp: props.athlete?.ftp,
  weightKg: props.athlete?.weightKg,
  level: props.athlete?.level,
}))
const distance = computed(() => routeDistance(input.value))
const advice = computed(() => elevationAdvice(props.workout.type, input.value))
const tip = computed(() => outdoorTip(props.workout.type))
</script>

<template>
  <div v-if="distance" class="panel outdoor" data-test="outdoor-distance">
    <h3 class="panel-title">Draußen fahren</h3>
    <dl class="surfaces">
      <div class="surface">
        <dt>Straße</dt>
        <dd data-test="road">{{ formatRange(distance.road) }}</dd>
      </div>
      <div class="surface">
        <dt>Gravel</dt>
        <dd data-test="gravel">{{ formatRange(distance.gravel) }}</dd>
      </div>
    </dl>
    <div v-if="advice" class="elevation" data-test="elevation">
      <p class="elevation-text"><strong>Höhenmeter:</strong> {{ advice.text }}</p>
      <p v-if="advice.climb" class="climb" data-test="climb">
        {{ formatClimb(advice.climb)
        }}<template v-if="advice.climb.repeats > 1">, {{ advice.climb.repeats }}×</template>
      </p>
    </div>
    <p class="hint">{{ tip }}</p>
    <p class="hint small">
      So lang sollte deine Runde etwa sein, damit das Training hineinpasst – reine Fahrzeit, allein
      gefahren<template v-if="distance.fromOwnFtp">, gerechnet mit deiner FTP</template
      ><template v-else>, gerechnet mit einer typischen FTP für dein Niveau</template>. Flach und
      frei eher das obere Ende, mit Hügeln oder Wind das untere. In den Bergen wird es deutlich
      kürzer.
    </p>
    <OutdoorRoutesPanel :distance="distance" :advice="advice" />
  </div>
</template>

<style scoped>
.surfaces {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 220px));
  gap: 10px;
  margin: 0 0 14px;
}

.surface {
  display: flex;
  flex-direction: column;
  padding: 10px 20px 10px 14px;
  border-radius: var(--half-round);
  background: var(--color-plum);
}

.surface dt {
  font-size: 0.85rem;
  color: var(--color-lilac);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.surface dd {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.25rem;
  white-space: nowrap;
  color: var(--color-signal);
}

.elevation {
  margin: 0 0 10px;
}

.elevation-text {
  margin: 0;
}

.elevation-text strong {
  color: var(--color-lilac);
}

.climb {
  display: inline-block;
  margin: 6px 0 0;
  padding: 4px 18px 4px 10px;
  border-radius: var(--half-round);
  background: var(--color-plum);
  font-size: 0.95rem;
}

.hint {
  max-width: 60ch;
  margin: 0 0 8px;
}

.small {
  margin: 0;
  font-size: 0.95rem;
  color: var(--color-text-muted);
}
</style>

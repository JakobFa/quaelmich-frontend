<script setup lang="ts">
import { computed, ref } from 'vue'

import { getPlannedWorkout, healthySince } from '../api'
import { toIsoDate } from '../plan/weeks'
import { skipReasonLabels, type PlannedWorkout } from '../types/plan'

/**
 * Einheit nicht gemacht (oder pausiert): Grund, an einem vergangenen Krankheitstag "ab hier wieder gesund" und das
 * Zurücknehmen der Rückmeldung.
 */
const props = defineProps<{ planned: PlannedWorkout; saving: boolean }>()
const emit = defineEmits<{ updated: [planned: PlannedWorkout]; undo: [] }>()

/** An einem vergangenen Krankheitstag: "Ab diesem Tag war ich wieder gesund" */
const canHealthySince = computed(
  () =>
    props.planned.skipReason === 'SICK' &&
    !props.planned.actual &&
    props.planned.date <= toIsoDate(new Date()),
)
const healthyBusy = ref(false)
const healthyError = ref(false)

async function recoveredFromHere() {
  healthyBusy.value = true
  healthyError.value = false
  try {
    await healthySince(props.planned.date)
    emit('updated', await getPlannedWorkout(props.planned.id))
  } catch {
    healthyError.value = true
  } finally {
    healthyBusy.value = false
  }
}
</script>

<template>
  <div class="panel skipped" role="status">
    <p class="skipped-title">
      {{
        planned.skipReason === 'PAUSE'
          ? 'Pausiert'
          : `✗ Nicht gemacht – ${skipReasonLabels[planned.skipReason!]}`
      }}
    </p>
    <p v-if="planned.skipReason === 'SICK' || planned.skipReason === 'INJURED'" class="hint">
      Gute Besserung! Das nächste harte Training in den Tagen danach wird sanfter.
    </p>
    <div v-if="canHealthySince" class="healthy" data-test="healthy-since">
      <button type="button" class="button" :disabled="healthyBusy" @click="recoveredFromHere">
        Ab diesem Tag war ich wieder gesund
      </button>
      <p class="hint">
        Dieser Tag und die folgenden Krankheitstage werden wieder normale Trainingstage. Die Tage
        davor bleiben als krank markiert.
      </p>
      <p v-if="healthyError" class="error" role="alert">
        Das hat nicht geklappt. Bitte versuch es nochmal.
      </p>
    </div>
    <button type="button" class="link" :disabled="saving" @click="emit('undo')">
      ↺ Doch nicht – Rückmeldung zurücknehmen
    </button>
  </div>
</template>

<style scoped>
.panel {
  margin-bottom: 16px;
}

.skipped-title {
  margin: 0 0 6px;
  font-family: var(--font-display);
  font-weight: 700;
}

.healthy {
  margin: 10px 0;
}

.skipped .hint {
  margin: 0 0 8px;
  font-size: 0.85rem;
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

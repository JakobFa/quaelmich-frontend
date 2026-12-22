<script setup lang="ts">
import { computed } from 'vue'

import type { Festive500 } from '../api'

/** Stand bei der Festive 500 unter dem Tagesplakat; das Backend liefert ihn nur vom 24. bis 31. Dezember */
const props = defineProps<{ status: Festive500 }>()

const done = computed(() => props.status.riddenKm >= props.status.goalKm)
</script>

<template>
  <section class="festive" aria-labelledby="festive-title" data-test="festive-500">
    <p class="line">
      <span id="festive-title" class="name">Festive 500</span>
      <span class="km"
        ><strong>{{ status.riddenKm }}</strong> von {{ status.goalKm }} km<template v-if="done">
          ✓</template
        ></span
      >
    </p>
    <progress
      class="bar"
      :value="Math.min(status.riddenKm, status.goalKm)"
      :max="status.goalKm"
      aria-labelledby="festive-title"
    ></progress>
  </section>
</template>

<style scoped>
.festive {
  padding: 12px 16px 14px;
  background: var(--color-plum-light);
}

.line {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 2px 16px;
  margin: 0 0 8px;
}

.name {
  font-weight: 700;
}

.km strong {
  font-family: var(--font-heading);
  font-size: 1.45rem;
  font-weight: 400;
}

.bar {
  display: block;
  width: 100%;
  height: 10px;
  border: 0;
  appearance: none;
  background: var(--color-plum);
}

.bar::-webkit-progress-bar {
  background: var(--color-plum);
}

.bar::-webkit-progress-value {
  background: var(--color-hot);
}

.bar::-moz-progress-bar {
  background: var(--color-hot);
}

/* Handy: bis an den Bildschirmrand, wie das Plakat darüber */
@media (max-width: 832px) {
  .festive {
    margin: 0 -16px;
  }
}
</style>

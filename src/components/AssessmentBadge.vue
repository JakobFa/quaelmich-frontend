<script setup lang="ts">
import { assessmentLabels, type Assessment } from '../types/plan'

/** extra: Einheit ohne geplantes Workout – "härter" ergibt da keinen Sinn, also die Belastung selbst */
defineProps<{ assessment: Assessment; extra?: boolean }>()

const extraLabels: Partial<Record<Assessment, string>> = {
  HARDER: '▲ fordernd',
  MUCH_HARDER: '▲▲ hart',
}
</script>

<template>
  <span class="mark badge" :class="assessment.toLowerCase()">{{
    (extra && extraLabels[assessment]) || assessmentLabels[assessment]
  }}</span>
</template>

<style scoped>
.badge {
  max-width: 100%;
}

.badge.as_planned {
  background: #7ee08a;
}

.badge.harder {
  background: var(--color-hot);
}

.badge.much_harder {
  background: #ff7a90;
}

.badge.easier {
  color: var(--color-text);
  background: var(--color-panel-raised);
}
</style>

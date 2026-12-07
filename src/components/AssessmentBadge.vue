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

/* Orange nur, wenn es deutlich härter war; die Dreiecke sagen es auch ohne Farbe */
.badge.as_planned,
.badge.easier {
  color: var(--color-text);
  background: var(--color-panel-raised);
}

.badge.much_harder {
  background: var(--color-hot);
}
</style>

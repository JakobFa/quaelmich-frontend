<script setup lang="ts">
import { eventGoalLabels, trainingGoalLabels, type TrainingGoal } from '../types/athlete'
import { eventFocusLabels, type TrainingPlan } from '../types/plan'

/**
 * Fußnote unter dem Plan: das Ziel ohne Event, sonst der Schwerpunkt des Events, sonst Event und verbleibende Wochen.
 */
defineProps<{
  plan: TrainingPlan
  openGoal: TrainingGoal | null
  weekCount: number
  weeksUntilEvent: number
}>()

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}
</script>

<template>
  <!-- Ziel ohne Event: das Ziel statt des Event-Schwerpunkts -->
  <p v-if="openGoal" class="focus-note">
    <strong>Ziel: {{ trainingGoalLabels[openGoal].title }}</strong>
    <span>{{ trainingGoalLabels[openGoal].hint }}</span>
  </p>
  <p v-else-if="plan.eventProfile" class="focus-note">
    <strong>Schwerpunkt: {{ eventFocusLabels[plan.eventProfile.focus].title }}</strong>
    <template v-if="plan.eventProfile.goal && plan.eventProfile.goal !== 'GOOD_TIME'">
      · Ziel: <strong>{{ eventGoalLabels[plan.eventProfile.goal].title }}</strong>
    </template>
    <span>{{ eventFocusLabels[plan.eventProfile.focus].hint }}</span>
  </p>
  <p v-else class="focus-note">
    <strong>{{ plan.eventName }}</strong
    ><template v-if="plan.eventDate"> am {{ formatDate(plan.eventDate) }}</template
    >, noch {{ weeksUntilEvent }} Wochen
    <span>Dein Plan: {{ weekCount }} Wochen, {{ plan.workouts.length }} Workouts</span>
  </p>
</template>

<style scoped>
.focus-note {
  margin: 24px 0 0;
  font-family: var(--font-display);
  font-size: 0.95rem;
  color: var(--color-text-muted);
}

.focus-note strong {
  color: var(--color-lilac);
}

.focus-note span {
  display: block;
  margin-top: 2px;
}
</style>

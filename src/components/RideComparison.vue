<script setup lang="ts">
import AssessmentBadge from './AssessmentBadge.vue'
import IntervalAccuracyPanel from './IntervalAccuracyPanel.vue'
import RampTestResultPanel from './RampTestResult.vue'
import SteadyHoldPanel from './SteadyHoldPanel.vue'
import StoryOverlayButton from './StoryOverlayButton.vue'
import type { RampTestResult } from '../plan/rampTest'
import type { plannedOverlay } from '../plan/storyOverlay'
import { formatDuration } from '../plan/weeks'
import type { Athlete } from '../types/athlete'
import type { ActualRide, IntervalAccuracy, PlannedWorkout, SteadyHold } from '../types/plan'

/**
 * Geplant gegen gefahren: Dauer, TSS und Distanz, Quelle, Story-Overlay, Ergebnis des Rampentests, wie genau die
 * Intervalle bzw. der Bereich getroffen wurden – und die Frage, ob es dieses Training war.
 */
defineProps<{
  planned: PlannedWorkout
  actual: ActualRide
  storyOverlay: NonNullable<ReturnType<typeof plannedOverlay>> | null
  rampTest: RampTestResult | null
  athlete: Athlete | null
  saving: boolean
}>()
const emit = defineEmits<{
  adopted: [athlete: Athlete]
  analysis: [analysis: { accuracy: IntervalAccuracy } | { hold: SteadyHold }]
  confirm: [matchesPlan: boolean]
}>()
</script>

<template>
  <div class="panel compare">
    <h3 class="panel-title">
      Geplant vs. gefahren
      <AssessmentBadge
        v-if="actual.assessment"
        :assessment="actual.assessment"
        class="assessment"
      />
    </h3>
    <table>
      <thead>
        <tr>
          <th scope="col"></th>
          <th scope="col">Geplant</th>
          <th scope="col">Gefahren</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Dauer</th>
          <td>{{ formatDuration(planned.workout.durationInMinutes) }}</td>
          <td>
            {{ actual.durationMinutes ? formatDuration(actual.durationMinutes) : '–' }}
          </td>
        </tr>
        <tr>
          <th scope="row">TSS</th>
          <td>{{ planned.workout.tss }}</td>
          <td>
            <template v-if="actual.tss">
              {{ actual.tssFromHeartRate ? '≈' : '' }}{{ actual.tss }}
              <small v-if="actual.tssFromHeartRate" class="estimated">(Puls)</small>
            </template>
            <template v-else>–</template>
          </td>
        </tr>
        <tr v-if="actual.distanceKm">
          <th scope="row">Distanz</th>
          <td>–</td>
          <td>{{ actual.distanceKm.toLocaleString('de-DE') }} km</td>
        </tr>
      </tbody>
    </table>
    <p class="source">
      <template v-if="actual.stravaUrl">
        Übernommen aus Strava ·
        <a :href="actual.stravaUrl" target="_blank" rel="noopener" class="strava-link">
          View on Strava
        </a>
      </template>
      <template v-else>Übernommen aus intervals.icu.</template>
    </p>
    <StoryOverlayButton
      v-if="storyOverlay"
      :data="storyOverlay"
      :ride-day="planned.date"
      class="story-overlay"
    />

    <RampTestResultPanel
      v-if="rampTest"
      :result="rampTest"
      :athlete="athlete"
      @adopted="emit('adopted', $event)"
    />
    <p v-else-if="planned.workout.type === 'FTP_TEST'" class="source">
      In dieser Fahrt ist kein Rampentest zu erkennen (oder es fehlen Wattdaten) – dann gibt es
      keine neue FTP.
    </p>

    <IntervalAccuracyPanel
      v-if="
        planned.workout.type !== 'FTP_TEST' &&
        planned.workout.steps.some((step) => step.kind === 'INTERVAL')
      "
      :key="actual.durationMinutes ?? 0"
      :planned-id="planned.id"
      :steps="planned.workout.steps"
      @loaded="emit('analysis', { accuracy: $event })"
    />
    <SteadyHoldPanel
      v-else-if="planned.workout.type !== 'FTP_TEST'"
      :key="`hold-${actual.durationMinutes ?? 0}`"
      :planned-id="planned.id"
      @loaded="emit('analysis', { hold: $event })"
    />

    <div v-if="actual.confirmed == null" class="confirm">
      <p>War das dieses Training?</p>
      <button type="button" class="button" :disabled="saving" @click="emit('confirm', true)">
        Ja, das war's
      </button>
      <button
        type="button"
        class="button button-ghost"
        :disabled="saving"
        @click="emit('confirm', false)"
      >
        Nein, anderes Training
      </button>
    </div>
    <p v-else-if="actual.confirmed" class="confirmed">✓ Bestätigt</p>
  </div>
</template>

<style scoped>
.panel {
  margin-bottom: 16px;
}

.compare table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--font-display);
}

.compare th,
.compare td {
  padding: 6px 8px;
  text-align: left;
  border-bottom: 1px solid var(--color-panel-raised);
}

.compare thead th {
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.compare tbody th {
  font-weight: 400;
  color: var(--color-text-muted);
}

.compare td:last-child {
  font-weight: 600;
  color: var(--color-hot);
}

.compare .source {
  margin: 10px 0 0;
  font-size: 0.8rem;
  color: var(--color-text-muted);
}

.compare .panel-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.estimated {
  font-weight: 400;
  color: var(--color-text-muted);
}

.strava-link {
  font-weight: 700;
  color: #fc5200;
}

.confirm {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 2px solid var(--color-panel-raised);
}

.confirm p {
  flex-basis: 100%;
  margin: 0;
  font-weight: 600;
}

.confirmed {
  margin: 12px 0 0;
  font-family: var(--font-display);
  font-size: 0.95rem;
  color: var(--color-text-muted);
}
</style>

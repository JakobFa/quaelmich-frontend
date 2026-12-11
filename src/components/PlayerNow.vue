<script setup lang="ts">
import WorkoutProfile from './WorkoutProfile.vue'
import { formatClock, type Position } from '../plan/player'
import type { RampFailureState } from '../plan/rampFailure'
import type { PowerZone } from '../plan/zones'
import type { TrainerValues } from '../trainer/connection'
import type { WorkoutStep } from '../types/workout'

/**
 * Was gerade dran ist: großes Ziel mit Zone, Restzeit des Abschnitts, Live-Werte vom Trainer, Anfeuerung und
 * Rückfrage im Rampentest; daneben, was danach kommt, und das Profil mit dem Fortschritt. Rechnen tut der Player.
 */
defineProps<{
  steps: WorkoutStep[]
  position: Position
  elapsed: number
  running: boolean
  /** Art des aktuellen Abschnitts (leer, wenn fertig) */
  kindLabel: string
  zone: PowerZone
  target: { main: string; unit: string; sub: string } | null
  deviceConnected: boolean
  live: TrainerValues
  powerVerdict: string
  cheer: string
  rampFailureState: RampFailureState
  stepPercent: number
  progressPercent: number
  /** Beschreibung des nächsten Abschnitts; null = danach ist Schluss */
  nextText: string | null
}>()
const emit = defineEmits<{ finish: []; 'keep-going': [] }>()
</script>

<template>
  <div class="now">
    <div class="now-main" :class="{ paused: !running }" :style="{ '--zone': zone.color }">
      <p class="step-label">
        <span>
          {{ kindLabel }}
          <span class="zone-name" :class="{ easy: zone.zone === 1 }"
            >Z{{ zone.zone }} {{ zone.name }}</span
          >
        </span>
        <span class="step-count">{{ position.index + 1 }} / {{ steps.length }}</span>
      </p>
      <p v-if="target" class="target">
        {{ target.main }}<span class="unit">{{ target.unit }}</span>
      </p>
      <p v-if="target" class="target-sub">{{ target.sub }}</p>
      <p v-if="deviceConnected" class="live" aria-live="off">
        <span class="live-power" :class="powerVerdict">
          {{ live.power ?? '–' }}<small>W</small>
        </span>
        <span>{{ live.cadence ?? '–' }}<small>rpm</small></span>
        <span>{{ live.heartRate ?? '–' }}<small>bpm</small></span>
      </p>
      <p class="countdown" aria-live="off">{{ formatClock(position.stepRemaining) }}</p>
      <p v-if="cheer" class="cheer" aria-live="off">{{ cheer }}</p>
      <div v-if="rampFailureState.kind === 'asking'" class="ramp-failure" role="alert">
        <p>
          Stufe nicht mehr geschafft? Der Test endet in
          <strong>{{ rampFailureState.secondsLeft }} s</strong>.
        </p>
        <div class="ramp-failure-actions">
          <button type="button" class="button" @click="emit('finish')">Test beenden</button>
          <button type="button" class="button button-ghost" @click="emit('keep-going')">
            Weiterfahren
          </button>
        </div>
      </div>
      <div class="step-bar" aria-hidden="true">
        <span :style="{ width: `${stepPercent}%` }"></span>
      </div>
    </div>

    <div class="now-side">
      <p v-if="nextText !== null" class="next">
        <span class="next-label">Danach</span>
        {{ nextText }}
      </p>
      <p v-else class="next"><span class="next-label">Danach</span>Fertig!</p>

      <div class="profile-wrap">
        <WorkoutProfile :steps="steps" class="profile" />
        <span class="marker" :style="{ left: `${progressPercent}%` }" aria-hidden="true"></span>
      </div>
      <p class="totals">
        <span>Gefahren {{ formatClock(elapsed) }}</span>
        <span>Noch {{ formatClock(position.totalSeconds - elapsed) }}</span>
      </p>
    </div>
  </div>
</template>

<style scoped>
.now {
  display: grid;
  gap: 16px;
}

@media (min-width: 900px) {
  .now {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    align-items: start;
  }
}

.now-main {
  padding: 16px;
  border: 3px solid var(--zone);
  background: var(--color-panel);
  text-align: center;
  transition: border-color 0.4s;
}

.now-main.paused .countdown {
  opacity: 0.55;
}

.step-label {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  text-align: left;
  margin: 0;
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 600;
}

.zone-name {
  display: inline-block;
  margin-left: 6px;
  white-space: nowrap;
  padding: 1px 12px 1px 6px;
  border-radius: var(--half-round);
  background: var(--zone);
  color: var(--color-ink);
}

/* Zone 1 ist dunkel: helle Schrift */
.zone-name.easy {
  color: var(--color-text);
}

.step-count {
  white-space: nowrap;
  color: var(--color-text-muted);
}

.target {
  margin: 12px 0 0;
  font-family: var(--font-heading);
  font-size: clamp(3.5rem, 16vw, 7rem);
  line-height: 1;
}

.unit {
  margin-left: 0.15em;
  font-family: var(--font-display);
  font-size: 0.3em;
  color: var(--color-text-muted);
}

.target-sub {
  margin: 4px 0 0;
  font-family: var(--font-display);
  font-size: 1rem;
  color: var(--color-text-muted);
}

.countdown {
  margin: 16px 0 8px;
  font-family: var(--font-display);
  font-size: clamp(2.6rem, 12vw, 5rem);
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.cheer {
  min-height: 2.8em;
  margin: 0 0 12px;
  padding: 8px 32px 8px 12px;
  font-family: var(--font-heading);
  font-size: clamp(1.05rem, 4vw, 1.5rem);
  line-height: 1.25;
  color: var(--color-ink);
  background: var(--color-hot);
  border-radius: var(--half-round);
}

.step-bar {
  height: 8px;
  background: var(--color-panel-raised);
}

.step-bar span {
  display: block;
  height: 100%;
  background: var(--zone);
}

.next {
  margin: 0 0 12px;
  padding: 10px 12px;
  background: var(--color-panel);
  font-family: var(--font-display);
  font-size: 1rem;
}

.next-label {
  display: block;
  margin-bottom: 2px;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.profile-wrap {
  position: relative;
}

.profile {
  height: 72px;
}

.marker {
  position: absolute;
  top: -4px;
  bottom: -4px;
  width: 3px;
  margin-left: -1px;
  background: var(--color-text);
}

.totals {
  display: flex;
  justify-content: space-between;
  margin: 8px 0 0;
  font-family: var(--font-display);
  font-size: 0.95rem;
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.ramp-failure {
  margin: 0 0 12px;
  padding: 12px;
  border: 2px solid var(--color-hot);
  background: var(--color-panel-raised);
}

.ramp-failure p {
  margin: 0 0 10px;
  font-size: 1.15rem;
}

.ramp-failure-actions {
  display: flex;
  gap: 10px;
}

.ramp-failure-actions .button {
  flex: 1;
}

.live {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin: 12px 0 0;
  font-family: var(--font-display);
  font-size: 1.4rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.live small {
  margin-left: 2px;
  font-size: 0.55em;
  font-weight: 400;
  color: var(--color-text-muted);
}

.live-power.ok {
  color: #35b86b;
}

.live-power.low,
.live-power.high {
  color: #f4c430;
}
</style>

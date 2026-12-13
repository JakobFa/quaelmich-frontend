<script setup lang="ts">
import { formatDuration } from '../plan/weeks'
import type { ExtraRide } from '../types/plan'

/** Fahrten des Tages, die nicht automatisch zugeordnet wurden: "Welche Fahrt war dieses Training?" */
defineProps<{ candidates: ExtraRide[]; saving: boolean }>()
const emit = defineEmits<{ assign: [ride: ExtraRide] }>()

function describeRide(ride: ExtraRide) {
  const parts = [ride.durationMinutes ? formatDuration(ride.durationMinutes) : null]
  if (ride.distanceKm) parts.push(`${ride.distanceKm.toLocaleString('de-DE')} km`)
  if (ride.tss)
    parts.push(`${ride.tssFromHeartRate || ride.tssFromDuration ? '≈' : ''}${ride.tss} TSS`)
  return parts.filter(Boolean).join(' · ')
}
</script>

<template>
  <div class="panel assign">
    <p class="assign-title">Welche Fahrt war dieses Training?</p>
    <p class="hint">
      <template v-if="candidates.length === 1">An diesem Tag gibt es eine Fahrt.</template>
      <template v-else>An diesem Tag gibt es {{ candidates.length }} Fahrten.</template>
      Automatisch abgehakt werden nur Fahrten auf der Rolle, die genau zum Plan passen – draußen
      entscheidest du. War es dein Training, sucht quaelmich die Intervalle in der Fahrt, auch mit
      An- und Abfahrt.
    </p>
    <ul class="assign-list">
      <li v-for="ride in candidates" :key="ride.id">
        <span>{{ describeRide(ride) }}</span>
        <button
          type="button"
          class="button button-ghost"
          :disabled="saving"
          @click="emit('assign', ride)"
        >
          Das war's
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.panel {
  margin-bottom: 16px;
}

.assign-title {
  margin: 0 0 6px;
  font-weight: 700;
}

.assign .hint {
  margin: 0 0 12px;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.assign-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.assign-list li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  padding: 8px 10px;
  border-left: 6px solid var(--color-hot);
  background: var(--color-ink);
  font-family: var(--font-display);
  font-weight: 600;
}
</style>

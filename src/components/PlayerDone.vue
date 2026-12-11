<script setup lang="ts">
import RampTestResultPanel from './RampTestResult.vue'
import { RAMP_TEST_DONE } from '../plan/cheer'
import { formatClock } from '../plan/player'
import type { RampTestResult } from '../plan/rampTest'
import type { RideSummary } from '../trainer/recording'
import type { Athlete } from '../types/athlete'

export type StravaState = 'idle' | 'sending' | 'done' | 'processing' | 'duplicate' | 'failed'

/**
 * Am Ende der Fahrt: Zusammenfassung, Ergebnis des Rampentests, Stand des Strava-Uploads und die Knöpfe zum
 * Abhaken, Hochladen und Speichern. Was die Knöpfe tun, entscheidet der Player.
 */
defineProps<{
  elapsed: number
  summary: RideSummary | null
  isRampTest: boolean
  rampResult: RampTestResult | null
  athlete: Athlete | null
  fromPlan: boolean
  backLink: string
  loggedIn: boolean
  stravaState: StravaState
  stravaActivityId: number | null
  stravaReady: boolean
  riddenSaved: boolean
  marking: boolean
  markError: boolean
  saving: boolean
  saved: boolean
  saveError: boolean
}>()
const emit = defineEmits<{
  adopted: [athlete: Athlete]
  'mark-done': []
  'send-to-strava': []
  'save-recording': []
}>()
</script>

<template>
  <div class="panel done" role="status">
    <p class="done-title">Geschafft.</p>
    <p v-if="isRampTest" class="cheer-done">{{ RAMP_TEST_DONE }}</p>
    <p>{{ formatClock(summary ? summary.seconds : elapsed) }} gefahren.</p>
    <RampTestResultPanel
      v-if="rampResult"
      :result="rampResult"
      :athlete="athlete"
      @adopted="emit('adopted', $event)"
    />
    <p v-else-if="isRampTest" class="save-hint">
      {{
        summary?.avgPower != null
          ? 'In der Aufzeichnung ist keine Rampe bis zum Ende zu erkennen – dann gibt es keine neue FTP.'
          : 'Ohne Watt vom Trainer kein Ergebnis. Lädst du die Fahrt hoch (Strava oder intervals.icu), rechnet quaelmich die FTP daraus aus.'
      }}
    </p>
    <template v-if="summary">
      <p class="ride-summary">
        <span v-if="summary.avgPower !== null">Ø {{ summary.avgPower }} W</span>
        <span v-if="summary.normalizedPower !== null">NP {{ summary.normalizedPower }} W</span>
        <span v-if="summary.avgCadence !== null">Ø {{ summary.avgCadence }} rpm</span>
        <span v-if="summary.avgHeartRate !== null">Ø {{ summary.avgHeartRate }} bpm</span>
        <span v-if="summary.distanceKm !== null">
          {{ summary.distanceKm.toLocaleString('de-DE', { maximumFractionDigits: 1 }) }} km
        </span>
      </p>
      <p v-if="stravaState === 'sending'" class="save-hint" role="status">
        Lade die Fahrt zu Strava hoch …
      </p>
      <p v-else-if="stravaState === 'done'" class="save-hint" role="status">
        ✓ Bei Strava hochgeladen.
        <a
          v-if="stravaActivityId"
          :href="`https://www.strava.com/activities/${stravaActivityId}`"
          target="_blank"
          rel="noopener"
          >Fahrt ansehen</a
        >
      </p>
      <p v-else-if="stravaState === 'processing'" class="save-hint" role="status">
        Strava verarbeitet die Fahrt noch – sie erscheint gleich in deinem Feed.
      </p>
      <p v-else-if="stravaState === 'duplicate'" class="save-hint" role="status">
        Diese Fahrt ist schon bei Strava.
      </p>
      <p v-else-if="stravaState === 'failed'" class="error" role="alert">
        Der Upload zu Strava hat nicht geklappt. Du kannst es nochmal versuchen oder die Datei
        speichern.
      </p>
      <p v-else-if="!loggedIn" class="save-hint">
        Zum Speichern der Fahrt musst du eingeloggt sein.
      </p>
      <p v-else-if="!stravaReady" class="save-hint">
        Lade die Datei bei Strava oder intervals.icu hoch – dann ordnet quaelmich die Fahrt wie jede
        andere zu.
      </p>
    </template>
    <p v-if="riddenSaved" class="save-hint" role="status">
      ✓ Im Plan als erledigt eingetragen. Die Fahrt wird automatisch zugeordnet, sobald sie bei
      Strava oder intervals.icu ist – ohne Nachfrage.
    </p>
    <div class="done-actions">
      <button
        v-if="fromPlan && !riddenSaved"
        type="button"
        class="button"
        :disabled="marking"
        @click="emit('mark-done')"
      >
        Als erledigt abhaken
      </button>
      <button
        v-if="summary && stravaReady && (stravaState === 'idle' || stravaState === 'failed')"
        type="button"
        class="button"
        @click="emit('send-to-strava')"
      >
        {{ stravaState === 'failed' ? 'Nochmal zu Strava' : 'An Strava senden' }}
      </button>
      <button
        v-if="summary && loggedIn"
        type="button"
        class="button"
        :class="{ 'button-ghost': fromPlan || stravaReady }"
        :disabled="saving"
        @click="emit('save-recording')"
      >
        {{ saved ? '✓ Fahrt gespeichert' : 'Fahrt als .fit speichern' }}
      </button>
      <RouterLink :to="backLink" class="button button-ghost">Zurück</RouterLink>
    </div>
    <p v-if="markError" class="error" role="alert">Abhaken hat nicht geklappt.</p>
    <p v-if="saveError" class="error" role="alert">Speichern hat nicht geklappt.</p>
  </div>
</template>

<style scoped>
.cheer-done {
  font-family: var(--font-heading);
  font-size: 1.2rem;
  color: var(--color-hot);
}

.done-title {
  margin: 0 0 4px;
  font-family: var(--font-heading);
  font-size: 2.4rem;
  color: var(--color-hot);
}

.done p {
  margin: 0;
}

.done-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.ride-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin-top: 8px !important;
  font-family: var(--font-display);
  font-weight: 700;
}

.save-hint {
  margin-top: 8px !important;
  font-size: 0.8rem;
  color: var(--color-text-muted);
}

.error {
  margin: 12px 0 0;
  color: var(--color-hot);
}
</style>

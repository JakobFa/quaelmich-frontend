<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import {
  assignRide,
  confirmActivity,
  getCandidateRides,
  downloadPlannedWorkoutFit,
  getMyAthlete,
  getRampTest,
  getRideDetails,
  getRoute,
  getPlannedWorkout,
  skipPlannedWorkout,
  undoSkipPlannedWorkout,
  updateProgress,
} from '../api'
import LoadingNotice from '../components/LoadingNotice.vue'
import OutdoorDistance from '../components/OutdoorDistance.vue'
import RideAssign from '../components/RideAssign.vue'
import RideComparison from '../components/RideComparison.vue'
import SkippedNotice from '../components/SkippedNotice.vue'
import WorkoutCustomize from '../components/WorkoutCustomize.vue'
import WorkoutProgress from '../components/WorkoutProgress.vue'
import type { RampTestResult } from '../plan/rampTest'
import WorkoutPurpose from '../components/WorkoutPurpose.vue'
import WorkoutProfile from '../components/WorkoutProfile.vue'
import WorkoutSteps from '../components/WorkoutSteps.vue'
import {
  eventFooter,
  measuredStats,
  plannedOverlay,
  rideChart,
  type RideDetails,
} from '../plan/storyOverlay'
import { formatDuration, toIsoDate } from '../plan/weeks'
import { heartRateZonesOf } from '../plan/heartRate'
import { isHeartRateMode, type Athlete } from '../types/athlete'
import {
  phaseLabels,
  type SkipReason,
  type ExtraRide,
  type IntervalAccuracy,
  type PlannedWorkout,
  type SteadyHold,
} from '../types/plan'
import { workoutTypeLabels } from '../types/workout'

const route = useRoute()
const planned = ref<PlannedWorkout | null>(null)
const athlete = ref<Athlete | null>(null)
const ftp = computed(() => athlete.value?.ftp ?? null)

/** Auswertung der Fahrt (aus den Panels), für Soll gegen Ist im Story-Overlay */
const rideAnalysis = ref<{ accuracy: IntervalAccuracy } | { hold: SteadyHold } | null>(null)
// andere oder keine Fahrt zugeordnet: die alte Auswertung gilt nicht mehr (die Panels laden neu)
watch(
  () => planned.value?.actual,
  () => {
    rideAnalysis.value = null
  },
)
/** Gefahrene Route (nur draußen), für das Story-Overlay */
const rideRoute = ref<[number, number][] | null>(null)
watch(
  () => [planned.value?.id, planned.value?.actual] as const,
  async ([id, actual]) => {
    rideRoute.value = null
    if (!id || !actual) return
    try {
      const points = await getRoute(id)
      if (planned.value?.id === id && planned.value.actual === actual) rideRoute.value = points
    } catch {
      // ohne Route gibt es das Overlay trotzdem
    }
  },
)
/** Puls, Kalorien und Leistung der Fahrt, für das Story-Overlay: zeigen, dass die Einheit gefahren ist */
const rideDetails = ref<RideDetails | null>(null)
watch(
  () => [planned.value?.id, planned.value?.actual] as const,
  async ([id, actual]) => {
    rideDetails.value = null
    if (!id || !actual) return
    try {
      const details = await getRideDetails(id)
      if (planned.value?.id === id && planned.value.actual === actual) rideDetails.value = details
    } catch {
      // ohne die Werte gibt es das Overlay trotzdem
    }
  },
)
const storyOverlay = computed(() => {
  if (!planned.value) return null
  const overlay = plannedOverlay(
    planned.value,
    eventFooter(athlete.value?.event?.name, athlete.value?.event?.date, toIsoDate(new Date())),
  )
  if (!overlay) return overlay
  const measured = measuredStats(rideDetails.value)
  const withMeasured = measured ? { ...overlay, measured } : overlay
  const withRoute = rideRoute.value ? { ...withMeasured, route: rideRoute.value } : withMeasured
  if (!rideAnalysis.value) return withRoute
  return { ...withRoute, ride: rideChart(planned.value.workout.steps ?? [], rideAnalysis.value) }
})
/** Im Puls-Modus Pulsbereiche, sonst null (= nach Watt) */
const heartRate = computed(() =>
  isHeartRateMode(athlete.value) ? heartRateZonesOf(athlete.value) : null,
)
const loading = ref(true)
const failed = ref(false)
const saving = ref(false)
const saveError = ref(false)
const downloading = ref(false)
const downloadError = ref(false)

async function download() {
  if (!planned.value) return
  downloading.value = true
  downloadError.value = false
  try {
    await downloadPlannedWorkoutFit(planned.value.id)
  } catch {
    downloadError.value = true
  } finally {
    downloading.value = false
  }
}

/** Rampentest gefahren: Ergebnis aus der zugeordneten Fahrt */
const rampTest = ref<RampTestResult | null>(null)

async function loadRampTest() {
  if (planned.value?.workout.type !== 'FTP_TEST' || !planned.value.actual) return
  try {
    rampTest.value = await getRampTest(planned.value.id)
  } catch {
    rampTest.value = null // dann eben ohne Ergebnis
  }
}

onMounted(async () => {
  try {
    planned.value = await getPlannedWorkout(Number(route.params.id))
    athlete.value = await getMyAthlete()
    loadCandidates()
    loadRampTest()
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
})

// ---------- Fahrt selbst zuordnen ----------

/** Fahrten des Tages, die nicht automatisch zugeordnet wurden */
const candidates = ref<ExtraRide[]>([])

async function loadCandidates() {
  if (!planned.value || planned.value.actual) {
    candidates.value = []
    return
  }
  try {
    candidates.value = await getCandidateRides(planned.value.id)
  } catch {
    candidates.value = [] // ohne Vorschläge geht es auch
  }
}

async function assign(ride: ExtraRide) {
  if (!planned.value) return
  saving.value = true
  saveError.value = false
  try {
    planned.value = await assignRide(planned.value.id, ride.id)
    candidates.value = []
  } catch {
    saveError.value = true
  } finally {
    saving.value = false
  }
}

async function save(completed: boolean, rating: number | null) {
  if (!planned.value) return
  saving.value = true
  saveError.value = false
  try {
    planned.value = await updateProgress(planned.value.id, completed, rating)
  } catch {
    saveError.value = true
  } finally {
    saving.value = false
  }
}

async function confirm(matchesPlan: boolean) {
  if (!planned.value) return
  saving.value = true
  saveError.value = false
  try {
    planned.value = await confirmActivity(planned.value.id, matchesPlan)
    // "Nein": die Fahrt ist jetzt eine Zusatzfahrt – und lässt sich unten bei Bedarf doch zuordnen
    if (!matchesPlan) loadCandidates()
  } catch {
    saveError.value = true
  } finally {
    saving.value = false
  }
}

// ---------- Nicht gemacht ----------

const skipOpen = ref(false)

async function skip(reason: SkipReason | null) {
  if (!planned.value) return
  saving.value = true
  saveError.value = false
  try {
    planned.value =
      reason === null
        ? await undoSkipPlannedWorkout(planned.value.id)
        : await skipPlannedWorkout(planned.value.id, reason)
    skipOpen.value = false
  } catch {
    saveError.value = true
  } finally {
    saving.value = false
  }
}

function toggleCompleted() {
  if (!planned.value) return
  save(!planned.value.completed, planned.value.rating)
}

function rate(value: number) {
  save(true, value)
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('de-DE', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}
</script>

<template>
  <section>
    <RouterLink to="/plan" class="back">← Zurück zum Plan</RouterLink>

    <LoadingNotice v-if="loading" label="Lädt das Workout …" />

    <div v-else-if="failed || !planned" class="panel" role="alert">
      <p class="error">
        Dieses Workout gibt es nicht (mehr). Vielleicht wurde der Plan neu erstellt?
      </p>
    </div>

    <template v-else>
      <p class="kicker">{{ formatDate(planned.date) }} · {{ phaseLabels[planned.phase] }}</p>
      <p class="type">{{ workoutTypeLabels[planned.workout.type] }}</p>
      <h2 class="headline">{{ planned.workout.title }}</h2>
      <p class="description">{{ planned.workout.description }}</p>
      <WorkoutPurpose :type="planned.workout.type" :phase="planned.phase" />

      <!-- Für heute anpassen -->
      <!-- Nicht gemacht -->
      <SkippedNotice
        v-if="planned.skipReason"
        :planned="planned"
        :saving="saving"
        @updated="planned = $event"
        @undo="skip(null)"
      />

      <WorkoutCustomize
        v-if="planned.options && !planned.completed && !planned.skipReason"
        :planned="planned"
        :options="planned.options"
        @updated="planned = $event"
      />

      <div v-if="planned.adjustment" class="panel adjustment" role="note">
        <p class="adjustment-title">
          <template v-if="planned.aiDecided">✦ Von deiner KI · </template>↻ Statt
          {{ planned.adjustment.originalTitle }}
        </p>
        <p v-if="!planned.aiDecided">{{ planned.adjustment.note }}</p>
        <p v-else>
          Diese Einheit hat deine KI geplant. Änderst du sie hier, ist es deine Entscheidung.
        </p>
      </div>
      <p v-else-if="planned.aiDecided" class="ai-decided" role="note" data-test="ai-decided">
        ✦ Von deiner KI geplant
      </p>

      <dl class="facts">
        <div>
          <dt>Dauer</dt>
          <dd>{{ formatDuration(planned.workout.durationInMinutes) }}</dd>
        </div>
        <div>
          <dt>TSS</dt>
          <dd>{{ planned.workout.tss }}</dd>
        </div>
        <div v-if="heartRate">
          <dt>Max-Puls</dt>
          <dd>{{ heartRate.maxHeartRate }} bpm</dd>
        </div>
        <div v-else-if="ftp">
          <dt>Deine FTP</dt>
          <dd>{{ ftp }} W</dd>
        </div>
      </dl>

      <WorkoutProfile :steps="planned.workout.steps" class="profile" />

      <RouterLink
        v-if="!planned.completed && !planned.skipReason"
        :to="`/plan/${planned.id}/fahren`"
        class="button play-link"
      >
        Jetzt in der App fahren
      </RouterLink>

      <OutdoorDistance
        v-if="!planned.actual && !planned.skipReason"
        :workout="planned.workout"
        :athlete="athlete"
      />

      <!-- Fahrt des Tages selbst zuordnen, wenn sie nicht automatisch erkannt wurde -->
      <RideAssign
        v-if="!planned.actual && candidates.length > 0"
        :candidates="candidates"
        :saving="saving"
        @assign="assign"
      />

      <!-- Geplant vs. tatsächlich gefahren (aus intervals.icu) -->
      <RideComparison
        v-if="planned.actual"
        :planned="planned"
        :actual="planned.actual"
        :story-overlay="storyOverlay"
        :ramp-test="rampTest"
        :athlete="athlete"
        :saving="saving"
        @adopted="athlete = $event"
        @analysis="rideAnalysis = $event"
        @confirm="confirm"
      />

      <!-- Abhaken & bewerten -->
      <WorkoutProgress
        v-model:skip-open="skipOpen"
        :planned="planned"
        :saving="saving"
        :save-error="saveError"
        @toggle-completed="toggleCompleted"
        @rate="rate"
        @skip="skip"
      />

      <div class="download">
        <button type="button" class="button button-ghost" :disabled="downloading" @click="download">
          {{ downloading ? 'Lädt …' : '.fit herunterladen' }}
        </button>
        <p v-if="downloadError" class="error" role="alert">Download hat nicht geklappt.</p>
        <p v-if="heartRate">
          Für Garmin, Wahoo &amp; Co. – mit Pulsbereichen in bpm. Kurze, harte Abschnitte haben kein
          Pulsziel: Dafür reagiert der Puls zu langsam, fahr sie nach Gefühl.
        </p>
        <p v-else>
          Für Garmin, Wahoo &amp; Co. – die Leistung ist in % FTP angegeben, dein Radcomputer
          rechnet mit deiner dort eingestellten FTP in Watt um.
        </p>
      </div>

      <div class="panel">
        <h3 class="panel-title">Abschnitte</h3>
        <WorkoutSteps :steps="planned.workout.steps" :ftp="ftp" :heart-rate="heartRate" />
      </div>
    </template>
  </section>
</template>

<style scoped>
.back {
  display: inline-block;
  margin-bottom: 12px;
  font-family: var(--font-display);
  font-size: 0.95rem;
  color: var(--color-text-muted);
  text-decoration: none;
}

.back:hover {
  color: var(--color-lilac);
}

.type {
  margin: 16px 0 0;
  font-family: var(--font-display);
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-lilac);
}

.headline {
  font-family: var(--font-heading);
  font-weight: 400; /* Bowlby One gibt es nur in einer Stärke */
  margin: 2px 0 8px;
  font-size: clamp(1.8rem, 6vw, 2.6rem);
  line-height: 1.2;
}

.description {
  max-width: 60ch;
  margin: 0 0 16px;
  color: var(--color-text-muted);
}

.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
  margin: 0 0 16px;
}

.facts div {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.facts dt {
  color: var(--color-text-muted);
}

.facts dd {
  margin: 0;
  font-weight: 700;
}

.profile {
  height: 96px;
  margin-bottom: 24px;
}

.play-link {
  display: block;
  margin-bottom: 24px;
  padding: 14px;
  text-align: center;
  font-size: 1.1rem;
}

.panel {
  margin-bottom: 16px;
}

.error {
  margin: 12px 0 0;
  color: var(--color-hot);
}

/* ---------- Angepasst ---------- */

.ai-decided {
  margin: 0 0 12px;
  font-family: var(--font-display);
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-lilac);
}

.adjustment p {
  margin: 0;
  color: var(--color-text-muted);
}

.adjustment .adjustment-title {
  margin-bottom: 4px;
  font-family: var(--font-display);
  font-weight: 600;
  color: var(--color-lilac);
}

.download {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 20px;
  margin-bottom: 16px;
}

.download p {
  flex: 1;
  min-width: 220px;
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}
</style>

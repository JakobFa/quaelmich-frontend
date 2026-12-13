<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import {
  downloadRecordingFit,
  getMyAthlete,
  getPlannedWorkout,
  getStravaStatus,
  getWorkout,
  markRiddenInPlayer,
  updateProgress,
  uploadRecordingToStrava,
} from '../api'
import { auth } from '../auth'
import LoadingNotice from '../components/LoadingNotice.vue'
import PlayerDone, { type StravaState } from '../components/PlayerDone.vue'
import PlayerNow from '../components/PlayerNow.vue'
import TrainerPanel from '../components/TrainerPanel.vue'
import { rampTestCheer } from '../plan/cheer'
import { Beeper } from '../plan/beeper'
import { RampFailureWatch, type RampFailureState } from '../plan/rampFailure'
import { evaluateRampTest, type RampTestResult } from '../plan/rampTest'
import { formatRange, heartRateZonesOf, targetForStep } from '../plan/heartRate'
import {
  formatClock,
  nextStepStart,
  percentAt,
  positionAt,
  previousStepStart,
} from '../plan/player'
import { ScreenLock } from '../plan/screenLock'
import { powerZoneFor } from '../plan/zones'
import { trainer, type TrainerValues } from '../trainer/connection'
import { RideRecorder, summarize, type Recording, type RideSummary } from '../trainer/recording'
import { isHeartRateMode, type Athlete } from '../types/athlete'
import type { StepKind, Workout, WorkoutStep } from '../types/workout'

/** Abgespielt wird entweder ein Workout aus dem Plan (/plan/:id/fahren) oder aus der Bibliothek */
const route = useRoute()
const router = useRouter()
const fromPlan = route.name === 'planned-workout-player'
const id = Number(route.params.id)
const backLink = fromPlan ? `/plan/${id}` : `/workouts/${id}`

const workout = ref<Workout | null>(null)
const athlete = ref<Athlete | null>(null)
const loading = ref(true)
const failed = ref(false)

const ftp = computed(() => athlete.value?.ftp ?? null)
const heartRate = computed(() =>
  isHeartRateMode(athlete.value) ? heartRateZonesOf(athlete.value) : null,
)
const steps = computed<WorkoutStep[]>(() => workout.value?.steps ?? [])

const kindLabels: Record<StepKind, string> = {
  WARMUP: 'Aufwärmen',
  STEADY: 'Gleichmäßig',
  INTERVAL: 'Intervall',
  RECOVERY: 'Pause',
  COOLDOWN: 'Ausfahren',
}

// ---------- Zeit ----------

const elapsed = ref(0)
const running = ref(false)
let startedAt = 0
let elapsedAtStart = 0
let timer: ReturnType<typeof setInterval> | undefined

const position = computed(() => positionAt(steps.value, elapsed.value))
const current = computed(() => steps.value[position.value.index] ?? null)
const next = computed(() => steps.value[position.value.index + 1] ?? null)
const progressPercent = computed(() =>
  position.value.totalSeconds ? (elapsed.value / position.value.totalSeconds) * 100 : 0,
)
const stepPercent = computed(() =>
  current.value ? (position.value.stepElapsed / current.value.durationSeconds) * 100 : 100,
)

function tick() {
  elapsed.value = Math.min(
    elapsedAtStart + (performance.now() - startedAt) / 1000,
    position.value.totalSeconds,
  )
  if (deviceConnected.value) {
    const values = trainer.values()
    recorder.record(Date.now(), values)
    recordedSeconds.value = recorder.samples.length
    watchRampFailure(values)
  }
}

function start() {
  if (position.value.finished) return
  unlockAudio()
  startedAt = performance.now()
  elapsedAtStart = elapsed.value
  running.value = true
  timer = setInterval(tick, 200)
  keepScreenOn()
  trainer.resumeTrainer()
}

function pause() {
  running.value = false
  resetRampFailure()
  clearInterval(timer)
  releaseScreen()
  trainer.pauseTrainer()
  remember()
}

function toggle() {
  if (running.value) pause()
  else start()
}

/** Springen, ohne Start/Pause zu ändern */
function jumpTo(seconds: number) {
  elapsed.value = Math.max(0, Math.min(seconds, position.value.totalSeconds))
  startedAt = performance.now()
  elapsedAtStart = elapsed.value
  lastSecond = Infinity
  resetRampFailure()
  if (position.value.finished) finish()
  else remember()
}

function restart() {
  pause()
  recorder = new RideRecorder()
  recordedSeconds.value = 0
  jumpTo(0)
}

// ---------- Ziel im Moment ----------

const percentNow = computed(() =>
  current.value ? percentAt(current.value, position.value.stepElapsed) : 0,
)

/** Großes Ziel: Puls (im Puls-Modus), sonst Watt (mit FTP) oder % FTP */
function targetOf(step: WorkoutStep, percent: number) {
  if (heartRate.value) {
    const range = targetForStep(heartRate.value, step)
    return range
      ? { main: formatRange(range), unit: 'bpm', sub: `Zone ${range.zone}` }
      : { main: 'Vollgas', unit: '', sub: 'nach Gefühl – der Puls ist zu langsam' }
  }
  if (ftp.value) {
    return {
      main: String(wattsFor(percent)),
      unit: 'W',
      sub:
        `${percent} % FTP` + (intensity.value !== 100 ? ` · Intensität ${intensity.value} %` : ''),
    }
  }
  return { main: String(percent), unit: '% FTP', sub: 'Ohne FTP im Profil keine Watt' }
}

const zone = computed(() => powerZoneFor(percentNow.value))

const target = computed(() => (current.value ? targetOf(current.value, percentNow.value) : null))

function describeNext(step: WorkoutStep) {
  const percent =
    step.powerStartPercent === step.powerEndPercent
      ? `${step.powerStartPercent} %`
      : `${step.powerStartPercent} → ${step.powerEndPercent} %`
  const goal = targetOf(step, step.powerStartPercent)
  const detail = heartRate.value ? `${goal.main} ${goal.unit}`.trim() : percent
  return `${kindLabels[step.kind]} · ${formatClock(step.durationSeconds)} · ${detail}`
}

// ---------- Trainer: ERG und Live-Werte ----------

const live = trainer.state
const deviceConnected = computed(
  () => live.trainerStatus !== 'none' || live.heartRateStatus !== 'none',
)
/** Workouts, die man nicht in ERG fährt: bei Sprints gibt man selbst alles (den Rampentest schon – im ERG) */
const FREE_RIDE_TYPES = ['SPRINT']
const isRampTest = computed(() => workout.value?.type === 'FTP_TEST')
/** Ergebnis des Rampentests aus der Aufzeichnung; null = keine Watt oder keine Rampe erkannt */
const rampResult = ref<RampTestResult | null>(null)
const ergOn = ref(true)
/** alle Ziele etwas leichter oder härter, wenn die Beine heute nicht (oder besonders gut) wollen */
const intensity = ref(100)
const canErg = computed(() => live.trainerKind === 'SMART' && ftp.value !== null)

function wattsFor(percent: number) {
  return Math.round((ftp.value! * percent * intensity.value) / 10000)
}

const ergWatts = computed(() => (current.value && ftp.value ? wattsFor(percentNow.value) : null))

watch(
  [ergWatts, ergOn, canErg, () => live.trainerStatus],
  () => {
    if (canErg.value) trainer.setTarget(ergOn.value ? ergWatts.value : null)
  },
  { immediate: true },
)

function changeIntensity(step: number) {
  intensity.value = Math.min(150, Math.max(50, intensity.value + step))
}

/** Ist im Vergleich zum Ziel: knapp daneben ist ok (±5 %) */
const powerVerdict = computed(() => {
  if (live.power === null || heartRate.value || !ftp.value || !current.value) return ''
  const goal = ergWatts.value!
  if (live.power < goal * 0.95) return 'low'
  if (live.power > goal * 1.05) return 'high'
  return 'ok'
})

// ---------- Aufzeichnen ----------

const recordingKey = `quaelmich-recording-${fromPlan ? 'plan' : 'workout'}-${id}`
let recorder = new RideRecorder()
const recordedSeconds = ref(0)
const summary = ref<RideSummary | null>(null)
const saving = ref(false)
const saveError = ref(false)
const saved = ref(false)

function rememberRecording() {
  try {
    const recording = recorder.toJSON()
    if (recording) localStorage.setItem(recordingKey, JSON.stringify(recording))
    else localStorage.removeItem(recordingKey)
  } catch {
    // ohne Speicher geht es auch – dann ist die Aufzeichnung nach dem Neuladen weg
  }
}

function restoreRecording() {
  try {
    const saved = localStorage.getItem(recordingKey)
    recorder = new RideRecorder(saved ? (JSON.parse(saved) as Recording) : null)
  } catch {
    recorder = new RideRecorder()
  }
  recordedSeconds.value = recorder.samples.length
}

async function saveRecording() {
  const recording = recorder.toJSON()
  if (!recording || !workout.value) return
  saving.value = true
  saveError.value = false
  try {
    await downloadRecordingFit(recording, workout.value.title)
    saved.value = true
  } catch {
    saveError.value = true
  } finally {
    saving.value = false
  }
}

// ---------- Strava ----------

const stravaState = ref<StravaState>('idle')
const stravaActivityId = ref<number | null>(null)
/** Strava ist verbunden und darf Fahrten anlegen – dann gibt es den Upload (auf Wunsch automatisch) */
const stravaReady = ref(false)

const stravaOutcomes = {
  DONE: 'done',
  PROCESSING: 'processing',
  DUPLICATE: 'duplicate',
  FAILED: 'failed',
} as const

async function sendToStrava() {
  const recording = recorder.toJSON()
  if (!recording || !workout.value) return
  stravaState.value = 'sending'
  try {
    const result = await uploadRecordingToStrava(recording, workout.value.title)
    stravaActivityId.value = result.activityId
    stravaState.value = stravaOutcomes[result.outcome]
  } catch {
    stravaState.value = 'failed'
  }
}

/** Am Ende der Fahrt: lädt automatisch hoch, wenn der Nutzer das bei Strava eingeschaltet hat */
async function uploadAfterRide() {
  if (!auth.isLoggedIn.value || !recorder.hasData) return
  try {
    const status = await getStravaStatus()
    stravaReady.value = status.connected && status.canWriteActivities === true
    if (stravaReady.value && status.uploadRides) await sendToStrava()
  } catch {
    // ohne Strava-Status bleibt es beim Speichern der Datei
  }
}

// ---------- Töne: 3-2-1 vor jedem Wechsel ----------

const soundOn = ref(true)
const beeper = new Beeper()
let lastSecond = Infinity

/** Browser erlauben Ton erst nach einem Klick – deshalb beim Start */
function unlockAudio() {
  beeper.unlock()
}

function beep(frequency: number, seconds: number) {
  if (soundOn.value) beeper.beep(frequency, seconds)
}

watch(
  () => Math.ceil(position.value.stepRemaining),
  (second) => {
    if (!running.value) return
    if (second < lastSecond && second >= 1 && second <= 3) beep(660, 0.12)
    lastSecond = second
  },
)

watch(
  () => position.value.index,
  (index, before) => {
    if (!running.value || index <= before) return
    beep(990, 0.4)
    lastSecond = Infinity
    if (position.value.finished) finish()
  },
)

// ---------- Bildschirm anlassen ----------

const screenLock = new ScreenLock()

function keepScreenOn() {
  void screenLock.keepOn()
}

function releaseScreen() {
  screenLock.release()
}

/** Beim Zurückwechseln in den Tab geht die Sperre verloren – neu anfordern */
function onVisibility() {
  if (document.visibilityState === 'visible' && running.value) keepScreenOn()
}

// ---------- Vollbild ----------

const canFullscreen =
  typeof document !== 'undefined' && !!document.documentElement.requestFullscreen
const stage = ref<HTMLElement | null>(null)

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void stage.value?.requestFullscreen().catch(() => undefined)
}

// ---------- Weitermachen nach Neuladen (nur in diesem Browser) ----------

const storageKey = `quaelmich-player-${fromPlan ? 'plan' : 'workout'}-${id}`

function remember() {
  try {
    if (elapsed.value > 0 && !position.value.finished) {
      localStorage.setItem(storageKey, String(Math.floor(elapsed.value)))
    } else {
      localStorage.removeItem(storageKey)
    }
  } catch {
    // ohne Speicher geht es auch
  }
  rememberRecording()
}

function restore() {
  try {
    const saved = Number(localStorage.getItem(storageKey))
    if (saved > 0 && saved < position.value.totalSeconds) {
      elapsed.value = saved
      restoreRecording()
    } else {
      localStorage.removeItem(recordingKey) // alte Aufzeichnung gehört zu einer früheren Fahrt
    }
  } catch {
    // ohne Speicher geht es auch
  }
}

let rememberTimer: ReturnType<typeof setInterval> | undefined

// ---------- Fertig ----------

const finished = ref(false)

/** Anfeuerung im Rampentest: Text je nach Stufe, Sekunden und Watt */
const cheer = computed(() =>
  isRampTest.value && !finished.value
    ? rampTestCheer({
        steps: steps.value,
        position: position.value,
        elapsed: elapsed.value,
        running: running.value,
        verdict: powerVerdict.value,
      })
    : '',
)

/** Rampentest: Stufe nicht mehr geschafft? Erst fragen, ohne Antwort endet der Test von selbst */
const rampFailure = new RampFailureWatch()
const rampFailureState = ref<RampFailureState>({ kind: 'ok' })

function watchRampFailure(values: TrainerValues) {
  if (!isRampTest.value || finished.value) return
  const state = rampFailure.update({
    now: performance.now(),
    inRamp: running.value && current.value?.kind === 'INTERVAL',
    stepElapsed: position.value.stepElapsed,
    target: heartRate.value ? null : ergWatts.value,
    power: values.power,
    cadence: values.cadence,
  })
  if (state.kind === 'asking' && rampFailureState.value.kind !== 'asking') beep(440, 0.5)
  rampFailureState.value = state
  if (state.kind === 'over') finish()
}

function resetRampFailure() {
  rampFailure.reset()
  rampFailureState.value = { kind: 'ok' }
}

function keepGoing() {
  rampFailure.dismiss(performance.now())
  rampFailureState.value = { kind: 'ok' }
}

const marking = ref(false)
const markError = ref(false)
/** Im Plan als erledigt eingetragen, weil die Fahrt im Player aufgezeichnet wurde */
const riddenSaved = ref(false)

/**
 * Aus dem Plan gefahren und aufgezeichnet: Dann ist klar, dass es dieses Training war – kein Abhaken nötig, die
 * Fahrt bei Strava bzw. intervals.icu wird später ohne Nachfrage zugeordnet.
 */
async function saveRideInPlan() {
  const recording = recorder.toJSON()
  if (!fromPlan || !auth.isLoggedIn.value || !recording) return
  try {
    await markRiddenInPlayer(id, recording.startedAt)
    riddenSaved.value = true
  } catch {
    // dann bleibt das Abhaken per Knopf
  }
}

function finish() {
  pause()
  finished.value = true
  summary.value = recorder.hasData ? summarize(recorder.samples) : null
  if (isRampTest.value) {
    rampResult.value = evaluateRampTest(
      recorder.samples
        .map((sample) => sample.power)
        .filter((watts): watts is number => watts !== null),
    )
  }
  setTimeout(() => beep(1320, 0.6), 450)
  void saveRideInPlan()
  void uploadAfterRide()
}

async function markDone() {
  marking.value = true
  markError.value = false
  try {
    await updateProgress(id, true, null)
    await router.push(backLink)
  } catch {
    markError.value = true
  } finally {
    marking.value = false
  }
}

function onKey(event: KeyboardEvent) {
  if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
    event.preventDefault()
    toggle()
  }
}

onMounted(async () => {
  try {
    workout.value = fromPlan ? (await getPlannedWorkout(id)).workout : await getWorkout(id)
    ergOn.value = !FREE_RIDE_TYPES.includes(workout.value.type)
    if (auth.isLoggedIn.value) athlete.value = await getMyAthlete()
    restore()
  } catch {
    failed.value = !workout.value
  } finally {
    loading.value = false
  }
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('keydown', onKey)
  rememberTimer = setInterval(() => running.value && remember(), 5000)
})

onBeforeUnmount(() => {
  if (running.value) pause()
  trainer.pauseTrainer() // Verbindung bleibt, aber der Trainer hält kein Ziel mehr fest
  clearInterval(rememberTimer)
  document.removeEventListener('visibilitychange', onVisibility)
  window.removeEventListener('keydown', onKey)
  beeper.close()
})
</script>

<template>
  <section ref="stage" class="stage">
    <RouterLink :to="backLink" class="back">← Beenden</RouterLink>

    <LoadingNotice v-if="loading" label="Lädt das Workout …" />

    <div v-else-if="failed || !workout" class="panel" role="alert">
      <p class="error">Dieses Workout gibt es nicht (mehr).</p>
    </div>

    <template v-else>
      <p class="kicker">{{ workout.title }}</p>

      <PlayerDone
        v-if="finished"
        :elapsed="elapsed"
        :summary="summary"
        :is-ramp-test="isRampTest"
        :ramp-result="rampResult"
        :athlete="athlete"
        :from-plan="fromPlan"
        :back-link="backLink"
        :logged-in="auth.isLoggedIn.value"
        :strava-state="stravaState"
        :strava-activity-id="stravaActivityId"
        :strava-ready="stravaReady"
        :ridden-saved="riddenSaved"
        :marking="marking"
        :mark-error="markError"
        :saving="saving"
        :saved="saved"
        :save-error="saveError"
        @adopted="athlete = $event"
        @mark-done="markDone"
        @send-to-strava="sendToStrava"
        @save-recording="saveRecording"
      />

      <PlayerNow
        v-else
        :steps="steps"
        :position="position"
        :elapsed="elapsed"
        :running="running"
        :kind-label="current ? kindLabels[current.kind] : ''"
        :zone="zone"
        :target="target"
        :device-connected="deviceConnected"
        :live="live"
        :power-verdict="powerVerdict"
        :cheer="cheer"
        :ramp-failure-state="rampFailureState"
        :step-percent="stepPercent"
        :progress-percent="progressPercent"
        :next-text="next ? describeNext(next) : null"
        @finish="finish"
        @keep-going="keepGoing"
      />

      <div v-if="!finished" class="controls">
        <button
          type="button"
          class="button button-ghost"
          aria-label="Zurück zum Anfang des Abschnitts"
          @click="jumpTo(previousStepStart(steps, elapsed))"
        >
          Abschnitt zurück
        </button>
        <button type="button" class="button play" @click="toggle">
          {{ running ? 'Pause' : elapsed > 0 ? 'Weiter' : 'Los' }}
        </button>
        <button
          type="button"
          class="button button-ghost"
          aria-label="Zum nächsten Abschnitt"
          @click="jumpTo(nextStepStart(steps, elapsed))"
        >
          Abschnitt vor
        </button>
      </div>

      <button
        v-if="!finished && isRampTest && elapsed > 0"
        type="button"
        class="button stop-test"
        @click="finish"
      >
        ■ Geht nicht mehr – Test beenden
      </button>

      <TrainerPanel v-if="!finished" />

      <div v-if="!finished && (canErg || (deviceConnected && ftp))" class="erg">
        <button
          v-if="canErg"
          type="button"
          class="link"
          :aria-pressed="ergOn"
          @click="ergOn = !ergOn"
        >
          {{ ergOn ? 'ERG an' : 'ERG aus – frei fahren' }}
        </button>
        <span class="intensity">
          Intensität
          <button type="button" class="step" aria-label="Leichter" @click="changeIntensity(-1)">
            −
          </button>
          <strong>{{ intensity }} %</strong>
          <button type="button" class="step" aria-label="Härter" @click="changeIntensity(1)">
            +
          </button>
        </span>
      </div>

      <div v-if="!finished" class="extras">
        <button type="button" class="link" :aria-pressed="soundOn" @click="soundOn = !soundOn">
          {{ soundOn ? 'Ton an' : 'Ton aus' }}
        </button>
        <button v-if="canFullscreen" type="button" class="link" @click="toggleFullscreen">
          Vollbild
        </button>
        <button v-if="elapsed > 0 && !running" type="button" class="link" @click="restart">
          ↺ Von vorn
        </button>
        <button v-if="recordedSeconds > 0 && !running" type="button" class="link" @click="finish">
          ■ Beenden &amp; speichern
        </button>
      </div>
      <p v-if="!finished" class="hint">
        Der Bildschirm bleibt an, solange das Training läuft. Vor jedem Wechsel piept es 3-2-1.
        Leertaste = Start/Pause.
      </p>
    </template>
  </section>
</template>

<style scoped>
.stage {
  background: var(--color-ink);
}

.stage:fullscreen {
  overflow-y: auto;
  padding: 24px;
}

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

.controls {
  display: grid;
  grid-template-columns: 1fr 2fr 1fr;
  gap: 8px;
  margin-top: 16px;
}

.controls .button {
  padding: 16px 8px;
  font-size: 1.2rem;
}

/* Die drei Knöpfe ergeben zusammen eine runde Leiste */
.controls .button-ghost {
  padding-inline: 4px 14px;
  font-size: 1rem;
}

.controls .button:first-child {
  padding-inline: 14px 4px;
  border-radius: 999px 0 0 999px;
}

.controls .play {
  border-radius: 0;
  font-size: 1.3rem;
}

.extras {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  margin-top: 12px;
}

.link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-lilac);
  font-family: var(--font-display);
  font-size: 1rem;
  text-decoration: underline;
  cursor: pointer;
}

.hint {
  margin: 12px 0 0;
  font-size: 0.8rem;
  color: var(--color-text-muted);
}

.error {
  margin: 12px 0 0;
  color: var(--color-hot);
}

.stop-test {
  width: 100%;
  margin-top: 12px;
  padding: 14px 8px;
  font-size: 1.1rem;
  background: var(--color-hot);
}

.erg {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 20px;
  margin-top: 12px;
  font-family: var(--font-display);
  font-size: 1rem;
}

.intensity {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--color-text-muted);
}

.intensity strong {
  min-width: 3.5em;
  text-align: center;
  color: var(--color-text);
}

.step {
  width: 32px;
  height: 32px;
  border: 2px solid var(--color-panel-raised);
  border-radius: 50%;
  background: none;
  color: var(--color-text);
  font: inherit;
  font-size: 1.1rem;
  cursor: pointer;
}
</style>

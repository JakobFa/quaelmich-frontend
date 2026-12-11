<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'

import {
  generatePlan,
  getMyAthlete,
  getPlan,
  importActivities,
  getAiAssessment,
  getAiMode,
  getFormCurve,
  getHealthStatus,
  getProgress,
  pausePlan,
  resumePlan,
  type AiAssessment,
  type FormCurve,
  type HealthStatus,
  type Progress,
} from '../api'
import AiModeBanner from '../components/AiModeBanner.vue'
import FtpHint from '../components/FtpHint.vue'
import LoadingNotice from '../components/LoadingNotice.vue'
import AssessmentBadge from '../components/AssessmentBadge.vue'
import SeasonProfile from '../components/SeasonProfile.vue'
import SicknessPanel from '../components/SicknessPanel.vue'
import StatusStrip from '../components/StatusStrip.vue'
import StoryOverlayButton from '../components/StoryOverlayButton.vue'
import TodayPoster from '../components/TodayPoster.vue'
import WeekTimeEditor from '../components/WeekTimeEditor.vue'
import WeekStrip from '../components/WeekStrip.vue'
import WorkoutProfile from '../components/WorkoutProfile.vue'
import { missingFeedback, needsFeedback, pausedUntil } from '../plan/feedback'
import {
  formTile,
  ftpTile,
  recoveryTile,
  sleepGapNote,
  sleepTile,
  type StatusTile,
} from '../plan/status'
import { eventFooter, extraRideOverlay } from '../plan/storyOverlay'
import {
  addDays,
  buildWeeks,
  formatDuration,
  formatHours,
  toIsoDate,
  weekIndexFor,
} from '../plan/weeks'
import {
  eventFocusLabels,
  phaseLabels,
  skipReasonLabels,
  sportLabels,
  type ExtraRide,
  type PlannedWorkout,
  type TrainingPlan,
} from '../types/plan'
import { eventGoalLabels, trainingGoalLabels, type Athlete } from '../types/athlete'
import { workoutTypeLabels } from '../types/workout'
import { formatRange, routeDistance } from '../plan/routeDistance'

const plan = ref<TrainingPlan | null>(null)
const hasProfile = ref(false)
/** fürs FTP-Hinweisfeld; ohne geht es auch */
const athlete = ref<Athlete | null>(null)

async function loadAthlete() {
  try {
    athlete.value = await getMyAthlete()
  } catch {
    athlete.value = null
  }
}
const progress = ref<Progress | null>(null)

/** Kurz in der Tagesliste: wie lang die Runde draußen etwa sein sollte (nur offene Einheiten) */
function outdoorHint(planned: PlannedWorkout): { short: string; full: string } | null {
  if (planned.actual || planned.skipReason || planned.completed) return null
  const distance = routeDistance({
    steps: planned.workout.steps ?? [],
    ftp: athlete.value?.ftp,
    weightKg: athlete.value?.weightKg,
    level: athlete.value?.level,
  })
  if (!distance) return null
  return {
    short: `draußen ${formatRange(distance.road)}`,
    full: `Draußen etwa ${formatRange(distance.road)} auf der Straße, ${formatRange(distance.gravel)} auf Gravel`,
  }
}

/** Im KI-Modus: die Einschätzung der KI für den Kopf (null = keine; dann die eigene Rechnung) */
const aiMode = ref(false)
const aiAssessment = ref<AiAssessment | null>(null)

/** Level & Co. – ohne geht es auch, dann zeigt der Plan den einfachen Überblick */
async function loadProgress() {
  try {
    progress.value = await getProgress()
  } catch {
    progress.value = null
  }
  try {
    aiMode.value = (await getAiMode()).enabled
    aiAssessment.value = aiMode.value ? await getAiAssessment() : null
  } catch {
    aiMode.value = false
    aiAssessment.value = null
  }
  // Statuskarte: Form und – wenn eingeschaltet – Schlaf & Erholung; fehlt etwas, fehlt nur die Kachel
  const [curve, health] = await Promise.allSettled([getFormCurve(), getHealthStatus()])
  formCurve.value = curve.status === 'fulfilled' ? curve.value : null
  healthStatus.value = health.status === 'fulfilled' ? health.value : null
}

const formCurve = ref<FormCurve | null>(null)
const healthStatus = ref<HealthStatus | null>(null)
const healthDays = computed(() =>
  healthStatus.value?.importEnabled ? healthStatus.value.days : [],
)
const sleepNote = computed(() => sleepGapNote(healthStatus.value, today))

/** Kacheln der Statuskarte, die quaelmich selbst rechnet (Belastung und Serie kommen aus progress) */
const statusTiles = computed(() =>
  [
    formTile(formCurve.value),
    ftpTile(athlete.value?.ftp, athlete.value?.weightKg),
    sleepTile(healthDays.value, today),
    recoveryTile(healthDays.value, today),
  ].filter((tile): tile is StatusTile => tile !== null),
)
const loading = ref(true)
const failed = ref(false)
const generating = ref(false)

const today = toIsoDate(new Date())

const weeks = computed(() => (plan.value ? buildWeeks(plan.value) : []))
const weekIndex = ref(0)
const week = computed(() => weeks.value[weekIndex.value])

/** Ziel ohne Event (FTP, Ausdauer …), sonst null */
const openGoal = computed(() =>
  plan.value?.trainingGoal && plan.value.trainingGoal !== 'EVENT' ? plan.value.trainingGoal : null,
)

const weeksUntilEvent = computed(() => {
  if (!plan.value?.eventDate) return 0
  const ms = new Date(plan.value.eventDate).getTime() - new Date(today).getTime()
  return Math.max(0, Math.ceil(ms / (7 * 24 * 60 * 60 * 1000)))
})

/** Overlay für die Story; leer, wenn die Einheit keine Zahlen hat */
function overlayOf(ride: ExtraRide) {
  return extraRideOverlay(
    ride,
    eventFooter(plan.value?.eventName ?? undefined, plan.value?.eventDate ?? undefined, today),
  )
}

async function load() {
  loading.value = true
  failed.value = false
  try {
    plan.value = await getPlan()
    // Ohne Plan: Gibt es wenigstens schon ein Profil? Dann reicht ein Klick auf "Plan erstellen"
    hasProfile.value = plan.value !== null || (await getMyAthlete()) !== null
    weekIndex.value = weekIndexFor(weeks.value, today)
    if (plan.value) loadProgress()
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

async function createPlan() {
  generating.value = true
  try {
    plan.value = await generatePlan()
    weekIndex.value = weekIndexFor(weeks.value, today)
    loadProgress()
  } catch {
    failed.value = true
  } finally {
    generating.value = false
  }
}

function formatDay(iso: string) {
  const date = new Date(iso)
  return {
    weekday: date.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''),
    date: date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }),
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// ---------- Rückmeldung fehlt ----------

const missing = computed(() => (plan.value ? missingFeedback(plan.value, today) : []))

function formatShortDay(iso: string) {
  return new Date(iso).toLocaleDateString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })
}

// ---------- Pause ----------

const pauseUntil = computed(() => (plan.value ? pausedUntil(plan.value, today) : null))
const pauseFormOpen = ref(false)
const pauseFrom = ref(today)
const pauseTo = ref(toIsoDate(new Date(Date.now() + 6 * 24 * 60 * 60 * 1000)))
const pausing = ref(false)
const pauseError = ref('')

async function changePause(action: 'pause' | 'resume') {
  pausing.value = true
  pauseError.value = ''
  try {
    const index = weekIndex.value
    plan.value =
      action === 'pause' ? await pausePlan(pauseFrom.value, pauseTo.value) : await resumePlan()
    weekIndex.value = index
    pauseFormOpen.value = false
    loadProgress()
  } catch {
    pauseError.value =
      action === 'pause'
        ? 'Pausieren geht nur ab heute und für höchstens 8 Wochen.'
        : 'Das hat nicht geklappt. Bitte versuch es nochmal.'
  } finally {
    pausing.value = false
  }
}

function onSicknessUpdated(updated: TrainingPlan) {
  const index = weekIndex.value
  plan.value = updated
  weekIndex.value = index
  loadProgress()
}

// ---------- Vergangene Tage der aktuellen Woche einklappen ----------

/** In der laufenden Woche steht heute oben; Vergangenes nur auf Wunsch (offene Rückmeldungen zeigt die Erinnerung) */
const showPast = ref(false)
watch(weekIndex, () => (showPast.value = false))
const pastDays = computed(() => week.value?.days.filter((day) => day.date < today) ?? [])
const hidePast = computed(
  () => !showPast.value && pastDays.value.length > 0 && week.value!.days[6]!.date >= today,
)
/** Ist Vergangenes eingeklappt, rücken die ersten Tage der nächsten Woche nach – so sieht man immer 7 Tage */
const nextWeekDays = computed(() =>
  hidePast.value
    ? (weeks.value[weekIndex.value + 1]?.days.slice(0, pastDays.value.length) ?? [])
    : [],
)
const visibleDays = computed(() =>
  hidePast.value ? week.value!.days.filter((day) => day.date >= today) : (week.value?.days ?? []),
)

/** Wochenleiste oben: nur solange der Plan läuft */
const currentWeek = computed(() =>
  weeks.value.find((candidate) => candidate.days.some((day) => day.date === today)),
)

/** aus der Wochenleiste zum Tag in der Liste springen, auch wenn er gerade eingeklappt ist */
async function showDay(date: string) {
  weekIndex.value = weekIndexFor(weeks.value, today)
  await nextTick() // der Wochenwechsel klappt Vergangenes ein
  if (date < today) showPast.value = true
  await nextTick()
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  document
    .getElementById(`tag-${date}`)
    ?.scrollIntoView?.({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
}

// ---------- Zeit für eine Woche ----------

const weekTimeOpen = ref(false)
const weekTimeMessage = ref('')
const weekMonday = computed(() => week.value?.days[0]?.date ?? '')
/** vergangene Wochen lassen sich nicht mehr ändern */
const weekEditable = computed(() => !!week.value && week.value.days[6]!.date >= today)
const weekOverride = computed(() => plan.value?.weekAvailability?.[weekMonday.value] ?? null)
/** laufende Woche: die nächsten 10 Tage ab heute, spätere Wochen: Montag bis Sonntag */
const weekTimeStart = computed(() => (weekMonday.value < today ? today : weekMonday.value))
const weekTimeRolling = computed(() => weekTimeStart.value !== weekMonday.value)
/** schon angepasst? In der laufenden Woche zählen auch die folgenden mit, in die die 10 Tage hineinreichen */
const weekTimeAdjusted = computed(() => {
  if (weekOverride.value) return true
  if (!weekTimeRolling.value) return false
  const lastDay = addDays(weekTimeStart.value, 9)
  return Object.keys(plan.value?.weekAvailability ?? {}).some(
    (monday) => monday > weekMonday.value && monday <= lastDay,
  )
})

function openWeekTime() {
  weekTimeOpen.value = true
  weekTimeMessage.value = ''
}

function onWeekTimeSaved(updated: TrainingPlan, message: string) {
  const index = weekIndex.value
  plan.value = updated
  weekIndex.value = index
  weekTimeOpen.value = false
  weekTimeMessage.value = message
  loadProgress()
}

/** Im Hintergrund gefahrene Einheiten abholen; wurde etwas zugeordnet, den Plan neu laden */
async function importRides() {
  try {
    const result = await importActivities()
    loadAthlete() // der Import kann einen FTP-Hinweis setzen
    if (result.matched > 0 || result.extra > 0 || result.adjusted > 0) {
      const index = weekIndex.value
      plan.value = await getPlan()
      weekIndex.value = index
      loadProgress()
    }
  } catch {
    // nicht schlimm – dann bleibt der Plan, wie er ist
  }
}

onMounted(async () => {
  await load()
  if (plan.value) {
    loadAthlete()
    // Fahrten aus intervals.icu und/oder Strava – ohne Verbindung antwortet das Backend mit 409
    importRides()
  }
})
</script>

<template>
  <section>
    <div class="plan-top">
      <AiModeBanner />
    </div>

    <LoadingNotice v-if="loading" label="Lädt deinen Plan …" />

    <div v-else-if="failed" class="panel empty" role="alert">
      <p class="error">Der Plan konnte nicht geladen werden.</p>
      <button type="button" class="button button-ghost" @click="load">Nochmal versuchen</button>
    </div>

    <div v-else-if="!plan && !hasProfile" class="panel empty">
      <h2 class="panel-title">Noch kein Plan</h2>
      <p class="hint">
        Leg zuerst dein Profil an – daraus erstellt quaelmich deinen Trainingsplan.
      </p>
      <RouterLink to="/onboarding" class="button">Plan erstellen</RouterLink>
    </div>

    <div v-else-if="!plan" class="panel empty">
      <h2 class="panel-title">Noch kein Plan erstellt</h2>
      <p class="hint">Dein Profil ist gespeichert. Jetzt fehlt nur noch der Plan.</p>
      <button type="button" class="button" :disabled="generating" @click="createPlan">
        {{ generating ? 'Plan wird erstellt …' : 'Plan erstellen' }}
      </button>
    </div>

    <template v-else-if="week">
      <TodayPoster :weeks="weeks" :today="today" />
      <StatusStrip
        v-if="progress"
        :progress="progress"
        :ai-mode="aiMode"
        :ai-assessment="aiAssessment"
        :tiles="statusTiles"
        :sleep-note="sleepNote"
      />

      <WeekStrip v-if="currentWeek" :week="currentWeek" :today="today" @select-day="showDay" />

      <SeasonProfile
        :weeks="weeks"
        :today="today"
        :selected-week="weekIndex"
        :countdown="progress?.plan"
        @select-week="weekIndex = $event"
      />

      <!-- Krank: hält den Plan an (offen) -->
      <SicknessPanel
        v-if="plan.sickSince"
        :plan="plan"
        :today="today"
        @updated="onSicknessUpdated"
      />

      <!-- Pause -->
      <div v-else-if="pauseUntil" class="panel paused" role="status">
        <p class="paused-title">Plan pausiert bis {{ formatShortDay(pauseUntil) }}</p>
        <button
          type="button"
          class="button button-ghost"
          :disabled="pausing"
          @click="changePause('resume')"
        >
          Pause beenden
        </button>
        <p v-if="pauseError" class="error" role="alert">{{ pauseError }}</p>
      </div>
      <!-- Erinnerung: vergangene Tage ohne Rückmeldung -->
      <div v-if="missing.length" class="panel reminder" role="status">
        <p class="reminder-title">
          Noch keine Rückmeldung für {{ missing.length }}
          {{ missing.length === 1 ? 'Tag' : 'Tage' }}
        </p>
        <p class="hint">Gefahren, etwas anderes gemacht oder ausgefallen? Tipp auf den Tag.</p>
        <ul class="reminder-list">
          <li v-for="planned in missing.slice(0, 5)" :key="planned.id">
            <RouterLink :to="`/plan/${planned.id}`">
              {{ formatShortDay(planned.date) }} · {{ planned.workout.title }} →
            </RouterLink>
          </li>
        </ul>
      </div>

      <FtpHint
        v-if="athlete"
        :athlete="athlete"
        :plan="plan"
        :today="today"
        @athlete="athlete = $event"
        @plan="plan = $event"
      />

      <!-- Wochen-Navigation -->
      <div class="week-nav">
        <h2 class="poster-title">
          Woche <em>{{ weekIndex + 1 }}</em>
          <template v-if="!openGoal">{{ ' ' }}<small>von</small> {{ weeks.length }}</template>
        </h2>
        <button
          type="button"
          class="nav-button"
          :disabled="weekIndex === 0"
          aria-label="Vorherige Woche"
          @click="weekIndex--"
        >
          ‹
        </button>
        <button
          type="button"
          class="nav-button"
          :disabled="weekIndex === weeks.length - 1"
          aria-label="Nächste Woche"
          @click="weekIndex++"
        >
          ›
        </button>
      </div>
      <p class="week-stats">
        <template v-if="week.phase">{{ phaseLabels[week.phase] }}, </template
        >{{ formatDay(week.days[0]!.date).date }} bis {{ formatDay(week.days[6]!.date).date }}<br />
        <strong>{{ formatHours(week.totalMinutes) }}</strong> mit {{ week.totalTss }} TSS,
        {{ week.completedCount }} von {{ week.days.reduce((n, d) => n + d.workouts.length, 0) }}
        erledigt
      </p>

      <!-- Tage der Woche -->
      <button v-if="hidePast" type="button" class="show-past" @click="showPast = true">
        ▸
        {{ pastDays.length === 1 ? 'Vergangenen Tag' : `${pastDays.length} vergangene Tage` }}
        anzeigen ({{ formatDay(pastDays[0]!.date).weekday
        }}<template v-if="pastDays.length > 1"
          >–{{ formatDay(pastDays[pastDays.length - 1]!.date).weekday }}</template
        >)
      </button>
      <button
        v-else-if="showPast && pastDays.length"
        type="button"
        class="show-past"
        @click="showPast = false"
      >
        ▾ Vergangene Tage ausblenden
      </button>

      <ol class="days">
        <li
          v-for="day in [...visibleDays, ...nextWeekDays]"
          :id="`tag-${day.date}`"
          :key="day.date"
          class="day"
          :class="{
            today: day.date === today,
            'next-week': nextWeekDays.includes(day),
            resting: !day.isEvent && day.workouts.length === 0,
          }"
          :data-next-week-start="day === nextWeekDays[0] ? 'Nächste Woche' : undefined"
        >
          <div class="day-label">
            <span class="weekday">{{ formatDay(day.date).weekday }}</span>
            <span class="date">{{ formatDay(day.date).date }}</span>
          </div>

          <div v-if="day.isEvent" class="event">{{ day.eventName }}</div>

          <RouterLink
            v-for="planned in day.workouts"
            :key="planned.id"
            :to="`/plan/${planned.id}`"
            class="session"
            :class="{
              completed: planned.completed,
              skipped: !!planned.skipReason,
              open: needsFeedback(planned, today),
            }"
          >
            <div class="session-main">
              <span class="type">
                <span v-if="planned.completed" class="mark plum">
                  ✓ erledigt<template v-if="planned.rating"> · {{ planned.rating }}/10</template>
                </span>
                <span v-else-if="planned.skipReason === 'PAUSE'" class="mark quiet">Pause</span>
                <span v-else-if="planned.skipReason" class="mark quiet">
                  ✗ nicht gefahren · {{ skipReasonLabels[planned.skipReason] }}
                </span>
                <span v-else-if="needsFeedback(planned, today)" class="mark hot">
                  ? Rückmeldung fehlt
                </span>
                {{ workoutTypeLabels[planned.workout.type] }}
                <span
                  v-if="planned.aiDecided"
                  title="Von deiner KI geplant"
                  aria-label="Von deiner KI geplant"
                  data-test="ai-mark"
                  >✦ KI</span
                >
              </span>
              <h3 class="session-title">{{ planned.workout.title }}</h3>
              <p v-if="planned.adjustment" class="adjusted">
                <template v-if="planned.aiDecided"
                  >statt {{ planned.adjustment.originalTitle }}</template
                >
                <template v-else
                  >↻ angepasst – statt {{ planned.adjustment.originalTitle }}</template
                >
              </p>
            </div>
            <div class="session-duration">
              <strong>{{ formatDuration(planned.workout.durationInMinutes) }}</strong>
              <span>TSS {{ planned.workout.tss }}</span>
              <span
                v-if="outdoorHint(planned)"
                class="outdoor"
                :title="outdoorHint(planned)!.full"
                :aria-label="outdoorHint(planned)!.full"
                data-test="outdoor-hint"
                >{{ outdoorHint(planned)!.short }}</span
              >
              <span v-if="planned.actual?.durationMinutes" class="actual">
                gefahren {{ formatDuration(planned.actual.durationMinutes)
                }}<template v-if="planned.actual.tss">
                  · {{ planned.actual.tssFromHeartRate ? '≈' : ''
                  }}{{ planned.actual.tss }}</template
                >
              </span>
              <AssessmentBadge
                v-if="planned.actual?.assessment"
                :assessment="planned.actual.assessment"
                class="assessment"
              />
            </div>
            <WorkoutProfile :steps="planned.workout.steps" class="profile" />
          </RouterLink>

          <!-- auch mit Zusatzfahrt bleibt es ein (geplanter) Ruhetag -->
          <p v-if="!day.isEvent && day.workouts.length === 0" class="rest">Ruhetag</p>

          <div v-for="ride in day.extraRides" :key="`extra-${ride.id}`" class="extra">
            <div>
              <span class="type">+ {{ sportLabels[ride.sport ?? 'RIDE'] }}</span>
              <p class="extra-values">
                <template v-if="ride.durationMinutes">{{
                  formatDuration(ride.durationMinutes)
                }}</template>
                <template v-if="ride.distanceKm">
                  · {{ ride.distanceKm.toLocaleString('de-DE') }} km</template
                >
                <template v-if="ride.tss">
                  · {{ ride.tssFromHeartRate || ride.tssFromDuration ? '≈' : ''
                  }}{{ ride.tss }} TSS</template
                >
              </p>
            </div>
            <AssessmentBadge v-if="ride.assessment" :assessment="ride.assessment" extra />
            <a
              v-if="ride.stravaUrl"
              :href="ride.stravaUrl"
              target="_blank"
              rel="noopener"
              class="strava-link"
            >
              View on Strava
            </a>
            <span v-else class="source-tag">intervals.icu</span>
            <StoryOverlayButton v-if="overlayOf(ride)" :data="overlayOf(ride)!" />
          </div>
        </li>
      </ol>

      <!-- Plan ändern: unter der Liste, damit oben gleich die Tage kommen -->
      <WeekTimeEditor
        v-if="weekTimeOpen && weekEditable"
        class="reveal"
        :key="weekTimeStart"
        :start="weekTimeStart"
        :today="today"
        :week-availability="plan?.weekAvailability"
        @saved="onWeekTimeSaved"
        @close="weekTimeOpen = false"
      />
      <p v-else-if="weekTimeMessage" class="week-time-message" role="status">
        {{ weekTimeMessage }}
      </p>

      <div class="plan-links">
        <button
          v-if="weekEditable && !weekTimeOpen"
          type="button"
          class="pause-link"
          @click="openWeekTime"
        >
          <template v-if="weekTimeRolling">
            {{
              weekTimeAdjusted ? 'Zeit angepasst – ändern' : 'Zeit für die nächsten 10 Tage ändern'
            }}
          </template>
          <template v-else>
            {{
              weekTimeAdjusted
                ? 'Zeit diese Woche angepasst – ändern'
                : 'Zeit für diese Woche ändern'
            }}
          </template>
        </button>
        <button
          v-if="!pauseUntil && !pauseFormOpen && !plan.sickSince"
          type="button"
          class="pause-link"
          @click="pauseFormOpen = true"
        >
          Plan pausieren
        </button>
        <SicknessPanel
          v-if="!plan.sickSince"
          :plan="plan"
          :today="today"
          @updated="onSicknessUpdated"
        />
      </div>

      <div v-if="pauseFormOpen && !pauseUntil && !plan.sickSince" class="panel pause-form reveal">
        <p class="paused-title">Plan pausieren</p>
        <p class="hint">
          Urlaub, krank, keine Zeit? In der Pause stehen keine Workouts an, und sie verschwinden aus
          intervals.icu. Nach einer Pause ab 4 Tagen wird das erste harte Training sanfter.
        </p>
        <div class="pause-dates">
          <label>
            Von
            <input v-model="pauseFrom" type="date" :min="today" />
          </label>
          <label>
            Bis
            <input v-model="pauseTo" type="date" :min="pauseFrom" />
          </label>
        </div>
        <div class="pause-actions">
          <button
            type="button"
            class="button"
            :disabled="pausing || !pauseFrom || !pauseTo"
            @click="changePause('pause')"
          >
            Pausieren
          </button>
          <button type="button" class="button button-ghost" @click="pauseFormOpen = false">
            Abbrechen
          </button>
        </div>
        <p v-if="pauseError" class="error" role="alert">{{ pauseError }}</p>
      </div>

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
        <span>Dein Plan: {{ weeks.length }} Wochen, {{ plan.workouts.length }} Workouts</span>
      </p>
    </template>
  </section>
</template>

<style scoped>
.empty .hint {
  margin: 0 0 16px;
  color: var(--color-text-muted);
}

.error {
  margin: 0 0 12px;
  color: var(--color-hot);
}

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

/* Hinweise zwischen den Werten und der Woche */
.reminder,
.paused,
.pause-form {
  margin-top: 16px;
}

/* ---------- Wochen-Navigation ---------- */

.week-nav {
  display: flex;
  align-items: center;
  margin-top: 28px;
}

.week-nav h2 {
  margin-right: auto;
}

.nav-button {
  width: 46px;
  height: 46px;
  border: 0;
  background: none;
  color: var(--color-lilac);
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.nav-button:hover:not(:disabled) {
  color: var(--color-hot);
}

.nav-button:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.week-stats {
  margin: 4px 0 14px;
  color: var(--color-text-muted);
}

.week-stats strong {
  color: var(--color-text);
}

/* ---------- Tage ---------- */

/* Etappenliste: durchgehende Zeilen statt einzelner Kästen */
.days {
  margin: 0;
  padding: 0;
  border-top: 3px solid var(--color-text);
  list-style: none;
}

.day {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  column-gap: 12px;
  align-items: start;
  padding: 13px 0 0;
  border-bottom: 1px solid var(--color-panel-raised);
}

/* ohne Silhouette, die auf der Linie steht, braucht die Zeile unten Luft */
.day:not(.resting, :has(> .session:last-child)) {
  padding-bottom: 12px;
}

.day.resting {
  padding: 7px 0;
}

.resting .date {
  display: none;
}

/* Vorschau auf die nächste Woche: gedämpft, mit Trenner vor dem Montag */
.day.next-week {
  opacity: 0.6;
}

.day.next-week:hover,
.day.next-week:focus-within {
  opacity: 1;
}

.day[data-next-week-start] {
  position: relative;
  margin-top: 40px;
  border-top: 1px solid var(--color-panel-raised);
}

.day[data-next-week-start]::before {
  content: attr(data-next-week-start);
  position: absolute;
  top: -28px;
  left: 0;
  font-family: var(--font-display);
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.day-label {
  grid-row: span 3;
  font-family: var(--font-display);
}

.weekday {
  display: block;
  font-family: var(--font-heading);
  font-size: 1.2rem;
  line-height: 1.2;
  color: var(--color-lilac);
}

.resting .weekday {
  color: var(--color-lilac-dim);
}

.day.today .weekday {
  color: var(--color-signal);
}

/* Heute: die zwei schrägen Balken aus dem Logo */
.today .weekday::after {
  content: '';
  display: inline-block;
  width: 15px;
  height: 11px;
  margin-left: 5px;
  background: currentColor;
  clip-path: var(--bars);
}

.date {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.reminder-title,
.paused-title {
  margin: 0 0 4px;
  font-family: var(--font-display);
  font-weight: 700;
}

.reminder-title {
  color: var(--color-hot);
}

.reminder .hint,
.pause-form .hint {
  margin: 0 0 10px;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.reminder-list {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-family: var(--font-display);
  font-size: 1rem;
}

.reminder-list a {
  color: var(--color-lilac);
}

.paused {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
}

.paused .paused-title {
  margin: 0;
  color: var(--color-lilac);
}

.pause-dates {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-bottom: 12px;
}

.pause-dates label {
  display: grid;
  gap: 4px;
  font-family: var(--font-display);
  font-size: 0.9rem;
  color: var(--color-text-muted);
}

.pause-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.show-past {
  display: block;
  margin: 0 0 12px;
  padding: 8px 18px 8px 12px;
  border: 0;
  border-radius: var(--half-round);
  background: var(--color-panel-raised);
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: 0.95rem;
  text-align: left;
  cursor: pointer;
}

.show-past:hover {
  background: var(--color-plum-light);
}

.plan-links {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  margin: 20px 0 12px;
}

.week-time-message {
  margin: 20px 0 8px;
  font-family: var(--font-display);
  font-size: 1rem;
  color: var(--color-lilac);
}

.pause-link {
  display: block;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-text-muted);
  font-family: var(--font-display);
  font-size: 0.95rem;
  text-decoration: underline;
  cursor: pointer;
}

.pause-link:hover {
  color: var(--color-lilac);
}

.session.skipped {
  opacity: 0.55;
}

.session.skipped .session-title {
  text-decoration: line-through;
}

.session.open {
  /* orange Kante mit etwas Abstand */
  box-shadow:
    -6px 0 0 var(--color-ink),
    -10px 0 0 var(--color-hot);
}

.rest {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0;
  align-self: center;
  color: var(--color-text-muted);
}

/* Ruhetag: die Schranke ist unten */
.rest::after {
  content: '';
  width: 84px;
  height: 5px;
  background: repeating-linear-gradient(
    90deg,
    var(--color-lilac-dim) 0 12px,
    var(--color-text) 12px 24px
  );
  opacity: 0.6;
}

.event {
  font-family: var(--font-heading);
  font-weight: 400; /* Bowlby One gibt es nur in einer Stärke */
  color: var(--color-hot);
}

.session {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0 16px;
  align-items: start;
  color: inherit;
  text-decoration: none;
}

.session .profile {
  grid-column: 1 / -1;
}

.session-duration {
  text-align: right;
  font-family: var(--font-display);
}

.session-duration strong {
  display: block;
  font-size: 1.35rem;
  line-height: 1.1;
  color: var(--color-text);
}

.session-duration .actual {
  display: block;
  margin-top: 2px;
  color: var(--color-lilac);
  font-weight: 600;
}

.session-duration span:where(:not(.mark)) {
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.session-duration .outdoor {
  display: block;
  white-space: nowrap;
}

.session-duration .assessment {
  margin-top: 4px;
}

.extra {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 12px;
  margin-top: 8px;
  padding: 8px 10px;
  border-left: 6px solid var(--color-hot);
  background: var(--color-panel);
}

.extra .type {
  color: var(--color-hot);
}

.strava-link {
  flex-basis: 100%;
  font-family: var(--font-display);
  font-size: 0.9rem;
  font-weight: 700;
  color: #fc5200;
}

.extra-values {
  margin: 2px 0 0;
  font-family: var(--font-display);
  font-weight: 600;
}

.plan-top {
  display: flex;
  justify-content: flex-end;
}

.adjusted {
  margin: -4px 0 8px;
  font-family: var(--font-display);
  font-size: 0.9rem;
  color: var(--color-lilac);
}

.session:hover .session-title {
  color: var(--color-lilac);
}

.session.completed .session-title,
.session.completed .profile {
  opacity: 0.45;
}

/* Erledigt: wie ein schnell aufgeklebter Aufkleber */

.type {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  font-family: var(--font-display);
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-lilac);
}

.session-title {
  font-family: var(--font-heading);
  font-weight: 400; /* Bowlby One gibt es nur in einer Stärke */
  margin: 2px 0 8px;
  font-size: 1.15rem;
  line-height: 1.2;
}

.profile {
  height: 40px;
  padding: 0;
  background: none;
}

.source-tag {
  font-size: 0.75rem;
  font-weight: 600;
  opacity: 0.7;
}
</style>

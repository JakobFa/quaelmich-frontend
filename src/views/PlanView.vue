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
import Festive500Bar from '../components/Festive500Bar.vue'
import FeedbackReminder from '../components/FeedbackReminder.vue'
import FtpHint from '../components/FtpHint.vue'
import LoadingNotice from '../components/LoadingNotice.vue'
import PauseForm from '../components/PauseForm.vue'
import PlanDays from '../components/PlanDays.vue'
import PlanFocusNote from '../components/PlanFocusNote.vue'
import SeasonProfile from '../components/SeasonProfile.vue'
import SicknessPanel from '../components/SicknessPanel.vue'
import StatusStrip from '../components/StatusStrip.vue'
import TodayPoster from '../components/TodayPoster.vue'
import WeekTimeEditor from '../components/WeekTimeEditor.vue'
import WeekStrip from '../components/WeekStrip.vue'
import { missingFeedback, pausedUntil } from '../plan/feedback'
import {
  formTile,
  ftpTile,
  recoveryTile,
  sleepGapNote,
  sleepTile,
  type StatusTile,
} from '../plan/status'
import { addDays, buildWeeks, formatHours, toIsoDate, weekIndexFor } from '../plan/weeks'
import { phaseLabels, type TrainingPlan } from '../types/plan'
import type { Athlete } from '../types/athlete'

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

// ---------- Rückmeldung fehlt ----------

const missing = computed(() => (plan.value ? missingFeedback(plan.value, today) : []))

// ---------- Pause ----------

function formatShortDay(iso: string) {
  return new Date(iso).toLocaleDateString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })
}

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
      <Festive500Bar v-if="progress?.festive500" :status="progress.festive500" />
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
      <FeedbackReminder v-if="missing.length" :missing="missing" />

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

      <PlanDays
        :days="[...visibleDays, ...nextWeekDays]"
        :next-week-days="nextWeekDays"
        :today="today"
        :plan="plan"
        :athlete="athlete"
      />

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

      <PauseForm
        v-if="pauseFormOpen && !pauseUntil && !plan.sickSince"
        v-model:from="pauseFrom"
        v-model:to="pauseTo"
        :today="today"
        :pausing="pausing"
        :error="pauseError"
        @pause="changePause('pause')"
        @cancel="pauseFormOpen = false"
      />

      <PlanFocusNote
        :plan="plan"
        :open-goal="openGoal"
        :week-count="weeks.length"
        :weeks-until-event="weeksUntilEvent"
      />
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

/* Hinweis zwischen den Werten und der Woche */
.paused {
  margin-top: 16px;
}

.paused-title {
  margin: 0 0 4px;
  font-family: var(--font-display);
  font-weight: 700;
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

.plan-top {
  display: flex;
  justify-content: flex-end;
}
</style>

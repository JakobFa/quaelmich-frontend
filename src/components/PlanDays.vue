<script setup lang="ts">
import { getExtraRideRoute } from '../api'
import AssessmentBadge from './AssessmentBadge.vue'
import StoryOverlayButton from './StoryOverlayButton.vue'
import WorkoutProfile from './WorkoutProfile.vue'
import { needsFeedback } from '../plan/feedback'
import { eventFooter, extraRideOverlay } from '../plan/storyOverlay'
import { formatRange, routeDistance } from '../plan/routeDistance'
import { formatDuration, type PlanDay } from '../plan/weeks'
import type { Athlete } from '../types/athlete'
import {
  skipReasonLabels,
  sportLabels,
  type ExtraRide,
  type PlannedWorkout,
  type TrainingPlan,
} from '../types/plan'
import { workoutTypeLabels } from '../types/workout'

/**
 * Die Tage einer Woche als Etappenliste: Workouts, Ruhetage, Event und Zusatzfahrten. nextWeekDays sind die ersten
 * Tage der nächsten Woche, die nachrücken, wenn Vergangenes eingeklappt ist (sie stehen am Ende von days).
 */
const props = defineProps<{
  days: PlanDay[]
  nextWeekDays: PlanDay[]
  today: string
  plan: TrainingPlan
  /** für die Kilometer draußen; ohne geht es auch */
  athlete: Athlete | null
}>()

function formatDay(iso: string) {
  const date = new Date(iso)
  return {
    weekday: date.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''),
    date: date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }),
  }
}

/** Kurz in der Tagesliste: wie lang die Runde draußen etwa sein sollte (nur offene Einheiten) */
function outdoorHint(planned: PlannedWorkout): { short: string; full: string } | null {
  if (planned.actual || planned.skipReason || planned.completed) return null
  const distance = routeDistance({
    steps: planned.workout.steps ?? [],
    ftp: props.athlete?.ftp,
    weightKg: props.athlete?.weightKg,
    level: props.athlete?.level,
  })
  if (!distance) return null
  return {
    short: `draußen ${formatRange(distance.road)}`,
    full: `Draußen etwa ${formatRange(distance.road)} auf der Straße, ${formatRange(distance.gravel)} auf Gravel`,
  }
}

/** Overlay für die Story; leer, wenn die Einheit keine Zahlen hat */
function overlayOf(ride: ExtraRide) {
  return extraRideOverlay(
    ride,
    eventFooter(props.plan.eventName ?? undefined, props.plan.eventDate ?? undefined, props.today),
  )
}
</script>

<template>
  <ol class="days">
    <li
      v-for="day in days"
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
            <template v-else>↻ angepasst – statt {{ planned.adjustment.originalTitle }}</template>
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
              · {{ planned.actual.tssFromHeartRate ? '≈' : '' }}{{ planned.actual.tss }}</template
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
        <StoryOverlayButton
          v-if="overlayOf(ride)"
          :data="overlayOf(ride)!"
          :ride-day="(ride.sport ?? 'RIDE') === 'RIDE' ? ride.date : undefined"
          :load-route="() => getExtraRideRoute(ride.id)"
        />
      </div>
    </li>
  </ol>
</template>

<style scoped>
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

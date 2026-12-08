<script setup lang="ts">
import { computed } from 'vue'

import { motifFor, relativeDay, todayView } from '../plan/today'
import { formatDuration, type PlanWeek } from '../plan/weeks'
import PosterMotif from './PosterMotif.vue'
import WorkoutProfile from './WorkoutProfile.vue'

/** Der heutige Tag groß wie ein Tour-Plakat: Titel, rundes Motiv im Hintergrund, Workout als Silhouette */
const props = defineProps<{
  weeks: PlanWeek[]
  /** heute als "YYYY-MM-DD" */
  today: string
}>()

const view = computed(() => todayView(props.weeks, props.today))

const motif = computed(() => motifFor(view.value))

const dateLabel = computed(() =>
  new Date(`${props.today}T12:00:00`).toLocaleDateString('de-DE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }),
)
</script>

<template>
  <section class="poster" :class="motif" aria-labelledby="poster-title" data-test="today-poster">
    <PosterMotif :motif="motif" />
    <p class="when">Heute, {{ dateLabel }}</p>

    <template v-if="view.kind === 'workout'">
      <h2 id="poster-title" class="title">
        <RouterLink :to="`/plan/${view.planned.id}`" class="cover">{{
          view.planned.workout.title
        }}</RouterLink>
      </h2>
      <p class="facts">
        <strong>{{ formatDuration(view.planned.workout.durationInMinutes) }}</strong>
        <span
          ><strong>{{ view.planned.workout.tss }}</strong> TSS</span
        >
        <span class="action">{{ view.planned.completed ? '✓ Erledigt' : 'Ansehen' }}</span>
      </p>
      <p v-for="other in view.more" :key="other.id" class="more">
        Außerdem:
        <RouterLink :to="`/plan/${other.id}`">{{ other.workout.title }}</RouterLink
        >, {{ formatDuration(other.workout.durationInMinutes) }}
      </p>
      <WorkoutProfile :steps="view.planned.workout.steps" class="silhouette" />
    </template>

    <h2 v-else-if="view.kind === 'event'" id="poster-title" class="title event">
      {{ view.title }}
    </h2>

    <template v-else>
      <h2 id="poster-title" class="title">{{ view.title }}</h2>
      <p v-if="view.next" class="more next">
        {{ relativeDay(view.next.date, today) }}:
        <RouterLink :to="`/plan/${view.next.id}`">{{ view.next.workout.title }}</RouterLink
        >, {{ formatDuration(view.next.workout.durationInMinutes) }}
      </p>
    </template>
  </section>
</template>

<style scoped>
.poster {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 22px 16px 0;
  overflow: hidden;
  isolation: isolate;
  background: var(--color-plum);
}

.when {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--color-lilac);
}

.title {
  max-width: 11em;
  margin: 10px 0 14px;
  font-family: var(--font-heading);
  font-size: clamp(2.3rem, 11.5vw, 4.6rem);
  font-weight: 400; /* Bowlby One gibt es nur in einer Stärke */
  line-height: 1.18; /* Platz für Ü und Ö unter der Zeile darüber */
  text-wrap: balance;
  overflow-wrap: break-word;
  hyphens: auto;
}

.title.event {
  color: var(--color-hot);
}

.title a {
  color: inherit;
  text-decoration: none;
}

/* das ganze Plakat ist antippbar */
.cover::after {
  content: '';
  position: absolute;
  inset: 0;
}

.cover:focus-visible {
  outline: none;
}

.cover:focus-visible::after {
  outline: 3px solid var(--color-lilac);
  outline-offset: -3px;
}

.facts {
  display: flex;
  align-items: baseline;
  gap: 20px;
  margin: 0;
  font-size: 1.2rem;
}

.facts strong {
  font-family: var(--font-heading);
  font-size: 1.45rem;
  font-weight: 400;
  color: var(--color-hot);
}

.action {
  margin-left: auto;
  border-bottom: 2px solid var(--color-hot);
  font-weight: 700;
}

.poster:hover .action {
  color: var(--color-hot);
}

.more {
  position: relative;
  z-index: 1;
  margin: 8px 0 0;
}

.next {
  margin: 0;
  font-size: 1.2rem;
}

.more a {
  color: inherit;
  font-weight: 700;
  text-decoration-color: var(--color-hot);
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
}

.silhouette {
  height: clamp(130px, 26vw, 200px);
  margin: 0 -16px;
  padding: 0;
  gap: 0;
  background: none;
}

.poster > :last-child:not(.silhouette) {
  margin-bottom: 28px;
}

/* Platz für die untergehende Sonne */
.poster.sunset {
  padding-bottom: clamp(84px, 24vw, 120px);
}

@media (max-width: 600px) {
  .poster {
    padding-top: 16px;
  }

  .when {
    font-size: 1.1rem;
  }

  .title {
    margin: 4px 0 6px;
    font-size: clamp(1.9rem, 9vw, 2.3rem);
  }

  .silhouette {
    height: 92px;
  }

  .poster.sunset {
    padding-bottom: 64px;
  }
}

/* Handy: bis an den Bildschirmrand */
@media (max-width: 832px) {
  .poster {
    margin: 0 -16px;
  }
}
</style>

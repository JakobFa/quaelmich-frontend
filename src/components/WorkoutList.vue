<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import { getWorkouts } from '../api'
import LoadingNotice from './LoadingNotice.vue'
import WorkoutProfile from './WorkoutProfile.vue'
import { formatDuration } from '../plan/weeks'
import { workoutTypeLabels, type Workout, type WorkoutType } from '../types/workout'

const workouts = ref<Workout[]>([])
const selectedType = ref<WorkoutType | null>(null)

// Nur Trainingsarten anbieten, die es in der Liste auch gibt (in Bibliotheks-Reihenfolge)
const availableTypes = computed(() => [...new Set(workouts.value.map((w) => w.type))])

const visibleWorkouts = computed(() =>
  selectedType.value ? workouts.value.filter((w) => w.type === selectedType.value) : workouts.value,
)
const loading = ref(true)
const failed = ref(false)

function loadWorkouts() {
  loading.value = true
  failed.value = false
  getWorkouts()
    .then((result) => (workouts.value = result))
    .catch((error) => {
      console.log('error', error)
      failed.value = true
    })
    .finally(() => (loading.value = false))
}

function twoDigits(n: number) {
  return String(n).padStart(2, '0')
}

onMounted(loadWorkouts)
</script>

<template>
  <section>
    <h2 class="section-label">
      Bibliothek <span class="count">{{ twoDigits(visibleWorkouts.length) }}</span>
    </h2>

    <LoadingNotice v-if="loading" label="Lädt Workouts …" />

    <div v-else-if="failed" class="failed" role="alert">
      <p>Die Workouts konnten nicht geladen werden.</p>
      <button type="button" class="button button-ghost" @click="loadWorkouts">
        Nochmal versuchen
      </button>
    </div>

    <template v-else>
      <div
        v-if="availableTypes.length > 1"
        class="filters"
        role="group"
        aria-label="Nach Trainingsart filtern"
      >
        <button
          type="button"
          class="filter"
          :aria-pressed="selectedType === null"
          @click="selectedType = null"
        >
          Alle
        </button>
        <button
          v-for="type in availableTypes"
          :key="type"
          type="button"
          class="filter"
          :aria-pressed="selectedType === type"
          @click="selectedType = type"
        >
          {{ workoutTypeLabels[type] }}
        </button>
      </div>

      <ul class="workouts">
        <li v-for="(workout, index) in visibleWorkouts" :key="workout.id">
          <RouterLink :to="`/workouts/${workout.id}`" class="card">
            <span class="number">{{ twoDigits(index + 1) }}</span>

            <div class="body">
              <p class="type">{{ workoutTypeLabels[workout.type] }}</p>
              <h3 class="title">{{ workout.title }}</h3>

              <dl class="stats">
                <div class="stat">
                  <dt>Dauer</dt>
                  <dd>{{ formatDuration(workout.durationInMinutes) }}</dd>
                </div>
                <div class="stat">
                  <dt>TSS</dt>
                  <dd>{{ workout.tss }}</dd>
                </div>
              </dl>

              <WorkoutProfile :steps="workout.steps" class="profile" />
            </div>
          </RouterLink>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.section-label {
  margin: 0 0 16px;
  font-family: var(--font-heading);
  font-size: 1.3rem;
  font-weight: 400;
}

.count {
  color: var(--color-hot);
}

.failed p {
  margin: 0 0 12px;
  color: var(--color-hot);
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 18px;
}

.filter {
  padding: 6px 16px 6px 12px;
  border: 0;
  border-radius: var(--half-round);
  background: var(--color-panel-raised);
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
}

.filter:hover {
  background: var(--color-plum-light);
}

.filter[aria-pressed='true'] {
  background: var(--color-lilac);
  color: var(--color-plum);
}

.workouts {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 3px solid var(--color-text);
}

/* durchgehende Zeilen wie die Tage im Plan */
.card {
  color: inherit;
  text-decoration: none;
  display: flex;
  gap: 16px;
  align-items: flex-start;
  padding: 18px 0;
  border-bottom: 1px solid var(--color-panel-raised);
  transition: background-color 0.15s;
}

.card:hover {
  background: var(--color-panel);
}

.number {
  min-width: 2.2em;
  font-family: var(--font-heading);
  font-size: 1.5rem;
  line-height: 1.2;
  color: var(--color-lilac);
}

.body {
  flex: 1;
  min-width: 0;
}

.title {
  font-family: var(--font-heading);
  font-weight: 400; /* Bowlby One gibt es nur in einer Stärke */
  margin: 0 0 10px;
  font-size: 1.45rem;
  letter-spacing: -0.01em;
  line-height: 1.2;
}

.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  margin: 0;
}

.stat {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.stat dt {
  color: var(--color-text-muted);
}

.stat dd {
  margin: 0;
  font-weight: 700;
}

.type {
  margin: 0 0 2px;
  font-family: var(--font-display);
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-lilac);
}

.profile {
  margin-top: 14px;
}
</style>

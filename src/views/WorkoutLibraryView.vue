<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { getMyWorkouts } from '../api'
import { auth } from '../auth'
import WorkoutList from '../components/WorkoutList.vue'
import WorkoutProfile from '../components/WorkoutProfile.vue'
import { formatDuration } from '../plan/weeks'
import { workoutTypeLabels, type Workout } from '../types/workout'
import PageHead from '../components/PageHead.vue'

/** eigene Workouts – nur mit Login */
const own = ref<Workout[]>([])

onMounted(async () => {
  if (!auth.isLoggedIn.value) return
  try {
    own.value = await getMyWorkouts()
  } catch {
    own.value = [] // dann eben nur die Bibliothek
  }
})
</script>

<template>
  <section>
    <PageHead title="Workouts" motif="rings">
      Alle Workouts, aus denen quaelmich deinen Plan zusammenstellt. Leistung in Prozent deiner FTP.
    </PageHead>

    <div v-if="auth.isLoggedIn.value" class="own">
      <div class="own-head">
        <h2 class="section-label">Eigene Workouts</h2>
        <RouterLink to="/workouts/neu" class="button">＋ Eigenes Workout bauen</RouterLink>
      </div>
      <p v-if="own.length === 0" class="hint">
        Bau dir deine eigenen Einheiten – fahrbar im Player, als .fit und für jeden Tag im Plan
        eintauschbar.
      </p>
      <ul v-else class="own-list">
        <li v-for="workout in own" :key="workout.id">
          <RouterLink :to="`/workouts/${workout.id}`" class="own-card">
            <span class="type">{{ workoutTypeLabels[workout.type] }}</span>
            <strong>{{ workout.title }}</strong>
            <span class="facts"
              >{{ formatDuration(workout.durationInMinutes) }} · TSS {{ workout.tss }}</span
            >
            <WorkoutProfile :steps="workout.steps" class="profile" />
          </RouterLink>
        </li>
      </ul>
    </div>

    <WorkoutList />
  </section>
</template>

<style scoped>
.own {
  margin-bottom: 32px;
}

.own-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  margin-bottom: 12px;
}

.own-head .section-label {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.3rem;
  font-weight: 400;
}

.hint {
  margin: 0;
  color: var(--color-text-muted);
}

.own-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.own-card {
  display: grid;
  gap: 4px;
  padding: 12px;
  background: var(--color-plum);
  color: inherit;
  text-decoration: none;
}

.type,
.facts {
  font-family: var(--font-display);
  font-size: 0.9rem;
  color: var(--color-lilac);
}

.profile {
  height: 40px;
  margin-top: 4px;
}
</style>

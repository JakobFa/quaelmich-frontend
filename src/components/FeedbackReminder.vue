<script setup lang="ts">
import type { PlannedWorkout } from '../types/plan'

/** Erinnerung: vergangene Tage ohne Rückmeldung (die ersten fünf als Link) */
defineProps<{ missing: PlannedWorkout[] }>()

function formatShortDay(iso: string) {
  return new Date(iso).toLocaleDateString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })
}
</script>

<template>
  <div class="panel reminder" role="status">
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
</template>

<style scoped>
.reminder {
  margin-top: 16px;
}

.reminder-title {
  margin: 0 0 4px;
  font-family: var(--font-display);
  font-weight: 700;
}

.reminder-title {
  color: var(--color-hot);
}

.reminder .hint {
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
</style>

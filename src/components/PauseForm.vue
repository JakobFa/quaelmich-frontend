<script setup lang="ts">
/**
 * Formular "Plan pausieren": von–bis wählen. Das Pausieren selbst (und die Fehlermeldung) bleibt bei der Seite, die
 * auch das Beenden der Pause anbietet.
 */
defineProps<{ today: string; pausing: boolean; error: string }>()
const from = defineModel<string>('from', { required: true })
const to = defineModel<string>('to', { required: true })
const emit = defineEmits<{ pause: []; cancel: [] }>()
</script>

<template>
  <div class="panel pause-form reveal">
    <p class="paused-title">Plan pausieren</p>
    <p class="hint">
      Urlaub, krank, keine Zeit? In der Pause stehen keine Workouts an, und sie verschwinden aus
      intervals.icu. Nach einer Pause ab 4 Tagen wird das erste harte Training sanfter.
    </p>
    <div class="pause-dates">
      <label>
        Von
        <input v-model="from" type="date" :min="today" />
      </label>
      <label>
        Bis
        <input v-model="to" type="date" :min="from" />
      </label>
    </div>
    <div class="pause-actions">
      <button
        type="button"
        class="button"
        :disabled="pausing || !from || !to"
        @click="emit('pause')"
      >
        Pausieren
      </button>
      <button type="button" class="button button-ghost" @click="emit('cancel')">Abbrechen</button>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.error {
  margin: 0 0 12px;
  color: var(--color-hot);
}

.pause-form {
  margin-top: 16px;
}

.paused-title {
  margin: 0 0 4px;
  font-family: var(--font-display);
  font-weight: 700;
}

.pause-form .hint {
  margin: 0 0 10px;
  font-size: 0.85rem;
  color: var(--color-text-muted);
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
</style>

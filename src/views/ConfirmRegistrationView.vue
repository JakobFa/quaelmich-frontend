<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError, confirmRegistration } from '../api'
import PageHead from '../components/PageHead.vue'

const route = useRoute()
const router = useRouter()
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))

const saving = ref(false)
/** endgültig: mit diesem Link geht es nicht weiter */
const problem = ref<'invalid' | 'exists' | 'full' | null>(null)
const errorMessage = ref('')

// Erst auf Knopfdruck: Manche Mailprogramme öffnen Links vorab, das soll noch kein Konto anlegen
async function confirm() {
  saving.value = true
  errorMessage.value = ''
  try {
    await confirmRegistration(token.value)
    router.replace('/onboarding')
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 0
    if (status === 400) problem.value = 'invalid'
    else if (status === 409) problem.value = 'exists'
    else if (status === 403) problem.value = 'full'
    else if (status === 429) errorMessage.value = 'Zu viele Versuche – bitte warte eine Weile.'
    else errorMessage.value = 'Das hat nicht geklappt. Bitte versuch es gleich nochmal.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="narrow">
    <PageHead title="Konto erstellen" motif="disc" />

    <div v-if="problem === 'exists'" class="panel" role="alert">
      <h2 class="panel-title">Konto gibt es schon</h2>
      <p>Mit dieser E-Mail gibt es schon ein Konto. Melde dich einfach an.</p>
      <RouterLink to="/login" class="button">Anmelden</RouterLink>
    </div>

    <div v-else-if="problem === 'full'" class="panel" role="alert">
      <h2 class="panel-title">Alle Plätze vergeben</h2>
      <p>
        Inzwischen sind alle freien Plätze vergeben. Mit einem Einladungscode kannst du dich
        trotzdem registrieren.
      </p>
      <RouterLink to="/login?mode=register" class="button">Mit Code registrieren</RouterLink>
    </div>

    <div v-else-if="!token || problem === 'invalid'" class="panel" role="alert">
      <h2 class="panel-title">Link ungültig</h2>
      <p>
        Dieser Link ist abgelaufen oder wurde schon benutzt. Hast du dein Konto schon bestätigt,
        melde dich an. Sonst registrier dich nochmal, dann bekommst du einen neuen Link.
      </p>
      <div class="actions">
        <RouterLink to="/login" class="button">Anmelden</RouterLink>
        <RouterLink to="/login?mode=register" class="button button-ghost"
          >Neu registrieren</RouterLink
        >
      </div>
    </div>

    <div v-else class="panel">
      <h2 class="panel-title">Fast geschafft</h2>
      <p>Bestätige deine E-Mail-Adresse, dann ist dein Konto fertig.</p>
      <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
      <button type="button" class="button" :disabled="saving" @click="confirm">
        {{ saving ? 'Einen Moment …' : 'E-Mail bestätigen' }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.narrow {
  max-width: 440px;
}

.panel {
  margin-top: 12px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.error {
  margin: 0 0 16px;
  color: var(--color-hot);
}
</style>

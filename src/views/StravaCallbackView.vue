<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError, connectStrava } from '../api'
import LoadingNotice from '../components/LoadingNotice.vue'
import { STRAVA_FULL, takeExpectedState, takePurpose } from '../strava/oauth'
import PageHead from '../components/PageHead.vue'

const route = useRoute()
const router = useRouter()
const errorMessage = ref('')

function param(name: string): string {
  const value = route.query[name]
  return typeof value === 'string' ? value : ''
}

onMounted(async () => {
  const expectedState = takeExpectedState()
  const purpose = takePurpose()
  if (param('error')) {
    errorMessage.value = 'Du hast den Zugriff bei Strava nicht erlaubt.'
    return
  }
  if (!expectedState || param('state') !== expectedState) {
    errorMessage.value =
      'Die Anmeldung bei Strava ist abgelaufen. Bitte starte sie nochmal in den Einstellungen.'
    return
  }
  if (!param('scope').includes('activity:read')) {
    errorMessage.value =
      'Ohne die Erlaubnis „Aktivitäten ansehen“ kann quaelmich deine Fahrten nicht übernehmen.'
    return
  }
  try {
    await connectStrava(param('code'), param('scope'), purpose)
    router.replace({ name: 'settings', hash: '#strava' })
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 0
    if (status === 409) errorMessage.value = STRAVA_FULL
    else if (status === 422)
      errorMessage.value = 'Strava hat die Verbindung abgelehnt. Bitte versuch es nochmal.'
    else errorMessage.value = 'Verbinden hat nicht geklappt. Bitte versuch es später nochmal.'
  }
})
</script>

<template>
  <section>
    <PageHead title="Strava" motif="rings" />
    <LoadingNotice v-if="!errorMessage" label="Verbinde mit Strava …" />
    <div v-else class="panel" role="alert">
      <p class="error">{{ errorMessage }}</p>
      <RouterLink to="/einstellungen#strava" class="button button-ghost"
        >Zurück zu den Einstellungen</RouterLink
      >
    </div>
  </section>
</template>

<style scoped>
.error {
  margin: 0 0 16px;
  color: var(--color-hot);
}
</style>

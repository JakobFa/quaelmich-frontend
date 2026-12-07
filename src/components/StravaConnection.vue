<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import {
  disconnectStrava,
  getStravaProfile,
  getStravaStatus,
  saveMyAthlete,
  setStravaDescriptions,
  setStravaUploads,
  type StravaProfileSuggestion,
  type StravaStatus,
} from '../api'
import { STRAVA_FULL, STRAVA_SCOPE, STRAVA_WRITE_SCOPE, startStravaLogin } from '../strava/oauth'
import type { Athlete } from '../types/athlete'

const props = defineProps<{ athlete?: Athlete | null }>()
const emit = defineEmits<{ 'athlete-updated': [athlete: Athlete] }>()

const status = ref<StravaStatus | null>(null)
const suggestion = ref<StravaProfileSuggestion | null>(null)
const busy = ref(false)
const errorMessage = ref('')
const applied = ref(false)
const suggestionFailed = ref(false)

onMounted(async () => {
  try {
    status.value = await getStravaStatus()
  } catch {
    errorMessage.value = 'Status konnte nicht geladen werden.'
    return
  }
  if (status.value.connected) {
    try {
      suggestion.value = await getStravaProfile()
    } catch {
      suggestionFailed.value = true
    }
  }
})

type Field = 'ftp' | 'weightKg' | 'maxHeartRate'

const fieldLabels: Record<Field, { label: string; unit: string }> = {
  ftp: { label: 'FTP', unit: 'W' },
  weightKg: { label: 'Gewicht', unit: 'kg' },
  maxHeartRate: { label: 'Maximalpuls', unit: 'bpm' },
}

/** Strava-Zonen, wenn sie sich von den eigenen unterscheiden */
const zoneDifference = computed(() => {
  const strava = suggestion.value?.heartRateZoneStarts
  if (!props.athlete || !suggestion.value?.profileAccess || !strava) return null
  const own = props.athlete.heartRateZoneStarts ?? []
  // Standardzonen aus dem Maximalpuls muss niemand übernehmen – die rechnet quaelmich selbst
  if (!suggestion.value.customZones) return null
  return strava.join() === own.join() ? null : { current: own, strava }
})

const hasChanges = computed(() => differences.value.length > 0 || zoneDifference.value !== null)

/** Nur Werte, die es bei Strava gibt und die sich vom eigenen Profil unterscheiden */
const differences = computed(() => {
  const athlete = props.athlete
  const values = suggestion.value
  if (!athlete || !values?.profileAccess) return []
  return (Object.keys(fieldLabels) as Field[])
    .filter((field) => values[field] != null && values[field] !== athlete[field])
    .map((field) => ({
      field,
      ...fieldLabels[field],
      current: athlete[field] ?? null,
      strava: values[field]!,
    }))
})

function formatValue(value: number | null, unit: string) {
  return value == null ? '–' : `${value.toLocaleString('de-DE')} ${unit}`
}

/** Wer das Schreiben eingeschaltet hat, behält beim neu Verbinden die Erlaubnis dafür */
function connect(
  scope = status.value?.writeDescriptions || status.value?.uploadRides
    ? STRAVA_WRITE_SCOPE
    : STRAVA_SCOPE,
  purpose?: string,
) {
  if (status.value?.clientId) startStravaLogin(status.value.clientId, scope, purpose)
}

async function toggleUploads(enabled: boolean) {
  if (enabled && !status.value?.canWriteActivities) {
    // Strava fragt einmal nach der Erlaubnis; zurück in quaelmich ist der Schalter dann an
    connect(STRAVA_WRITE_SCOPE, 'uploads')
    return
  }
  busy.value = true
  errorMessage.value = ''
  try {
    status.value = await setStravaUploads(enabled)
  } catch {
    errorMessage.value = 'Speichern hat nicht geklappt.'
  } finally {
    busy.value = false
  }
}

async function toggleDescriptions(enabled: boolean) {
  if (enabled && !status.value?.canWriteActivities) {
    // Strava fragt einmal nach der Erlaubnis; zurück in quaelmich ist der Schalter dann an
    connect(STRAVA_WRITE_SCOPE)
    return
  }
  busy.value = true
  errorMessage.value = ''
  try {
    status.value = await setStravaDescriptions(enabled)
  } catch {
    errorMessage.value = 'Speichern hat nicht geklappt.'
  } finally {
    busy.value = false
  }
}

async function applySuggestion() {
  if (!props.athlete) return
  busy.value = true
  errorMessage.value = ''
  try {
    const changes: Partial<Athlete> = Object.fromEntries(
      differences.value.map((d) => [d.field, d.strava]),
    )
    if (zoneDifference.value) changes.heartRateZoneStarts = zoneDifference.value.strava
    emit('athlete-updated', await saveMyAthlete({ ...props.athlete, ...changes }))
    applied.value = true
  } catch {
    errorMessage.value = 'Übernehmen hat nicht geklappt.'
  } finally {
    busy.value = false
  }
}

async function disconnect() {
  busy.value = true
  errorMessage.value = ''
  try {
    await disconnectStrava()
    status.value = { ...status.value!, connected: false, athleteName: null, connectedAt: null }
    suggestion.value = null
  } catch {
    errorMessage.value = 'Trennen hat nicht geklappt.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <!-- Ohne Strava-App auf dem Server wird der Bereich gar nicht angezeigt -->
  <div v-if="status?.available || errorMessage" class="panel">
    <h2 class="panel-title">Strava <span class="beta">Beta</span></h2>

    <template v-if="status?.connected">
      <p class="connected">
        ✓ Verbunden<template v-if="status.athleteName">
          als <strong>{{ status.athleteName }}</strong></template
        >
      </p>

      <!-- Profilwerte aus Strava übernehmen -->
      <div v-if="suggestion && !suggestion.profileAccess" class="suggestion">
        <p>
          quaelmich kann FTP, Gewicht und Pulszonen aus Strava übernehmen – dafür einmal neu
          verbinden und „Profil ansehen“ erlauben.
        </p>
        <button type="button" class="button button-ghost" :disabled="busy" @click="connect()">
          Neu verbinden
        </button>
      </div>
      <div v-else-if="hasChanges" class="suggestion">
        <p class="suggestion-title">Von Strava übernehmen?</p>
        <table>
          <thead>
            <tr>
              <th scope="col"></th>
              <th scope="col">quaelmich</th>
              <th scope="col">Strava</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in differences" :key="d.field">
              <th scope="row">{{ d.label }}</th>
              <td>{{ formatValue(d.current, d.unit) }}</td>
              <td class="strava-value">{{ formatValue(d.strava, d.unit) }}</td>
            </tr>
            <tr v-if="zoneDifference">
              <th scope="row">Pulszonen (Z2–Z5 ab)</th>
              <td>
                {{ zoneDifference.current.length ? zoneDifference.current.join(' / ') : '–' }}
              </td>
              <td class="strava-value">{{ zoneDifference.strava.join(' / ') }}</td>
            </tr>
          </tbody>
        </table>
        <p
          v-if="
            differences.some((d) => d.field === 'maxHeartRate') &&
            suggestion?.maxHeartRateSource === 'ACTIVITIES'
          "
          class="hint small"
        >
          Höchster Puls deiner Strava-Aktivitäten der letzten 90 Tage – dein echter Maximalpuls kann
          etwas höher liegen.
        </p>
        <button type="button" class="button" :disabled="busy" @click="applySuggestion">
          Übernehmen
        </button>
      </div>
      <p v-else-if="applied" class="hint">✓ Übernommen.</p>
      <p v-else-if="suggestionFailed" class="hint">
        Dein Strava-Profil (FTP, Gewicht, Puls) konnte gerade nicht gelesen werden.
      </p>
      <p v-else-if="suggestion?.profileAccess && athlete" class="hint">
        ✓ Dein Profil passt zu Strava.
        <template v-if="suggestion.maxHeartRate == null">
          Einen Maximalpuls kennt Strava nicht – trag ihn unter „Angaben ändern“ selbst ein.
        </template>
      </p>

      <div class="describe">
        <label class="describe-toggle">
          <input
            type="checkbox"
            :checked="status.writeDescriptions"
            :disabled="busy"
            @change="toggleDescriptions(($event.target as HTMLInputElement).checked)"
          />
          Training in die Strava-Beschreibung schreiben und den Titel setzen
        </label>
        <p class="hint small">
          Hast du bestätigt, dass eine Fahrt dein geplantes Training war, schreibt quaelmich
          darunter, was es war, den Ablauf, geplant gegen gefahren und deine Bewertung. Hat die
          Fahrt noch den Standardtitel von Strava ("Radfahrt am Abend"), heißt sie danach wie das
          Training. Pendel- und Zusatzfahrten bleiben unberührt, dein eigener Text und eigene Titel
          auch.
          <template v-if="!status.canWriteActivities">
            Beim Einschalten fragt Strava einmal nach der Erlaubnis, Aktivitäten zu bearbeiten.
          </template>
        </p>
      </div>

      <div class="describe">
        <label class="describe-toggle">
          <input
            type="checkbox"
            :checked="status.uploadRides"
            :disabled="busy"
            @change="toggleUploads(($event.target as HTMLInputElement).checked)"
          />
          Fahrten aus dem Player automatisch zu Strava hochladen
        </label>
        <p class="hint small">
          Fährst du ein Training im Player mit deinem Trainer, lädt quaelmich es am Ende als
          Indoor-Fahrt bei Strava hoch – mit Watt, Trittfrequenz, Puls und der Strecke, die dein
          Trainer meldet.
          <template v-if="!status.canWriteActivities">
            Beim Einschalten fragt Strava einmal nach der Erlaubnis, Aktivitäten anzulegen.
          </template>
        </p>
      </div>

      <p class="hint">
        Deine Radfahrten der letzten 42 Tage werden beim Öffnen des Plans und jede Nacht von Strava
        geholt – auch Pendelfahrten von der Apple Watch. Gibt es eine Fahrt auch in intervals.icu,
        zählt sie nur einmal. Strava erlaubt höchstens 7 Tage Zwischenspeicher: quaelmich behält die
        Werte höchstens 6 Tage und holt sie danach neu. Beim Trennen (oder wenn du den Zugriff bei
        Strava entziehst) werden alle von Strava übernommenen Daten gelöscht, du bekommst eine
        Bestätigung per E-Mail.
      </p>
      <button type="button" class="button button-ghost" :disabled="busy" @click="disconnect">
        Trennen
      </button>
    </template>

    <template v-else-if="status">
      <p class="hint">
        Übernimmt gefahrene Einheiten direkt von Strava, z. B. von der Apple Watch oder der
        Strava-App – und auf Wunsch FTP, Gewicht und Maximalpuls. Gelesen werden Datum, Sportart,
        Dauer, Distanz sowie Leistungs- und Pulswerte deiner Fahrten, keine GPS-Strecken. Du kannst
        die Verbindung jederzeit trennen; dann wird alles gelöscht und du bekommst eine Bestätigung
        per E-Mail.
      </p>
      <p v-if="status.full" class="full" role="status">{{ STRAVA_FULL }}</p>
      <button v-else type="button" class="strava-button" @click="connect()">
        Connect with Strava
      </button>
    </template>

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
    <p class="powered">Powered by Strava</p>
  </div>
</template>

<style scoped>
.beta {
  margin-left: 6px;
  padding: 1px 6px;
  font-family: var(--font-display);
  font-size: 0.8rem;
  font-style: normal;
  vertical-align: middle;
  color: var(--color-ink);
  background: var(--color-lilac);
}

.connected {
  margin: 0 0 8px;
}

.hint {
  margin: 0 0 16px;
  font-size: 0.9rem;
  color: var(--color-text-muted);
}

.hint.small {
  margin: 8px 0 12px;
  font-size: 0.8rem;
}

.full {
  margin: 0 0 16px;
  color: var(--color-hot);
}

.describe {
  margin: 12px 0 16px;
}

.describe-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  cursor: pointer;
}

.describe-toggle input {
  width: 18px;
  height: 18px;
  accent-color: #fc5200;
}

.describe .hint.small {
  margin: 4px 0 0 26px;
}

.suggestion {
  margin: 12px 0 16px;
  padding: 12px;
  border: 2px dashed #fc5200;
}

.suggestion p {
  margin: 0 0 12px;
}

.suggestion-title {
  font-weight: 700;
}

.suggestion table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--font-display);
}

.suggestion th,
.suggestion td {
  padding: 4px 8px 4px 0;
  text-align: left;
}

.suggestion thead th {
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.suggestion tbody th {
  font-weight: 400;
  color: var(--color-text-muted);
}

.strava-value {
  font-weight: 700;
  color: #fc5200;
}

/* Farbe und Höhe nach den Strava-Markenrichtlinien */
.strava-button {
  height: 48px;
  padding: 0 20px;
  border: 0;
  background: #fc5200;
  color: #fff;
  font-weight: 700;
  font-size: 1rem;
  cursor: pointer;
}

.strava-button:hover {
  filter: brightness(1.1);
}

.powered {
  margin: 16px 0 0;
  font-family: var(--font-display);
  font-size: 0.85rem;
  font-weight: 700;
  color: #fc5200;
}

.error {
  margin: 12px 0 0;
  color: var(--color-hot);
}
</style>

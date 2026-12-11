<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import {
  deleteOutdoorRoute,
  getOutdoorRoutes,
  getStravaStatus,
  refreshOutdoorRoutes,
  saveOutdoorRoute,
} from '../api'
import {
  GpxError,
  describeRoute,
  matchingRoutes,
  parseGpx,
  routeSurfaceLabels,
  type GpxSummary,
  type OutdoorRoutes,
  type RouteSurface,
} from '../plan/outdoorRoutes'
import { ROUTE_PLANNERS, type ElevationAdvice, type RouteDistance } from '../plan/routeDistance'
import { STRAVA_SCOPE, STRAVA_WRITE_SCOPE, startStravaLogin } from '../strava/oauth'

/** Passende eigene Runden (Strava + GPX), Links zu Planern und GPX hinzufügen */
const props = defineProps<{ distance: RouteDistance; advice: ElevationAdvice | null }>()

const data = ref<OutdoorRoutes | null>(null)
/** Backend kennt die Runden noch nicht oder antwortet nicht: dann nur die Planer-Links */
const unavailable = ref(false)
const busy = ref(false)
const errorMessage = ref('')

async function load(refresh = false) {
  busy.value = true
  try {
    data.value = refresh ? await refreshOutdoorRoutes() : await getOutdoorRoutes()
    unavailable.value = false
  } catch {
    if (!data.value) unavailable.value = true
  } finally {
    busy.value = false
  }
}
onMounted(() => load())

const matches = computed(() =>
  data.value ? matchingRoutes(data.value.routes, props.distance, props.advice) : [],
)
const gpxRoutes = computed(() => data.value?.routes.filter((route) => route.source === 'GPX') ?? [])
const hasStravaRoutes = computed(
  () => data.value?.routes.some((route) => route.source === 'STRAVA') ?? false,
)

/** Private Strava-Routen: einmal bei Strava erlauben (zurück landet man in den Einstellungen) */
async function allowPrivateRoutes() {
  try {
    const status = await getStravaStatus()
    if (!status.clientId) return
    const write = status.writeDescriptions || status.uploadRides
    startStravaLogin(status.clientId, write ? STRAVA_WRITE_SCOPE : STRAVA_SCOPE)
  } catch {
    errorMessage.value = 'Strava ist gerade nicht erreichbar.'
  }
}

// ---------- GPX hinzufügen ----------

const adding = ref(false)
const gpx = ref<GpxSummary | null>(null)
const gpxName = ref('')
const gpxSurface = ref<RouteSurface>('ROAD')
const gpxError = ref('')

async function readFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  gpx.value = null
  gpxError.value = ''
  if (!file) return
  if (file.size > 20 * 1024 * 1024) {
    gpxError.value = 'Die Datei ist zu groß (höchstens 20 MB).'
    return
  }
  try {
    const summary = parseGpx(await file.text())
    gpx.value = summary
    gpxName.value = (summary.name ?? file.name.replace(/\.gpx$/i, '')).slice(0, 80)
  } catch (error) {
    gpxError.value = error instanceof GpxError ? error.message : 'Die Datei ließ sich nicht lesen.'
  }
}

async function saveGpx() {
  if (!gpx.value || !gpxName.value.trim()) return
  busy.value = true
  gpxError.value = ''
  try {
    const route = await saveOutdoorRoute({
      name: gpxName.value.trim(),
      distanceMeters: gpx.value.distanceMeters,
      elevationGainMeters: gpx.value.elevationGainMeters,
      surface: gpxSurface.value,
    })
    data.value?.routes.push(route)
    gpx.value = null
    adding.value = false
  } catch {
    gpxError.value = 'Speichern hat nicht geklappt. Höchstens 50 eigene Runden.'
  } finally {
    busy.value = false
  }
}

async function remove(id: string) {
  busy.value = true
  errorMessage.value = ''
  try {
    await deleteOutdoorRoute(id)
    if (data.value) data.value.routes = data.value.routes.filter((route) => route.id !== id)
  } catch {
    errorMessage.value = 'Löschen hat nicht geklappt.'
  } finally {
    busy.value = false
  }
}

const gpxKm = computed(() =>
  gpx.value ? (Math.round(gpx.value.distanceMeters / 100) / 10).toLocaleString('de-DE') : '',
)
</script>

<template>
  <div class="routes" data-test="outdoor-routes">
    <template v-if="!unavailable">
      <h4 class="subtitle">Deine passenden Runden</h4>
      <p v-if="!data" class="muted">Lädt deine Runden …</p>
      <template v-else>
        <ul v-if="matches.length" class="matches">
          <li v-for="{ route } in matches" :key="route.id" class="match" data-test="route-match">
            <span class="name"> <template v-if="route.starred">★ </template>{{ route.name }} </span>
            <span class="meta">{{ describeRoute(route) }}</span>
            <a v-if="route.url" :href="route.url" target="_blank" rel="noopener" class="open"
              >Bei Strava öffnen ›</a
            >
            <span v-else class="meta">eigene GPX-Runde</span>
          </li>
        </ul>
        <p v-else-if="data.routes.length" class="muted" data-test="no-match">
          Keine deiner {{ data.routes.length }} Runden passt zu dieser Einheit.
        </p>
        <p v-else class="muted">Du hast noch keine Runden gespeichert.</p>

        <p v-if="!data.stravaConnected" class="muted small">
          Verbinde Strava in den
          <RouterLink to="/einstellungen#strava">Einstellungen</RouterLink>, dann schlägt quaelmich
          auch deine gespeicherten Strava-Routen vor.
        </p>
        <p v-else-if="data.stravaFailed" class="muted small">
          Strava antwortet gerade nicht.
          <button type="button" class="link" :disabled="busy" @click="load(true)">
            Nochmal versuchen
          </button>
        </p>
        <p v-else class="muted small">
          <template v-if="!hasStravaRoutes">Bei Strava sind keine Radrouten gespeichert. </template>
          <template v-if="!data.stravaPrivateRoutes">
            Private Strava-Routen siehst du, wenn du sie
            <button type="button" class="link" @click="allowPrivateRoutes">
              bei Strava erlaubst</button
            >.
          </template>
          <button type="button" class="link" :disabled="busy" @click="load(true)">
            Strava-Routen neu laden
          </button>
        </p>
      </template>
    </template>

    <h4 class="subtitle">Neue Runde planen</h4>
    <p class="planners">
      <a
        v-for="planner in ROUTE_PLANNERS"
        :key="planner.name"
        :href="planner.url"
        target="_blank"
        rel="noopener"
        class="planner"
        >{{ planner.name }} ›</a
      >
    </p>
    <p class="muted small">
      Die Länge stellst du dort selbst ein. Aus Komoot und anderen Planern kannst du die Runde als
      GPX-Datei herunterladen und hier hinzufügen.
    </p>

    <template v-if="!unavailable">
      <button
        v-if="!adding"
        type="button"
        class="button button-ghost add"
        data-test="add-gpx"
        @click="adding = true"
      >
        GPX-Runde hinzufügen
      </button>
      <div v-else class="add-form reveal">
        <label class="label" for="gpx-file">GPX-Datei</label>
        <input id="gpx-file" type="file" accept=".gpx,application/gpx+xml" @change="readFile" />
        <template v-if="gpx">
          <p class="summary" data-test="gpx-summary">
            {{ gpxKm }} km · {{ gpx.elevationGainMeters }} hm
          </p>
          <label class="label" for="gpx-name">Name</label>
          <input id="gpx-name" v-model="gpxName" type="text" maxlength="80" class="input" />
          <fieldset class="surface-choice">
            <legend class="label">Untergrund</legend>
            <label v-for="surface in ['ROAD', 'GRAVEL', 'MIXED'] as const" :key="surface">
              <input v-model="gpxSurface" type="radio" name="gpx-surface" :value="surface" />
              {{ routeSurfaceLabels[surface] }}
            </label>
          </fieldset>
          <p class="muted small">
            quaelmich speichert nur Name, Länge, Höhenmeter und Untergrund, keine GPS-Punkte und
            keinen Startpunkt.
          </p>
          <button type="button" class="button" :disabled="busy || !gpxName.trim()" @click="saveGpx">
            Runde speichern
          </button>
        </template>
        <p v-if="gpxError" class="error" role="alert">{{ gpxError }}</p>
        <button type="button" class="link cancel" @click="((adding = false), (gpx = null))">
          Abbrechen
        </button>
      </div>

      <details v-if="gpxRoutes.length" class="own">
        <summary>Deine GPX-Runden ({{ gpxRoutes.length }})</summary>
        <ul>
          <li v-for="route in gpxRoutes" :key="route.id">
            <span>
              {{ route.name }} <span class="meta">{{ describeRoute(route) }}</span>
            </span>
            <button
              type="button"
              class="link"
              :disabled="busy"
              :aria-label="`${route.name} löschen`"
              @click="remove(route.id)"
            >
              Löschen
            </button>
          </li>
        </ul>
      </details>
      <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
    </template>
  </div>
</template>

<style scoped>
.routes {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 2px solid var(--color-panel-raised);
}

.subtitle {
  margin: 0 0 8px;
  font-family: var(--font-heading);
  font-weight: 400;
  font-size: 1.05rem;
}

.subtitle:not(:first-child) {
  margin-top: 18px;
}

.matches {
  list-style: none;
  margin: 0 0 10px;
  padding: 0;
  display: grid;
  gap: 8px;
}

.match {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 12px;
  padding: 10px 24px 10px 14px;
  border-radius: var(--half-round);
  background: var(--color-panel-raised);
}

.name {
  font-weight: 800;
}

.meta {
  font-size: 0.95rem;
  color: var(--color-text-muted);
}

.open {
  margin-left: auto;
  font-weight: 700;
  color: var(--color-signal);
}

.muted {
  margin: 0 0 8px;
  color: var(--color-text-muted);
}

.small {
  font-size: 0.95rem;
}

.link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-lilac);
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.planners {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 8px;
}

.planner {
  padding: 6px 18px 6px 12px;
  border: 2px solid var(--color-lilac);
  border-radius: var(--half-round);
  color: var(--color-lilac);
  font-weight: 700;
  text-decoration: none;
}

.add {
  margin-top: 4px;
}

.add-form {
  display: grid;
  gap: 6px;
  max-width: 420px;
}

.summary {
  margin: 4px 0;
  font-family: var(--font-heading);
  color: var(--color-signal);
}

.input {
  padding: 8px 10px;
  border: 2px solid var(--color-panel-raised);
  background: var(--color-ink);
  color: var(--color-text);
  font: inherit;
}

.surface-choice {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin: 0;
  padding: 0;
  border: 0;
}

.cancel {
  justify-self: start;
}

.own {
  margin-top: 14px;
}

.own summary {
  cursor: pointer;
  color: var(--color-lilac);
  font-weight: 700;
}

.own ul {
  list-style: none;
  margin: 8px 0 0;
  padding: 0;
  display: grid;
  gap: 6px;
}

.own li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.error {
  margin: 8px 0 0;
  color: var(--color-hot);
}
</style>

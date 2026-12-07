<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import { generatePlan, getMyAthlete, saveMyAthlete } from '../api'
import MoreEventsPanel from '../components/MoreEventsPanel.vue'
import LoadingNotice from '../components/LoadingNotice.vue'
import { powerZones, type PowerZone } from '../plan/zones'
import { formatRange, heartRateZonesOf, rangeFor } from '../plan/heartRate'
import {
  effectiveThresholdHeartRate,
  eventGoalLabels,
  eventTypeLabels,
  levelLabels,
  trainingModeLabels,
  trainingGoalLabels,
  weekdayLabels,
  type Athlete,
  type WeeklyAvailability,
} from '../types/athlete'
import PageHead from '../components/PageHead.vue'

const athlete = ref<Athlete | null>(null)
const loading = ref(true)
/** Rückmeldung nach dem Speichern eines Bereichs (siehe OnboardingView) */
const savedSection = useRoute().query.gespeichert === '1'

onMounted(async () => {
  try {
    athlete.value = await getMyAthlete()
  } catch {
    athlete.value = null
  }
  loading.value = false
})

const heartRateZones = computed(() => heartRateZonesOf(athlete.value))

// Verfügbarkeit direkt hier ändern: Der Plan wird ab heute angepasst, Vergangenes bleibt
const availabilityDraft = ref<WeeklyAvailability | null>(null)
const availabilitySaving = ref(false)
const availabilityMessage = ref('')
const availabilityError = ref(false)

function editAvailability() {
  if (!athlete.value) return
  availabilityDraft.value = { ...athlete.value.availability }
  availabilityMessage.value = ''
}

async function saveAvailability() {
  if (!athlete.value || !availabilityDraft.value) return
  availabilitySaving.value = true
  availabilityError.value = false
  try {
    athlete.value = await saveMyAthlete({ ...athlete.value, availability: availabilityDraft.value })
    await generatePlan()
    availabilityDraft.value = null
    availabilityMessage.value = '✓ Plan ab heute angepasst – Erledigtes bleibt erhalten.'
  } catch {
    availabilityError.value = true
  } finally {
    availabilitySaving.value = false
  }
}

const totalHours = computed(() =>
  athlete.value ? Object.values(athlete.value.availability).reduce((sum, h) => sum + h, 0) : 0,
)

const wattsPerKg = computed(() =>
  athlete.value?.ftp && athlete.value.weightKg
    ? (athlete.value.ftp / athlete.value.weightKg).toLocaleString('de-DE', {
        maximumFractionDigits: 1,
      })
    : '–',
)

function formatDate(isoDate: string) {
  return new Date(isoDate).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatNumber(hours: number) {
  return hours.toLocaleString('de-DE')
}

/** "≤ 140 W", "141–190 W", "≥ 378 W" */
function formatPowerZone(zone: PowerZone, ftp: number) {
  const watts = (percent: number) => Math.round((ftp * percent) / 100)
  if (zone.zone === 1) return `≤ ${watts(zone.upTo)} W`
  if (zone.upTo === Infinity) return `≥ ${watts(zone.from)} W`
  return `${watts(zone.from)}–${watts(zone.upTo)} W`
}

/** Auswahl in halben Stunden von 0 bis 12; ein schon gespeicherter krummer Wert (z. B. 1,25) bleibt wählbar */
function hourOptions(current: number | undefined): number[] {
  const options = Array.from({ length: 25 }, (_, i) => i / 2)
  if (current !== undefined && !options.includes(current)) {
    options.push(current)
    options.sort((a, b) => a - b)
  }
  return options
}
</script>

<template>
  <section>
    <PageHead title="Profil" motif="halves">
      Dein sportliches Profil: Werte, Zonen, Ziel und Zeit fürs Training. Verbindungen, KI und Konto
      findest du unter
      <RouterLink to="/einstellungen">Einstellungen</RouterLink>.
    </PageHead>
    <p v-if="savedSection" class="saved" role="status">
      ✓ Gespeichert – der Plan ist ab heute angepasst, Erledigtes bleibt erhalten.
    </p>

    <LoadingNotice v-if="loading" label="Lädt dein Profil …" />

    <div v-else-if="!athlete" class="panel">
      <h2 class="panel-title">Noch kein Profil</h2>
      <p class="hint">Leg dein Profil an, damit quaelmich deinen Plan erstellen kann.</p>
      <RouterLink to="/onboarding" class="button">Profil anlegen</RouterLink>
    </div>

    <template v-else>
      <div class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Du</h2>
          <RouterLink :to="{ name: 'onboarding', query: { bereich: 'sport' } }" class="edit-link">
            Ändern
          </RouterLink>
        </div>
        <dl class="facts">
          <div>
            <dt>Training nach</dt>
            <dd>{{ trainingModeLabels[athlete.trainingMode ?? 'POWER'] }}</dd>
          </div>
          <div v-if="athlete.ftp">
            <dt>FTP</dt>
            <dd>{{ athlete.ftp }} W</dd>
          </div>
          <div v-if="athlete.maxHeartRate">
            <dt>Max-Puls</dt>
            <dd>{{ athlete.maxHeartRate }} bpm</dd>
          </div>
          <div v-if="effectiveThresholdHeartRate(athlete)">
            <dt>Schwellenpuls</dt>
            <dd>
              {{ athlete.thresholdHeartRate ? '' : '≈'
              }}{{ effectiveThresholdHeartRate(athlete) }} bpm
            </dd>
          </div>
          <div>
            <dt>Gewicht</dt>
            <dd>{{ formatNumber(athlete.weightKg ?? 0) }} kg</dd>
          </div>
          <div v-if="athlete.ftp">
            <dt>W/kg</dt>
            <dd>{{ wattsPerKg }}</dd>
          </div>
          <div>
            <dt>Level</dt>
            <dd>{{ athlete.level ? levelLabels[athlete.level] : '–' }}</dd>
          </div>
        </dl>
      </div>

      <div v-if="athlete.ftp" class="panel">
        <h2 class="panel-title">
          Leistungszonen
          <small class="zones-source">{{
            athlete.powerZoneStarts?.length === 6 ? 'eigene' : 'klassisch nach Coggan'
          }}</small>
        </h2>
        <ol class="zones power">
          <li
            v-for="zone in powerZones(athlete.powerZoneStarts ?? null)"
            :key="zone.zone"
            :style="{ borderTopColor: zone.color }"
          >
            <span class="zone-name">Z{{ zone.zone }} {{ zone.name }}</span>
            <span class="zone-range">{{ formatPowerZone(zone, athlete.ftp) }}</span>
          </li>
        </ol>
      </div>

      <div v-if="heartRateZones" class="panel">
        <h2 class="panel-title">
          Pulszonen
          <small class="zones-source">{{
            athlete.heartRateZoneStarts?.length ? 'eigene' : 'aus dem Maximalpuls'
          }}</small>
        </h2>
        <ol class="zones">
          <li
            v-for="zone in 5"
            :key="zone"
            :style="{ borderTopColor: powerZones()[zone - 1]!.color }"
          >
            <span class="zone-name">Z{{ zone }}</span>
            <span class="zone-range">{{ formatRange(rangeFor(heartRateZones, zone)) }}</span>
          </li>
        </ol>
      </div>

      <div v-if="!athlete.event" class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Ziel</h2>
          <RouterLink :to="{ name: 'onboarding', query: { bereich: 'event' } }" class="edit-link">
            Ändern
          </RouterLink>
        </div>
        <p class="goal-title">{{ trainingGoalLabels[athlete.trainingGoal ?? 'EVENT'].title }}</p>
        <p class="hint">
          {{ trainingGoalLabels[athlete.trainingGoal ?? 'EVENT'].hint }} Ohne festen Termin läuft
          der Plan in Zyklen von 8 Wochen weiter, mit einem FTP-Test nach jedem Zyklus.
        </p>
      </div>
      <div v-else class="panel event">
        <div class="panel-head">
          <h2 class="panel-title">Event</h2>
          <RouterLink :to="{ name: 'onboarding', query: { bereich: 'event' } }" class="edit-link">
            Ändern
          </RouterLink>
        </div>
        <dl class="facts">
          <div>
            <dt>Name</dt>
            <dd>{{ athlete.event.name }}</dd>
          </div>
          <div>
            <dt>Datum</dt>
            <dd>{{ formatDate(athlete.event.date) }}</dd>
          </div>
          <div>
            <dt>Strecke</dt>
            <dd>{{ athlete.event.distanceKm }} km · {{ athlete.event.elevationMeters }} Hm</dd>
          </div>
          <div v-if="athlete.event.type">
            <dt>Art</dt>
            <dd>{{ eventTypeLabels[athlete.event.type] }}</dd>
          </div>
          <div>
            <dt>Ziel</dt>
            <dd>{{ eventGoalLabels[athlete.event.goal ?? 'GOOD_TIME'].title }}</dd>
          </div>
        </dl>
      </div>

      <!-- weitere Events gibt es nur, wenn auf ein Event hin trainiert wird -->
      <MoreEventsPanel v-if="athlete.event" :first-event-date="athlete.event.date" />

      <div class="panel">
        <h2 class="panel-title">Verfügbarkeit · {{ formatNumber(totalHours) }} h / Woche</h2>

        <form v-if="availabilityDraft" @submit.prevent="saveAvailability">
          <ul class="week">
            <li v-for="(label, day) in weekdayLabels" :key="day">
              <label class="day" :for="`availability-${day}`">{{ label }}</label>
              <select
                :id="`availability-${day}`"
                v-model.number="availabilityDraft[day]"
                class="hours-input"
              >
                <option
                  v-for="hours in hourOptions(availabilityDraft[day])"
                  :key="hours"
                  :value="hours"
                >
                  {{ formatNumber(hours) }}
                </option>
              </select>
            </li>
          </ul>
          <p class="hint">
            Stunden pro Tag (0 = frei). Der Plan wird ab heute angepasst – erledigte Workouts,
            Bewertungen und gefahrene Einheiten bleiben.
          </p>
          <p v-if="availabilityError" class="error" role="alert">
            Speichern hat nicht geklappt. Bitte versuch es nochmal.
          </p>
          <div class="availability-actions">
            <button type="submit" class="button" :disabled="availabilitySaving">
              {{ availabilitySaving ? 'Passe Plan an …' : 'Speichern & Plan anpassen' }}
            </button>
            <button
              type="button"
              class="button button-ghost"
              :disabled="availabilitySaving"
              @click="availabilityDraft = null"
            >
              Abbrechen
            </button>
          </div>
        </form>

        <template v-else>
          <ul class="week">
            <li
              v-for="(label, day) in weekdayLabels"
              :key="day"
              :class="{ off: athlete.availability[day] === 0 }"
            >
              <span class="day">{{ label }}</span>
              <span class="hours">{{ formatNumber(athlete.availability[day]) }} h</span>
            </li>
          </ul>
          <p v-if="availabilityMessage" class="hint" role="status">{{ availabilityMessage }}</p>
          <button
            type="button"
            class="button button-ghost edit-availability"
            @click="editAvailability"
          >
            Verfügbarkeit ändern
          </button>
        </template>
      </div>
    </template>
  </section>
</template>

<style scoped>
/* Abschnitte mit Linie statt grauer Kästen */
.panel {
  padding: 18px 0 32px;
  border-top: 3px solid var(--color-text);
  background: none;
}

/* direkt unter dem Seitenkopf braucht es keine Linie */
.page-head + .panel {
  padding-top: 0;
  border-top: 0;
}

/* Das Event ist das Ziel: eine kräftige Fläche */
.panel.event {
  margin-bottom: 32px;
  padding: 18px 16px 24px;
  border-top: 0;
  background: var(--color-lilac);
  color: var(--color-ink);
}

.event .facts div {
  border-bottom-color: var(--color-lilac-dim);
}

.event .facts dt,
.event .edit-link {
  color: var(--color-plum);
}

/* Handy: bis an den Bildschirmrand */
@media (max-width: 832px) {
  .panel.event {
    margin-inline: -16px;
  }
}

.hint {
  margin: 0 0 16px;
  color: var(--color-text-muted);
}

/* Zeilen wie in der Statuskarte im Plan */
.facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 0 32px;
  margin: 0;
}

.facts div {
  display: grid;
  grid-template-columns: 7rem minmax(0, 1fr);
  gap: 12px;
  padding: 6px 0;
  border-bottom: 1px solid var(--color-panel-raised);
}

.facts dt {
  color: var(--color-text-muted);
}

.facts dd {
  margin: 0;
  font-weight: 700;
}

.week {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.week li {
  padding: 10px 4px;
  text-align: center;
  background: var(--color-plum-light);
}

.week li.off {
  background: var(--color-panel);
  color: var(--color-text-muted);
}

.day {
  display: block;
  font-family: var(--font-display);
  font-size: 0.85rem;
}

.hours {
  font-family: var(--font-display);
  font-weight: 600;
}
.zones-source {
  margin-left: 8px;
  font-family: var(--font-display);
  font-size: 0.85rem;
  font-style: normal;
  font-weight: 400;
  text-transform: none;
  color: var(--color-text-muted);
}

.zones {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(76px, 1fr));
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-family: var(--font-display);
}

.zones li {
  display: grid;
  gap: 2px;
  padding: 8px 6px;
  border-top: 4px solid var(--color-lilac);
  background: var(--color-panel);
}

.zones.power li {
  border-top-width: 5px;
}

.zone-name {
  font-size: 0.7rem;
  color: var(--color-text-muted);
}

.zone-range {
  white-space: nowrap;
  font-size: 0.8rem;
  font-weight: 600;
}
.hours-input {
  width: 100%;
  min-width: 0;
  margin-top: 4px;
  padding: 6px 0;
  border-width: 2px;
  font-size: 0.8rem;
  letter-spacing: 0;
  text-align: center;
}

form .week {
  gap: 3px;
}

form .week li {
  padding-inline: 1px;
}

.week label.day {
  display: block;
}

.availability-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.edit-availability {
  margin-top: 12px;
}

.error {
  color: var(--color-hot);
}
.panel-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.panel-head .panel-title {
  margin-bottom: 16px;
}

.edit-link {
  font-family: var(--font-display);
  font-size: 0.9rem;
  color: var(--color-lilac);
}

.edit-link:hover {
  color: var(--color-hot);
}

.saved {
  margin: 8px 0 0;
  font-family: var(--font-display);
  font-size: 0.95rem;
  color: var(--color-lilac);
}

.goal-title {
  margin: 0 0 4px;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 1.1rem;
  color: var(--color-lilac);
}
</style>

<script setup lang="ts">
import { useRouter } from 'vue-router'

import { auth, endSession } from './auth'
import logoUrl from './assets/logo.svg'
import FeedbackButton from './components/FeedbackButton.vue'
import { isStaging } from './stage'
import { hasImpressum } from './legal'

const router = useRouter()

/** Beta: Version und Stand des letzten Deploys, z. B. "v0.9.0 · 24.10.2026, 22:15" */
const version = `v${__APP_VERSION__}`
const builtAt = new Date(__BUILD_TIME__).toLocaleString('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Berlin',
})

function logout() {
  endSession()
  router.push('/')
}
</script>

<template>
  <p v-if="isStaging" class="staging-banner" role="note">
    Test-Seite – Daten sind simuliert und werden regelmäßig gelöscht.
    <a href="https://quaelmich.com">Zur echten App →</a>
  </p>
  <header class="masthead">
    <RouterLink
      :to="auth.isLoggedIn.value ? '/plan' : '/'"
      class="stage"
      :aria-label="
        auth.isLoggedIn.value ? 'quaelmich – zu deinem Plan' : 'quaelmich – zur Startseite'
      "
    >
      <h1 class="logo-heading">
        <img :src="logoUrl" alt="quaelmich" class="logo" width="424" height="79" />
      </h1>
    </RouterLink>
    <div class="subline">
      <p class="claim">
        Trainingsplan fürs Rad <span class="claim-accent">— Watt muss, dat muss!</span>
      </p>
      <RouterLink
        to="/neuigkeiten"
        class="beta"
        :class="{ staging: isStaging }"
        :title="
          isStaging
            ? 'Test-Seite – nicht die echte App. Tippen: Neuigkeiten'
            : 'quaelmich ist noch in der Beta – Tippen: Was ist neu?'
        "
      >
        {{ isStaging ? 'Test' : 'Beta' }}
        <small class="version">{{ version }} · {{ builtAt }}</small>
      </RouterLink>
    </div>
    <nav class="nav">
      <template v-if="auth.isLoggedIn.value">
        <RouterLink to="/plan">Plan</RouterLink>
        <RouterLink to="/workouts">Workouts</RouterLink>
        <RouterLink to="/profil">Profil</RouterLink>
        <RouterLink to="/einstellungen">Einstellungen</RouterLink>
        <span class="spacer"></span>
        <span class="user" :title="auth.email.value ?? ''">{{ auth.email.value }}</span>
        <button type="button" class="logout" @click="logout">Abmelden</button>
      </template>
      <template v-else>
        <RouterLink to="/workouts">Workouts</RouterLink>
        <span class="spacer"></span>
        <RouterLink to="/login">Anmelden</RouterLink>
      </template>
    </nav>
  </header>

  <main class="content">
    <RouterView />
  </main>

  <FeedbackButton v-if="auth.isLoggedIn.value" />

  <footer class="footer">
    <RouterLink to="/neuigkeiten">Neuigkeiten</RouterLink>
    <RouterLink v-if="hasImpressum" to="/impressum">Impressum</RouterLink>
    <RouterLink to="/datenschutz">Datenschutz</RouterLink>
    <RouterLink to="/nutzungsbedingungen">Nutzungsbedingungen</RouterLink>
  </footer>
</template>

<style scoped>
.masthead {
  padding: 24px 0 8px;
}

.stage {
  display: block;
  max-width: 800px;
  margin: 0 auto;
  padding: 0 16px;
}

.logo-heading {
  margin: 0;
}

.logo {
  display: block;
  width: min(100%, 424px);
  height: auto;
}

.subline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 20px;
  max-width: 800px;
  margin: 14px auto 0;
  padding: 0 16px;
}

/* Stempel: noch in der Beta */
.beta {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 1px 8px;
  border: 2px solid var(--color-hot);
  color: var(--color-hot);
  font-family: var(--font-heading);
  font-size: 0.8rem;
  text-decoration: none;
  rotate: -1.5deg;
}

.beta:hover {
  background: var(--color-plum);
}

/* Test-Seite: gelb-schwarz wie eine Baustelle, damit man es nie mit der echten App verwechselt */
.beta.staging {
  border-color: #141615;
  background: #f4c430;
  color: #141615;
}

.beta.staging:hover {
  background: #ffd75a;
}

.beta.staging .version {
  color: #141615;
}

.staging-banner {
  margin: 0;
  padding: 6px 16px;
  /* Baustellen-Streifen am Rand, Text auf ruhigem Gelb */
  border-bottom: 6px solid transparent;
  border-image: repeating-linear-gradient(-45deg, #f4c430 0 10px, #141615 10px 20px) 6;
  background: #f4c430;
  color: #141615;
  font-family: var(--font-display);
  font-size: 0.95rem;
  font-weight: 700;
  text-align: center;
}

.staging-banner a {
  margin-left: 8px;
  color: #141615;
}

.version {
  font-family: var(--font-display);
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.claim {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1rem;
  color: var(--color-text-muted);
}

.claim-accent {
  color: var(--color-lilac);
}

.nav {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 24px;
  max-width: 800px;
  margin: 20px auto 0;
  padding: 0 16px;
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 600;
}

.nav a {
  padding-bottom: 4px;
  color: var(--color-text-muted);
  text-decoration: none;
  border-bottom: 3px solid transparent;
}

.spacer {
  flex: 1;
}

.user {
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 400;
  text-transform: none;
  letter-spacing: 0;
  color: var(--color-text-muted);
}

/* Handy: mit vier Reitern wird es eng – die E-Mail steht dann in den Einstellungen unter „Konto“ */
@media (max-width: 600px) {
  .nav {
    gap: 8px 16px;
  }

  .user {
    display: none;
  }
}

.logout {
  padding: 0 0 4px;
  border: 0;
  border-bottom: 3px solid transparent;
  background: none;
  color: var(--color-text-muted);
  font: inherit;
  text-transform: inherit;
  letter-spacing: inherit;
  cursor: pointer;
}

.logout:hover {
  color: var(--color-hot);
}

.nav a:hover {
  color: var(--color-text);
}

/* aktive Seite markiert der Router automatisch mit dieser Klasse */
.nav a.router-link-active {
  color: var(--color-signal);
  border-bottom-color: var(--color-signal);
}

.content {
  max-width: 800px;
  margin: 0 auto;
  padding: 24px 16px 64px;
}
.footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 24px;
  max-width: 800px;
  margin: 0 auto;
  padding: 16px 16px 40px;
  border-top: 1px solid var(--color-panel-raised);
  font-family: var(--font-display);
  font-size: 0.9rem;
}

.footer a {
  color: var(--color-text-muted);
  text-decoration: none;
}

.footer a:hover {
  color: var(--color-lilac);
}
</style>

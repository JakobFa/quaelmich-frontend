<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError, getRegistrationInfo, login, NO_RESPONSE, register } from '../api'
import PageHead from '../components/PageHead.vue'

const route = useRoute()
const router = useRouter()

const mode = ref<'login' | 'register'>(route.query.mode === 'register' ? 'register' : 'login')
const email = ref('')
/** nur bei der Registrierung: E-Mail ein zweites Mal, damit Tippfehler auffallen */
const emailRepeat = ref('')
const password = ref('')
/** nur bei der Registrierung – solange es kein "Passwort vergessen" gibt, wäre ein Tippfehler fatal */
const passwordRepeat = ref('')
const showPassword = ref(false)
/** Einladungscode – nur gefragt, wenn das Backend einen verlangt */
const inviteRequired = ref(false)
/** Registrierung ist offen, aber alle Plätze sind vergeben */
const full = ref(false)
/** Adresse, an die der Bestätigungslink ging */
const mailSentTo = ref('')
// Code aus dem Einladungslink (…/login?mode=register&code=QUAL-…) gleich eintragen
const inviteCode = ref(typeof route.query.code === 'string' ? route.query.code : '')

async function loadRegistrationInfo() {
  if (mode.value !== 'register') return
  try {
    const info = await getRegistrationInfo()
    inviteRequired.value = info.inviteRequired
    full.value = info.full ?? false
  } catch {
    inviteRequired.value = false // dann meldet das Backend beim Absenden, falls doch einer fehlt
  }
}
onMounted(loadRegistrationInfo)
watch(mode, loadRegistrationInfo)
const submitting = ref(false)
const errorMessage = ref('')

// Hinweis, falls das kostenlose Backend erst aufwachen muss
const slow = ref(false)
let slowTimer: ReturnType<typeof setTimeout> | undefined
onUnmounted(() => clearTimeout(slowTimer))

const isRegister = computed(() => mode.value === 'register')

/** Groß-/Kleinschreibung zählt bei E-Mail-Adressen nicht */
const emailsMatch = computed(
  () => email.value.trim().toLowerCase() === emailRepeat.value.trim().toLowerCase(),
)
const passwordsMatch = computed(() => password.value === passwordRepeat.value)
const showPasswordMismatch = computed(
  () => isRegister.value && passwordRepeat.value.length > 0 && !passwordsMatch.value,
)

/** Hinweis erst zeigen, wenn im zweiten Feld schon etwas steht */
const showMismatch = computed(
  () => isRegister.value && emailRepeat.value.length > 0 && !emailsMatch.value,
)

function switchMode() {
  mode.value = isRegister.value ? 'login' : 'register'
  errorMessage.value = ''
}

function messageFor(error: unknown): string {
  if (!(error instanceof ApiError) || error.status === NO_RESPONSE)
    return 'Der Server antwortet gerade nicht. Bitte versuch es gleich nochmal.'
  if (error.status === 401) return 'E-Mail oder Passwort stimmt nicht.'
  if (error.status === 429) return 'Zu viele Versuche – bitte warte ein paar Minuten.'
  if (error.status === 409) return 'Mit dieser E-Mail gibt es schon ein Konto – melde dich an.'
  if (error.status === 403 && full.value && !inviteCode.value)
    return 'Inzwischen sind alle freien Plätze vergeben. Du brauchst einen Einladungscode.'
  if (error.status === 403)
    return 'Der Einladungscode stimmt nicht, ist abgelaufen oder wurde schon benutzt.'
  if (error.status === 502)
    return 'Die Mail zum Bestätigen konnte nicht verschickt werden. Bitte versuch es später nochmal.'
  if (error.status === 400)
    return 'Bitte gib eine gültige E-Mail und ein Passwort mit mindestens 8 Zeichen ein.'
  return 'Das hat nicht geklappt. Bitte versuch es nochmal.'
}

async function submit() {
  if (isRegister.value && !emailsMatch.value) {
    errorMessage.value = 'Die beiden E-Mail-Adressen stimmen nicht überein.'
    return
  }
  if (isRegister.value && !passwordsMatch.value) {
    errorMessage.value = 'Die beiden Passwörter stimmen nicht überein.'
    return
  }
  submitting.value = true
  errorMessage.value = ''
  slowTimer = setTimeout(() => (slow.value = true), 3000)
  try {
    if (isRegister.value) {
      const result = await register(email.value, password.value, inviteCode.value)
      if (result === 'confirm') {
        mailSentTo.value = email.value
        return
      }
    } else {
      await login(email.value, password.value)
    }
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : null
    router.push(redirect ?? (isRegister.value ? '/onboarding' : '/plan'))
  } catch (error) {
    // vielleicht wurde gerade der letzte freie Platz vergeben
    if (error instanceof ApiError && error.status === 403) await loadRegistrationInfo()
    errorMessage.value = messageFor(error)
  } finally {
    clearTimeout(slowTimer)
    slow.value = false
    submitting.value = false
  }
}
</script>

<template>
  <section class="login">
    <PageHead :title="isRegister ? 'Konto erstellen' : 'Anmelden'" motif="disc" />

    <div v-if="mailSentTo" class="panel" role="status">
      <h2 class="panel-title">Schau in dein Postfach</h2>
      <p>
        Wir haben einen Link an <strong>{{ mailSentTo }}</strong> geschickt. Bestätige ihn, dann ist
        dein Konto fertig. Der Link gilt 24 Stunden.
      </p>
      <p class="hint">Nichts da? Schau auch im Spam-Ordner nach.</p>
      <button type="button" class="link" @click="mailSentTo = ''">Andere Adresse angeben</button>
    </div>

    <form v-else class="panel" @submit.prevent="submit">
      <h2 class="panel-title">{{ isRegister ? 'Neu bei quaelmich?' : 'Willkommen zurück' }}</h2>

      <label class="field">
        <span>E-Mail</span>
        <input v-model.trim="email" type="email" autocomplete="email" required />
      </label>

      <label v-if="isRegister" class="field">
        <span>E-Mail wiederholen</span>
        <input
          v-model.trim="emailRepeat"
          type="email"
          autocomplete="off"
          :aria-invalid="showMismatch"
          required
        />
        <small v-if="showMismatch" class="mismatch" role="status">
          Stimmt noch nicht mit der ersten Adresse überein.
        </small>
      </label>

      <label class="field">
        <span>Passwort{{ isRegister ? ' (mind. 8 Zeichen)' : '' }}</span>
        <span class="password-row">
          <input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            :autocomplete="isRegister ? 'new-password' : 'current-password'"
            :minlength="isRegister ? 8 : undefined"
            required
          />
          <button
            type="button"
            class="toggle"
            :aria-pressed="showPassword"
            :aria-label="showPassword ? 'Passwort verbergen' : 'Passwort anzeigen'"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'verbergen' : 'anzeigen' }}
          </button>
        </span>
      </label>

      <label v-if="isRegister" class="field">
        <span>Passwort wiederholen</span>
        <input
          v-model="passwordRepeat"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="new-password"
          :aria-invalid="showPasswordMismatch"
          required
        />
        <small v-if="showPasswordMismatch" class="mismatch" role="status">
          Stimmt noch nicht mit dem ersten Passwort überein.
        </small>
      </label>

      <label v-if="isRegister && inviteRequired" class="field">
        <span>Einladungscode</span>
        <input v-model.trim="inviteCode" type="text" autocomplete="off" required />
        <small class="hint">{{
          full
            ? 'Alle freien Plätze sind vergeben. Mit einem Einladungscode kannst du dich trotzdem registrieren.'
            : 'quaelmich ist gerade nur auf Einladung offen.'
        }}</small>
      </label>

      <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
      <p v-if="slow" class="slow" role="status">
        Das Backend wacht gerade auf – das kann bis zu einer Minute dauern.
      </p>

      <div class="actions">
        <button type="submit" class="button" :disabled="submitting">
          {{ submitting ? 'Einen Moment …' : isRegister ? 'Konto erstellen' : 'Anmelden' }}
        </button>
        <button type="button" class="link" @click="switchMode">
          {{ isRegister ? 'Schon ein Konto? Anmelden' : 'Noch kein Konto? Registrieren' }}
        </button>
        <RouterLink
          v-if="!isRegister"
          :to="{ name: 'forgot-password', query: email ? { email } : {} }"
          class="link"
        >
          Passwort vergessen?
        </RouterLink>
      </div>
    </form>
  </section>
</template>

<style scoped>
.login {
  max-width: 440px;
}

.panel {
  margin-top: 12px;
}

.error {
  margin: 0 0 16px;
  font-family: var(--font-display);
  font-size: 1rem;
  color: var(--color-hot);
}

.password-row {
  position: relative;
  display: block;
}

.password-row input {
  padding-right: 96px;
}

.toggle {
  position: absolute;
  top: 50%;
  right: 8px;
  transform: translateY(-50%);
  padding: 4px 6px;
  border: 0;
  background: none;
  color: var(--color-lilac);
  font-family: var(--font-display);
  font-size: 0.9rem;
  cursor: pointer;
}

.mismatch {
  display: block;
  margin-top: 4px;
  font-family: var(--font-display);
  font-size: 0.9rem;
  color: var(--color-hot);
}

.slow {
  margin: 0 0 16px;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 20px;
}

.link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-lilac);
  font-family: var(--font-display);
  font-size: 0.95rem;
  text-decoration: underline;
  cursor: pointer;
}
.field .hint {
  display: block;
  margin-top: 4px;
  font-size: 0.8rem;
  color: var(--color-text-muted);
}
</style>

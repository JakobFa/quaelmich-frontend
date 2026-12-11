<script setup lang="ts">
import { hasImpressum, legal } from '../legal'
</script>

<template>
  <section class="legal">
    <p class="kicker">Datenschutz</p>

    <div class="panel">
      <h2 class="panel-title">Datenschutzerklärung</h2>
      <p class="hint">Stand: November 2026</p>

      <h3>1. Wer ist verantwortlich?</h3>
      <p v-if="legal.name">
        {{ legal.name }}<br />
        <template v-for="line in legal.address" :key="line">{{ line }}<br /></template>
        <template v-if="legal.email">
          E-Mail: <a :href="`mailto:${legal.email}`">{{ legal.email }}</a>
        </template>
      </p>
      <p v-else>Die Kontaktangaben werden gerade ergänzt.</p>
      <p v-if="hasImpressum">Siehe auch <RouterLink to="/impressum">Impressum</RouterLink>.</p>

      <h3>2. Welche Daten quaelmich speichert</h3>
      <ul>
        <li>
          <strong>Konto:</strong> E-Mail-Adresse, Passwort (nur als BCrypt-Hash, nie im Klartext),
          Zeitpunkt der Registrierung und der letzten Passwort-Änderung. Musst du deine
          E-Mail-Adresse erst bestätigen, speichern wir Adresse und Passwort-Hash bis dahin
          vorläufig. Ohne Bestätigung gilt der Link nach 24 Stunden nicht mehr, und die Angaben
          werden spätestens in der Nacht darauf gelöscht.
        </li>
        <li>
          <strong>Profil:</strong> Trainingsart (Watt oder Puls), FTP, Gewicht, Level, Ziel-Event
          (Name, Datum, Art, Distanz, Höhenmeter) und deine Verfügbarkeit pro Wochentag.
        </li>
        <li>
          <strong>Pulsdaten (freiwillig):</strong> Maximalpuls, Schwellenpuls und Pulszonen. Das
          sind Gesundheitsdaten – du gibst sie nur an, wenn du nach Puls trainieren oder die
          Belastung aus dem Puls schätzen lassen willst.
        </li>
        <li>
          <strong>Trainingsplan:</strong> geplante Workouts, Häkchen, Bewertungen (1–10) und deine
          Anpassungen.
        </li>
        <li>
          <strong>Gemachte Einheiten</strong> (nur wenn du Strava oder intervals.icu verbindest):
          Datum, Sportart, Dauer, Distanz und Trainingslast (TSS). Keine GPS-Strecken, keine Fotos.
          <strong>Was von Strava kommt, speichert quaelmich höchstens 6 Tage:</strong> Strava
          erlaubt nicht mehr als 7 Tage Zwischenspeicher. Danach werden die Werte gelöscht und beim
          nächsten Öffnen des Plans oder in der nächtlichen Abholung neu von Strava geholt.
          Dauerhaft bleibt nur, was du selbst einträgst (Bewertung, Ausfallgrund, Bestätigung der
          Zuordnung) und die Zuordnung zur Aktivität. Für die Intervall-Genauigkeit ruft quaelmich
          beim Öffnen eines Workouts die sekundengenauen Watt- und Pulswerte der zugeordneten Fahrt
          ab, wertet sie aus und verwirft sie wieder – sie werden nicht gespeichert. Standortdaten
          werden dabei nicht abgerufen.
        </li>
        <li>
          <strong>Runden für draußen:</strong> Mit Strava-Verbindung liest quaelmich beim Öffnen
          einer Einheit deine gespeicherten Strava-Routen (Name, Länge, Höhenmeter, Untergrund),
          hält sie höchstens 30 Minuten im Arbeitsspeicher und speichert sie nicht in der Datenbank.
          Private Routen nur, wenn du das bei Strava erlaubst. Aus einer GPX-Datei, die du selbst
          hinzufügst, liest dein Browser Länge und Höhenmeter; gespeichert werden nur Name, Länge,
          Höhenmeter und Untergrund – keine GPS-Punkte und kein Startpunkt. Du kannst diese Runden
          jederzeit löschen.
        </li>
        <li>
          <strong>Verbindungen:</strong> dein intervals.icu-Schlüssel bzw. deine Strava-Zugangsdaten
          – nur verschlüsselt (AES-256) gespeichert –, dazu Athleten-ID und bei Strava dein Vorname.
        </li>
        <li>
          <strong>KI-Modus (nur wenn du ihn selbst einschaltest):</strong> Schaltest du den KI-Modus
          in den Einstellungen ein und verbindest eine KI-App wie Claude, merkt sich quaelmich den
          Schalter und die Verbindung (Name der App, Zeitpunkt, Zugriffsrechte; die Zugangsschlüssel
          nur als Hash). Die KI liest deinen Trainingsplan, dein Profil und die Workout-Bibliothek –
          keine gefahrenen Einheiten, keine Daten aus Strava und keine Freitexte, Schlaf und
          Erholung nur, wenn du sie freigibst – und kann, wenn du es erlaubst, Plan und Profil
          ändern, auch dein sportliches Ziel. Änderungen bestätigst du in deiner KI-App, quaelmich
          führt sie dann aus. Die Verarbeitung dort richtet sich nach den Bedingungen deines
          KI-Anbieters (bei Claude: Anthropic). Deine KI kann außerdem eine kurze Einschätzung
          deines Trainings setzen (Stufe und ein, zwei Sätze), die quaelmich mit Zeitpunkt speichert
          und auf der Planseite zeigt. Ausschalten des KI-Modus beendet alle Verbindungen sofort.
        </li>
        <li>
          <strong>Schlaf &amp; Erholung (nur wenn du es selbst einschaltest):</strong> Schaltest du
          in den Einstellungen die Übernahme von intervals.icu ein, speichert quaelmich je Tag
          Schlafdauer, Schlafbewertung, Ruhepuls, Herzfrequenzvariabilität (HRV) und Schritte – so,
          wie sie in deinem intervals.icu-Konto liegen, egal aus welcher Quelle (z. B. Garmin, Oura,
          Whoop, Apple Health) –, dazu den Zeitpunkt deiner Einwilligung. Diese Daten gehen nicht an
          Dritte. Nur wenn du sie dort zusätzlich „für meine KI freigibst“, kann deine verbundene
          KI-App sie im KI-Modus lesen; dann gelten dafür die Bedingungen deines KI-Anbieters.
        </li>
        <li>
          <strong>Feedback (freiwillig):</strong> dein Text, die Seite, auf der du ihn geschrieben
          hast, und der Zeitpunkt – verknüpft mit deinem Konto, damit eine Rückfrage möglich ist.
          Der Betreiber bekommt es per E-Mail und liest es, um quaelmich zu verbessern.
        </li>
        <li>
          <strong>Technisch:</strong> Für den Schutz vor automatisierten Angriffen wird deine
          IP-Adresse kurzzeitig im Arbeitsspeicher gezählt (höchstens eine Stunde, nicht dauerhaft
          gespeichert). Der Server-Anbieter protokolliert Zugriffe in üblichem Umfang.
        </li>
      </ul>

      <h3>3. Wofür und auf welcher Grundlage</h3>
      <ul>
        <li>
          Konto, Profil, Plan und Einheiten brauchen wir, um dir deinen Trainingsplan zu erstellen
          und anzupassen – Art. 6 Abs. 1 lit. b DSGVO (Nutzungsvertrag).
        </li>
        <li>
          Die Verbindung zu Strava und zu einer KI-App gibt es nur mit deiner Einwilligung – Art. 6
          Abs. 1 lit. a DSGVO. Du erteilst sie bei Strava bzw. durch das Einschalten des KI-Modus
          und die Zustimmungsseite von quaelmich und kannst sie jederzeit widerrufen: Strava in den
          Einstellungen unter „Strava“ mit „Trennen“ (oder in den Einstellungen bei Strava), die
          KI-App in den Einstellungen unter „KI-Modus“. Eine Löschung deiner Daten verlangst du dort
          oder per Mail an die oben genannte Adresse.
        </li>
        <li>
          Pulsdaten verarbeiten wir nur mit deiner Einwilligung – Art. 9 Abs. 2 lit. a DSGVO. Du
          kannst sie jederzeit widerrufen, indem du die Pulsangaben im Profil löschst.
        </li>
        <li>
          Schlaf- und Erholungsdaten verarbeiten wir nur mit deiner ausdrücklichen Einwilligung –
          Art. 9 Abs. 2 lit. a DSGVO. Du erteilst sie in den Einstellungen unter „Schlaf &amp;
          Erholung“ und widerrufst sie dort mit „Beenden und Daten löschen“. Die Freigabe für deine
          KI ist eine eigene Einwilligung, die du dort jederzeit zurücknimmst.
        </li>
        <li>
          Schutz vor Missbrauch (Begrenzung von Anmeldeversuchen) – Art. 6 Abs. 1 lit. f DSGVO
          (berechtigtes Interesse an einem sicheren Dienst).
        </li>
      </ul>
      <p>
        Es gibt <strong>keine Werbung, kein Tracking und keine Analyse-Tools</strong>. Daten werden
        nicht verkauft.
      </p>

      <h3>4. Wer deine Daten außerdem verarbeitet</h3>
      <ul>
        <li>
          <strong>Render Services, Inc. (USA)</strong> – betreibt Server und Datenbank. Die
          Übermittlung in die USA erfolgt auf Grundlage von Standardvertragsklauseln der
          EU-Kommission.
        </li>
        <li>
          <strong>Cloudflare, Inc.</strong> – leitet die Domain quaelmich.com weiter (DNS); Inhalte
          laufen nicht über Cloudflare.
        </li>
        <li>
          <strong>Resend</strong> (Versand aus der EU, Irland) – verschickt Mails zum Zurücksetzen
          des Passworts an deine E-Mail-Adresse.
        </li>
        <li>
          <strong>Strava</strong> und <strong>intervals.icu</strong> – nur wenn du sie selbst
          verbindest: quaelmich holt dort deine Einheiten ab und schickt Workouts an deinen
          intervals.icu-Kalender. Für die Daten bei diesen Diensten gelten deren
          Datenschutzerklärungen. Strava darf Nutzungsdaten zum Zugriff von quaelmich auf die
          Strava-Schnittstelle erfassen und für eigene Zwecke verwenden. Strava-Daten gibt quaelmich
          nicht an Dritte weiter und nutzt sie nicht für Werbung, Auswertungen über mehrere Nutzer
          oder zum Trainieren von KI.
        </li>
      </ul>
      <p>
        Schriften und Bilder werden von quaelmich selbst ausgeliefert, es gibt keine Verbindung zu
        Google Fonts o. Ä.
      </p>

      <h3>5. Speicher im Browser</h3>
      <p>
        Damit du angemeldet bleibst, speichert quaelmich deine Anmeldung (ein Token) und deine
        E-Mail im lokalen Speicher deines Browsers. Das ist technisch notwendig; Cookies zu Werbe-
        oder Analysezwecken gibt es nicht. Beim Abmelden wird beides gelöscht.
      </p>

      <h3>6. Wie lange</h3>
      <ul>
        <li>Deine Daten bleiben gespeichert, solange dein Konto besteht.</li>
        <li>
          Strava-Werte: höchstens 6 Tage (siehe oben). Trennst du Strava (oder entziehst du den
          Zugriff bei Strava), werden alle von Strava übernommenen Daten gelöscht und die Verbindung
          entfernt; du bekommst eine Bestätigung per E-Mail. Trennst du intervals.icu, wird dein
          Schlüssel gelöscht.
        </li>
        <li>
          Schlaf &amp; Erholung: Beendest du die Übernahme in den Einstellungen oder trennst du
          intervals.icu, werden alle diese Daten bei quaelmich sofort gelöscht.
        </li>
        <li>
          Löschst du dein Konto, ist alles weg; auch dafür bekommst du eine Bestätigung per E-Mail.
          Sicherungskopien der Datenbank enthalten gelöschte Daten noch höchstens 30 Tage.
        </li>
        <li>Links zum Zurücksetzen des Passworts gelten eine Stunde.</li>
      </ul>

      <h3>7. Deine Rechte</h3>
      <p>
        Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung,
        Datenübertragbarkeit und Widerspruch sowie das Recht, eine Einwilligung jederzeit zu
        widerrufen. Deine Daten herunterladen und dein Konto löschen kannst du selbst in den
        Einstellungen unter „Konto &amp; Daten“. Für alles andere schreib einfach eine Mail<template
          v-if="legal.email"
        >
          an <a :href="`mailto:${legal.email}`">{{ legal.email }}</a></template
        >. Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren.
      </p>
    </div>
  </section>
</template>

<style scoped>
.legal {
  max-width: 680px;
}

.panel {
  margin-top: 12px;
}

h3 {
  margin: 24px 0 8px;
  font-family: var(--font-display);
  font-size: 0.95rem;
  color: var(--color-lilac);
}

p {
  margin: 0 0 8px;
}

ul {
  margin: 0 0 8px;
  padding-left: 20px;
}

li {
  margin-bottom: 6px;
}

.hint {
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

a {
  color: var(--color-lilac);
}
</style>

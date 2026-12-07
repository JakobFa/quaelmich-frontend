<script setup lang="ts">
import { useRoute } from 'vue-router'

import HomeScene from '../components/HomeScene.vue'

/** nach dem Löschen des Kontos kurz bestätigen */
const deleted = useRoute().query.geloescht === '1'
</script>

<template>
  <p v-if="deleted" class="panel deleted" role="status">
    Dein Konto und alle Daten sind gelöscht. Danke fürs Ausprobieren!
  </p>
  <section class="home">
    <div class="text">
      <p class="kicker">Dein Ziel. Dein Plan.</p>
      <h2 class="headline">Sag uns, was du vorhast — wir planen, wie du da hinkommst.</h2>
      <p class="intro">
        Profil, Event und deine freien Stunden pro Woche. Daraus baut quaelmich deinen
        Trainingsplan.
      </p>
      <div class="actions">
        <RouterLink to="/onboarding" class="button">Plan erstellen</RouterLink>
        <RouterLink to="/plan" class="button button-ghost">Zum Plan</RouterLink>
      </div>
    </div>
    <HomeScene class="scene" />
  </section>
</template>

<style scoped>
.home {
  overflow: hidden;
  background: var(--color-plum);
}

.text {
  padding: 26px 16px 8px;
}

.headline {
  max-width: 15em;
  margin: 8px 0 14px;
  font-family: var(--font-heading);
  font-size: clamp(1.9rem, 6.4vw, 3rem);
  font-weight: 400; /* Bowlby One gibt es nur in einer Stärke */
  line-height: 1.18;
  text-wrap: balance;
}

.intro {
  max-width: 46ch;
  margin: 0 0 22px;
  font-size: 1.2rem;
  color: var(--color-lilac);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.scene {
  height: clamp(270px, 46vw, 380px);
}

.deleted {
  margin: 0 0 16px;
}

/* Handy: bis an den Bildschirmrand */
@media (max-width: 832px) {
  .home {
    margin: 0 -16px;
  }
}
</style>

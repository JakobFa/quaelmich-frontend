<script setup lang="ts">
import type { Motif } from '../plan/today'
import PosterMotif from './PosterMotif.vue'

/** Kopf der Unterseiten: kleines Plakat mit großem Titel, darunter auf Wunsch ein Satz zur Seite */
defineProps<{ title: string; motif: Exclude<Motif, 'sunset'> }>()
</script>

<template>
  <header class="page-head">
    <PosterMotif :motif="motif" />
    <h2>{{ title }}</h2>
    <p v-if="$slots.default"><slot /></p>
  </header>
</template>

<style scoped>
.page-head {
  position: relative;
  margin-bottom: 24px;
  padding: 30px 16px 20px;
  overflow: hidden;
  isolation: isolate;
  background: var(--color-plum);
}

h2 {
  margin: 0;
  padding-right: 48px; /* Platz für die Sonne in der Ecke */
  font-family: var(--font-heading);
  font-size: clamp(1.6rem, 8.4vw, 3rem);
  font-weight: 400; /* Bowlby One gibt es nur in einer Stärke */
  line-height: 1.18;
  text-wrap: balance;
  overflow-wrap: break-word;
}

p {
  max-width: 54ch;
  margin: 8px 0 0;
  color: var(--color-lilac);
}

p :deep(a) {
  color: inherit;
  font-weight: 700;
  text-decoration-color: var(--color-hot);
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
}

/* Handy: bis an den Bildschirmrand */
@media (max-width: 832px) {
  .page-head {
    margin-inline: -16px;
  }
}
</style>
